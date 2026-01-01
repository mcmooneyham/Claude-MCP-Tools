/**
 * File Lock Manager
 *
 * Ensures exclusive file access for agents to prevent conflicts:
 * 1. Only one agent can hold a lock on a file at a time
 * 2. Agents must acquire locks before editing files
 * 3. Locks are automatically released after timeout or explicit release
 * 4. Queues lock requests when file is already locked
 */

import EventEmitter from 'events';
import path from 'path';

export class FileLockManager extends EventEmitter {
  constructor(options = {}) {
    super();

    // Default lock timeout: 5 minutes
    this.lockTimeout = options.lockTimeout || 5 * 60 * 1000;

    // Track file locks: filePath -> {agentId, acquiredAt, timeoutHandle}
    this.locks = new Map();

    // Queue for waiting lock requests: filePath -> Array of {agentId, resolve, reject}
    this.lockQueue = new Map();
  }

  /**
   * Normalize file path for consistent lookups
   */
  _normalizePath(filePath) {
    return path.resolve(filePath);
  }

  /**
   * Acquire a lock on a file
   * Returns a Promise that resolves when lock is acquired
   *
   * @param {string} filePath - Path to file
   * @param {string} agentId - ID of agent requesting lock
   * @param {number} timeout - Optional custom timeout in ms
   * @returns {Promise<void>}
   */
  async acquireLock(filePath, agentId, timeout = null) {
    const normalizedPath = this._normalizePath(filePath);
    const lockTimeout = timeout || this.lockTimeout;

    // Check if file is already locked
    const existingLock = this.locks.get(normalizedPath);

    if (existingLock) {
      // Check if it's the same agent (re-entrant lock attempt)
      if (existingLock.agentId === agentId) {
        // Already have the lock, refresh timeout
        this._refreshLockTimeout(normalizedPath, agentId);
        return;
      }

      // File is locked by another agent, queue the request
      return new Promise((resolve, reject) => {
        if (!this.lockQueue.has(normalizedPath)) {
          this.lockQueue.set(normalizedPath, []);
        }

        this.lockQueue.get(normalizedPath).push({
          agentId,
          resolve,
          reject,
          requestedAt: Date.now()
        });

        this.emit('lockQueued', {
          filePath: normalizedPath,
          agentId,
          currentHolder: existingLock.agentId,
          queuePosition: this.lockQueue.get(normalizedPath).length
        });
      });
    }

    // No existing lock, acquire it
    this._setLock(normalizedPath, agentId, lockTimeout);
  }

  /**
   * Internal method to set a lock
   */
  _setLock(filePath, agentId, timeout) {
    // Set timeout to auto-release lock
    const timeoutHandle = setTimeout(() => {
      this.emit('lockTimeout', { filePath, agentId });
      this.releaseLock(filePath, agentId);
    }, timeout);

    this.locks.set(filePath, {
      agentId,
      acquiredAt: Date.now(),
      timeoutHandle
    });

    this.emit('lockAcquired', {
      filePath,
      agentId,
      timeout
    });
  }

  /**
   * Refresh lock timeout (extend the lock)
   */
  _refreshLockTimeout(filePath, agentId) {
    const lock = this.locks.get(filePath);
    if (!lock || lock.agentId !== agentId) {
      return;
    }

    // Clear existing timeout
    clearTimeout(lock.timeoutHandle);

    // Set new timeout
    const timeoutHandle = setTimeout(() => {
      this.emit('lockTimeout', { filePath, agentId });
      this.releaseLock(filePath, agentId);
    }, this.lockTimeout);

    lock.timeoutHandle = timeoutHandle;
    lock.acquiredAt = Date.now();

    this.emit('lockRefreshed', { filePath, agentId });
  }

  /**
   * Release a lock on a file
   *
   * @param {string} filePath - Path to file
   * @param {string} agentId - ID of agent releasing lock
   * @returns {boolean} True if lock was released, false otherwise
   */
  releaseLock(filePath, agentId) {
    const normalizedPath = this._normalizePath(filePath);
    const lock = this.locks.get(normalizedPath);

    if (!lock) {
      // No lock exists
      return false;
    }

    if (lock.agentId !== agentId) {
      // Agent doesn't own this lock
      this.emit('lockReleaseError', {
        filePath: normalizedPath,
        requestingAgent: agentId,
        lockHolder: lock.agentId
      });
      return false;
    }

    // Clear timeout
    clearTimeout(lock.timeoutHandle);

    // Remove lock
    this.locks.delete(normalizedPath);

    const holdDuration = Date.now() - lock.acquiredAt;

    this.emit('lockReleased', {
      filePath: normalizedPath,
      agentId,
      holdDuration
    });

    // Process queue for this file
    this._processQueue(normalizedPath);

    return true;
  }

