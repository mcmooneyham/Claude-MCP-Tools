/**
 * Agent Pool Manager
 *
 * Manages agent spawning, caps, and queuing to ensure:
 * 1. No more than maxConcurrent agents of each type are active
 * 2. Requests for agents that exceed cap are queued
 * 3. Agents are released back to pool when tasks complete
 * 4. Fair distribution of available agents
 */

import { getMaxConcurrent, getAgentHierarchy } from './AgentDefinitions.js';
import EventEmitter from 'events';

export class AgentPoolManager extends EventEmitter {
  constructor() {
    super();
    // Track active agents by role
    this.activeAgents = new Map(); // role -> Set of agent IDs

    // Queue of waiting requests by role
    this.waitQueue = new Map(); // role -> Array of {resolve, reject, requestId}

    // Agent metadata
    this.agentMetadata = new Map(); // agentId -> {role, taskDescription, startTime, parentId}

    // Agent counter for unique IDs
    this.agentCounter = 0;
  }

  /**
   * Initialize the pool manager
   */
  initialize() {
    // Track active agents per parent-child relationship
    // Format: parent-role:child-role -> Set of agent IDs
    // This allows us to enforce per-child limits (e.g., FeatureArchitect can spawn max 5 BackendDevelopers)

    // Note: activeAgents and waitQueue now use composite keys: "ParentRole:ChildRole"
    // For root agents (no parent), we use ":RoleName"
  }

  /**
   * Request an agent of a specific role
   * Returns a Promise that resolves with agent ID when available
   *
   * @param {string} role - Agent role to spawn
   * @param {string} taskDescription - Description of task for this agent
   * @param {string} parentId - ID of parent agent requesting this agent (agentId, not role)
   * @param {string} parentRole - Role of parent agent (needed to check limits)
   * @returns {Promise<string>} Agent ID
   */
  async requestAgent(role, taskDescription, parentId = null, parentRole = null) {
    // Determine the limit key
    // For root agents (no parent), use ":RoleName"
    // For child agents, use "ParentRole:ChildRole"
    const limitKey = parentRole ? `${parentRole}:${role}` : `:${role}`;

    // Get the maximum concurrent limit for this parent-child relationship
    const maxConcurrent = parentRole
      ? getMaxConcurrent(parentRole, role)
      : 1; // Root agents (like ProjectManager) can only have 1 instance

    if (maxConcurrent === 0) {
      throw new Error(`Agent ${parentRole || 'root'} cannot spawn ${role}`);
    }

    // Initialize tracking if needed
    if (!this.activeAgents.has(limitKey)) {
      this.activeAgents.set(limitKey, new Set());
    }
    if (!this.waitQueue.has(limitKey)) {
      this.waitQueue.set(limitKey, []);
    }

    const activeCount = this.activeAgents.get(limitKey)?.size || 0;

    // If we can spawn immediately, do so
    if (activeCount < maxConcurrent) {
      const agentId = this._spawnAgent(role, taskDescription, parentId, limitKey);
      this.emit('agentSpawned', { agentId, role, taskDescription, parentId, parentRole });
      return agentId;
    }

    // Otherwise, queue the request
    const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    this.emit('agentQueued', {
      requestId,
      role,
      taskDescription,
      parentId,
      parentRole,
      queuePosition: this.waitQueue.get(limitKey).length
    });

    return new Promise((resolve, reject) => {
      this.waitQueue.get(limitKey).push({
        resolve,
        reject,
        requestId,
        role,
        taskDescription,
        parentId,
        parentRole,
        limitKey,
        queuedAt: Date.now()
      });
    });
  }

  /**
   * Internal method to spawn an agent
   */
  _spawnAgent(role, taskDescription, parentId, limitKey) {
    this.agentCounter++;
    const agentId = `${role}-${this.agentCounter}`;

    this.activeAgents.get(limitKey).add(agentId);
    this.agentMetadata.set(agentId, {
      role,
      taskDescription,
      parentId,
      limitKey,
      startTime: Date.now()
    });

    return agentId;
  }

  /**
   * Release an agent back to the pool
   * Automatically spawns next queued agent if any
   *
   * @param {string} agentId - Agent ID to release
   */
  releaseAgent(agentId) {
    const metadata = this.agentMetadata.get(agentId);
    if (!metadata) {
      console.warn(`Attempted to release unknown agent: ${agentId}`);
      return;
    }

    const { role, limitKey } = metadata;

    // Remove from active set
    this.activeAgents.get(limitKey)?.delete(agentId);

    // Emit completion event
    const duration = Date.now() - metadata.startTime;
    this.emit('agentCompleted', {
      agentId,
      role,
      duration,
      taskDescription: metadata.taskDescription
    });

    // Clean up metadata
    this.agentMetadata.delete(agentId);

    // Process queue for this limit key
    this._processQueue(limitKey);
  }

  /**
   * Process the queue for a specific limit key
   */
  _processQueue(limitKey) {
    const queue = this.waitQueue.get(limitKey);
    if (!queue || queue.length === 0) {
      return;
    }

    // Extract parent role and child role from limitKey
    const [parentRole, childRole] = limitKey.split(':');
    const maxConcurrent = parentRole
      ? getMaxConcurrent(parentRole, childRole)
      : 1;

    let activeCount = this.activeAgents.get(limitKey)?.size || 0;

    // Spawn as many queued agents as possible
    while (activeCount < maxConcurrent && queue.length > 0) {
      const request = queue.shift();
      const agentId = this._spawnAgent(request.role, request.taskDescription, request.parentId, limitKey);

      this.emit('agentSpawned', {
        agentId,
        role: request.role,
        taskDescription: request.taskDescription,
        parentId: request.parentId,
        parentRole: request.parentRole,
        wasQueued: true,
        queuedDuration: Date.now() - request.queuedAt
      });

      request.resolve(agentId);
      activeCount++; // Update local count
    }
  }

  /**
   * Get current status of the agent pool
   *
   * @returns {Object} Pool status
   */
  getPoolStatus() {
    const status = {
      active: {},
      queued: {},
      available: {},
      agents: []
    };

    // Calculate status for each role
    for (const [role, activeSet] of this.activeAgents.entries()) {
      const maxConcurrent = getMaxConcurrent(role);
      const activeCount = activeSet.size;
      const queuedCount = this.waitQueue.get(role)?.length || 0;

      status.active[role] = activeCount;
      status.queued[role] = queuedCount;
      status.available[role] = maxConcurrent - activeCount;
    }

    // Add agent details
    for (const [agentId, metadata] of this.agentMetadata.entries()) {
      status.agents.push({
        id: agentId,
        role: metadata.role,
        taskDescription: metadata.taskDescription,
        parentId: metadata.parentId,
        runningTime: Date.now() - metadata.startTime
      });
    }

    return status;
  }

  /**
   * Get agents by parent ID
   *
   * @param {string} parentId - Parent agent ID
   * @returns {Array} Array of child agent IDs
   */
  getChildAgents(parentId) {
    const children = [];
    for (const [agentId, metadata] of this.agentMetadata.entries()) {
      if (metadata.parentId === parentId) {
        children.push(agentId);
      }
    }
    return children;
  }

  /**
   * Get agent metadata
   *
   * @param {string} agentId - Agent ID
   * @returns {Object|null} Agent metadata or null
   */
  getAgentMetadata(agentId) {
    return this.agentMetadata.get(agentId) || null;
  }

  /**
   * Check if an agent is active
   *
   * @param {string} agentId - Agent ID
   * @returns {boolean}
   */
  isAgentActive(agentId) {
    return this.agentMetadata.has(agentId);
  }

  /**
   * Get queue position for a parent-child relationship
   *
   * @param {string} parentRole - Parent agent role (null for root)
   * @param {string} childRole - Child agent role
   * @returns {number} Number of requests in queue
   */
  getQueueLength(parentRole, childRole) {
    const limitKey = parentRole ? `${parentRole}:${childRole}` : `:${childRole}`;
    return this.waitQueue.get(limitKey)?.length || 0;
  }

  /**
   * Emergency shutdown - reject all queued requests
   */
  shutdown() {
    for (const [role, queue] of this.waitQueue.entries()) {
      while (queue.length > 0) {
        const request = queue.shift();
        request.reject(new Error('Agent pool shutting down'));
      }
    }

    this.activeAgents.clear();
    this.agentMetadata.clear();
    this.waitQueue.clear();
  }
}