  /**
   * Process the queue for a file
   */
  _processQueue(filePath) {
    const queue = this.lockQueue.get(filePath);
    if (!queue || queue.length === 0) {
      return;
    }

    // Grant lock to next agent in queue
    const request = queue.shift();

    this._setLock(filePath, request.agentId, this.lockTimeout);

    this.emit('lockGrantedFromQueue', {
      filePath,
      agentId: request.agentId,
      waitDuration: Date.now() - request.requestedAt
    });

    request.resolve();

    // Clean up empty queue
    if (queue.length === 0) {
      this.lockQueue.delete(filePath);
    }
  }

  /**
   * Check if a file is locked
   *
   * @param {string} filePath - Path to file
   * @returns {Object|null} Lock info or null
   */
  getLockInfo(filePath) {
    const normalizedPath = this._normalizePath(filePath);
    const lock = this.locks.get(normalizedPath);

    if (!lock) {
      return null;
    }

    return {
      agentId: lock.agentId,
      acquiredAt: lock.acquiredAt,
      heldDuration: Date.now() - lock.acquiredAt
    };
  }

  /**
   * Check if an agent can edit a file (either unlocked or locked by this agent)
   *
   * @param {string} filePath - Path to file
   * @param {string} agentId - Agent ID
   * @returns {boolean}
   */
  canEdit(filePath, agentId) {
    const normalizedPath = this._normalizePath(filePath);
    const lock = this.locks.get(normalizedPath);

    // No lock exists - can edit
    if (!lock) {
      return true;
    }

    // File is locked - can only edit if this agent owns the lock
    return lock.agentId === agentId;
  }

  /**
   * Release all locks held by an agent
   *
   * @param {string} agentId - Agent ID
   * @returns {number} Number of locks released
   */
  releaseAllLocksForAgent(agentId) {
    let releasedCount = 0;

    for (const [filePath, lock] of this.locks.entries()) {
      if (lock.agentId === agentId) {
        this.releaseLock(filePath, agentId);
        releasedCount++;
      }
    }

    return releasedCount;
  }

  /**
   * Get all locks held by an agent
   *
   * @param {string} agentId - Agent ID
   * @returns {Array} Array of file paths
   */
  getAgentLocks(agentId) {
    const locks = [];

    for (const [filePath, lock] of this.locks.entries()) {
      if (lock.agentId === agentId) {
        locks.push({
          filePath,
          acquiredAt: lock.acquiredAt,
          heldDuration: Date.now() - lock.acquiredAt
        });
      }
    }

    return locks;
  }

  /**
   * Get queue status for a file
   *
   * @param {string} filePath - Path to file
   * @returns {Array} Array of queued agent IDs
   */
  getQueueStatus(filePath) {
    const normalizedPath = this._normalizePath(filePath);
    const queue = this.lockQueue.get(normalizedPath) || [];

    return queue.map(req => ({
      agentId: req.agentId,
      requestedAt: req.requestedAt,
      waitingDuration: Date.now() - req.requestedAt
    }));
  }

  /**
   * Get overall lock manager status
   *
   * @returns {Object} Status object
   */
  getStatus() {
    const status = {
      activeLocks: this.locks.size,
      queuedRequests: 0,
      locks: [],
      queues: []
    };

    // Active locks
    for (const [filePath, lock] of this.locks.entries()) {
      status.locks.push({
        filePath,
        agentId: lock.agentId,
        heldDuration: Date.now() - lock.acquiredAt
      });
    }

    // Queued requests
    for (const [filePath, queue] of this.lockQueue.entries()) {
      status.queuedRequests += queue.length;
      status.queues.push({
        filePath,
        queueLength: queue.length,
        requests: queue.map(req => ({
          agentId: req.agentId,
          waitingDuration: Date.now() - req.requestedAt
        }))
      });
    }

    return status;
  }

  /**
   * Try to acquire lock without waiting (non-blocking)
   *
   * @param {string} filePath - Path to file
   * @param {string} agentId - Agent ID
   * @returns {boolean} True if lock acquired, false if file is locked
   */
  tryAcquireLock(filePath, agentId) {
    const normalizedPath = this._normalizePath(filePath);
    const existingLock = this.locks.get(normalizedPath);

    if (existingLock) {
      if (existingLock.agentId === agentId) {
        // Already have the lock
        this._refreshLockTimeout(normalizedPath, agentId);
        return true;
      }
      // Locked by another agent
      return false;
    }

    // Acquire lock
    this._setLock(normalizedPath, agentId, this.lockTimeout);
    return true;
  }

  /**
   * Emergency shutdown - release all locks and reject queued requests
   */
  shutdown() {
    // Clear all timeouts
    for (const [filePath, lock] of this.locks.entries()) {
      clearTimeout(lock.timeoutHandle);
    }

    // Reject all queued requests
    for (const [filePath, queue] of this.lockQueue.entries()) {
      while (queue.length > 0) {
        const request = queue.shift();
        request.reject(new Error('File lock manager shutting down'));
      }
    }

    this.locks.clear();
    this.lockQueue.clear();
  }
}
