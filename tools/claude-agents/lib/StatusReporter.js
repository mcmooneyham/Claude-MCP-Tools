/**
 * Status Reporter
 *
 * Provides real-time streaming updates about agent activities:
 * 1. Agent spawns, completions, and queue status
 * 2. File lock acquisitions and releases
 * 3. Task progress and milestones
 * 4. Overall project status
 */

import EventEmitter from 'events';

export class StatusReporter extends EventEmitter {
  constructor() {
    super();

    // Event history for reporting
    this.eventHistory = [];
    this.maxHistorySize = 1000;

    // Current status cache
    this.currentStatus = {
      phase: 'idle',
      activeAgents: 0,
      completedTasks: 0,
      errors: 0,
      startTime: null
    };

    // Agent status tracking
    this.agentStatuses = new Map(); // agentId -> status object
  }

  /**
   * Initialize the status reporter
   */
  initialize() {
    this.currentStatus.startTime = Date.now();
    this.currentStatus.phase = 'initializing';
    this._addEvent('system', 'Agent team initializing...');
  }

  /**
   * Start a project phase
   */
  startPhase(phaseName) {
    this.currentStatus.phase = phaseName;
    this._addEvent('phase', `Starting phase: ${phaseName}`);
    this.emit('phaseStarted', { phase: phaseName, timestamp: Date.now() });
  }

  /**
   * Complete a project phase
   */
  completePhase(phaseName, summary = '') {
    this._addEvent('phase', `Completed phase: ${phaseName}${summary ? ' - ' + summary : ''}`);
    this.emit('phaseCompleted', { phase: phaseName, summary, timestamp: Date.now() });
  }

  /**
   * Report agent spawn
   */
  reportAgentSpawn(agentId, role, taskDescription, parentId) {
    this.currentStatus.activeAgents++;

    this.agentStatuses.set(agentId, {
      role,
      status: 'starting',
      taskDescription,
      parentId,
      startTime: Date.now(),
      progress: 0
    });

    const parentInfo = parentId ? ` (spawned by ${parentId})` : '';
    this._addEvent('agent', `✓ ${role} [${agentId}] started${parentInfo}: ${taskDescription}`);

    this.emit('agentSpawned', {
      agentId,
      role,
      taskDescription,
      parentId,
      timestamp: Date.now()
    });
  }

  /**
   * Report agent queued
   */
  reportAgentQueued(role, taskDescription, queuePosition) {
    this._addEvent('queue', `⏳ ${role} queued (position ${queuePosition + 1}): ${taskDescription}`);

    this.emit('agentQueued', {
      role,
      taskDescription,
      queuePosition,
      timestamp: Date.now()
    });
  }

  /**
   * Report agent progress update
   */
  reportAgentProgress(agentId, status, progress = null, message = '') {
    const agentStatus = this.agentStatuses.get(agentId);
    if (agentStatus) {
      agentStatus.status = status;
      if (progress !== null) {
        agentStatus.progress = progress;
      }
      agentStatus.lastUpdate = Date.now();
    }

    const progressStr = progress !== null ? ` (${Math.round(progress * 100)}%)` : '';
    this._addEvent('progress', `${agentId}: ${status}${progressStr}${message ? ' - ' + message : ''}`);

    this.emit('agentProgress', {
      agentId,
      status,
      progress,
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Report agent completion
   */
  reportAgentCompletion(agentId, result = 'success', summary = '') {
    this.currentStatus.activeAgents--;
    this.currentStatus.completedTasks++;

    const agentStatus = this.agentStatuses.get(agentId);
    if (agentStatus) {
      const duration = Date.now() - agentStatus.startTime;
      const durationStr = this._formatDuration(duration);

      const icon = result === 'success' ? '✅' : '⚠️';
      this._addEvent('completion', `${icon} ${agentId} completed in ${durationStr}${summary ? ': ' + summary : ''}`);

      this.emit('agentCompleted', {
        agentId,
        role: agentStatus.role,
        result,
        summary,
        duration,
        timestamp: Date.now()
      });

      // Remove from active tracking
      this.agentStatuses.delete(agentId);
    }
  }

  /**
   * Report agent error
   */
  reportAgentError(agentId, error) {
    this.currentStatus.errors++;

    const agentStatus = this.agentStatuses.get(agentId);
    const errorMsg = error.message || String(error);

    this._addEvent('error', `❌ ${agentId} encountered error: ${errorMsg}`);

    this.emit('agentError', {
      agentId,
      role: agentStatus?.role,
      error: errorMsg,
      timestamp: Date.now()
    });
  }

  /**
   * Report file lock acquired
   */
  reportLockAcquired(agentId, filePath) {
    this._addEvent('lock', `🔒 ${agentId} acquired lock on ${filePath}`);

    this.emit('lockAcquired', {
      agentId,
      filePath,
      timestamp: Date.now()
    });
  }

  /**
   * Report file lock released
   */
  reportLockReleased(agentId, filePath, duration) {
    const durationStr = this._formatDuration(duration);
    this._addEvent('lock', `🔓 ${agentId} released lock on ${filePath} (held for ${durationStr})`);

    this.emit('lockReleased', {
      agentId,
      filePath,
      duration,
      timestamp: Date.now()
    });
  }

  /**
   * Report file lock queued
   */
  reportLockQueued(agentId, filePath, currentHolder, queuePosition) {
    this._addEvent('lock', `⏳ ${agentId} waiting for lock on ${filePath} (held by ${currentHolder}, position ${queuePosition})`);

    this.emit('lockQueued', {
      agentId,
      filePath,
      currentHolder,
      queuePosition,
      timestamp: Date.now()
    });
  }

  /**
   * Report milestone achieved
   */
  reportMilestone(milestone, details = '') {
    this._addEvent('milestone', `🎯 Milestone: ${milestone}${details ? ' - ' + details : ''}`);

    this.emit('milestone', {
      milestone,
      details,
      timestamp: Date.now()
    });
  }

  /**
   * Report decision made
   */
  reportDecision(decision, rationale = '') {
    this._addEvent('decision', `📋 Decision: ${decision}${rationale ? ' - ' + rationale : ''}`);

    this.emit('decision', {
      decision,
      rationale,
      timestamp: Date.now()
    });
  }

  /**
   * Report general info
   */
  reportInfo(message) {
    this._addEvent('info', `ℹ️  ${message}`);

    this.emit('info', {
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Report warning
   */
  reportWarning(message) {
    this._addEvent('warning', `⚠️  ${message}`);

    this.emit('warning', {
      message,
      timestamp: Date.now()
    });
  }

  /**
   * Internal method to add event to history
   */
  _addEvent(type, message) {
    const event = {
      type,
      message,
      timestamp: Date.now()
    };

    this.eventHistory.push(event);

    // Trim history if too large
    if (this.eventHistory.length > this.maxHistorySize) {
      this.eventHistory.shift();
    }

    // Also emit raw event for real-time streaming
    this.emit('event', event);
  }

  /**
   * Format duration in human-readable form
   */
  _formatDuration(ms) {
    if (ms < 1000) {
      return `${ms}ms`;
    } else if (ms < 60000) {
      return `${(ms / 1000).toFixed(1)}s`;
    } else if (ms < 3600000) {
      return `${(ms / 60000).toFixed(1)}m`;
    } else {
      return `${(ms / 3600000).toFixed(1)}h`;
    }
  }

  /**
   * Get current overall status
   */
  getStatus() {
    const runtime = this.currentStatus.startTime
      ? Date.now() - this.currentStatus.startTime
      : 0;

    return {
      phase: this.currentStatus.phase,
      activeAgents: this.currentStatus.activeAgents,
      completedTasks: this.currentStatus.completedTasks,
      errors: this.currentStatus.errors,
      runtime: this._formatDuration(runtime),
      runtimeMs: runtime
    };
  }

  /**
   * Get detailed agent statuses
   */
  getAgentStatuses() {
    const statuses = [];

    for (const [agentId, status] of this.agentStatuses.entries()) {
      const runtime = Date.now() - status.startTime;
      statuses.push({
        agentId,
        role: status.role,
        status: status.status,
        taskDescription: status.taskDescription,
        parentId: status.parentId,
        progress: status.progress,
        runtime: this._formatDuration(runtime),
        runtimeMs: runtime
      });
    }

    return statuses;
  }

  /**
   * Get recent events
   */
  getRecentEvents(count = 50) {
    const start = Math.max(0, this.eventHistory.length - count);
    return this.eventHistory.slice(start);
  }

  /**
   * Get events by type
   */
  getEventsByType(type, count = 50) {
    const filtered = this.eventHistory.filter(e => e.type === type);
    const start = Math.max(0, filtered.length - count);
    return filtered.slice(start);
  }

  /**
   * Format status as text for display
   */
  formatStatusText() {
    const status = this.getStatus();
    const agents = this.getAgentStatuses();
    const recentEvents = this.getRecentEvents(10);

    let text = `
╔════════════════════════════════════════════════════════════════╗
║                    AGENT TEAM STATUS                           ║
╠════════════════════════════════════════════════════════════════╣
║ Phase: ${status.phase.padEnd(54)} ║
║ Runtime: ${status.runtime.padEnd(52)} ║
║ Active Agents: ${String(status.activeAgents).padEnd(48)} ║
║ Completed Tasks: ${String(status.completedTasks).padEnd(46)} ║
║ Errors: ${String(status.errors).padEnd(53)} ║
╚════════════════════════════════════════════════════════════════╝
`;

    if (agents.length > 0) {
      text += `\n📊 ACTIVE AGENTS:\n`;
      for (const agent of agents) {
        const progressBar = agent.progress > 0
          ? `[${'█'.repeat(Math.floor(agent.progress * 10))}${'░'.repeat(10 - Math.floor(agent.progress * 10))}]`
          : '';
        text += `  • ${agent.agentId} (${agent.role}): ${agent.status} ${progressBar}\n`;
        text += `    Task: ${agent.taskDescription}\n`;
        text += `    Runtime: ${agent.runtime}\n`;
      }
    }

    if (recentEvents.length > 0) {
      text += `\n📝 RECENT ACTIVITY:\n`;
      for (const event of recentEvents) {
        const time = new Date(event.timestamp).toLocaleTimeString();
        text += `  [${time}] ${event.message}\n`;
      }
    }

    return text;
  }

  /**
   * Generate final summary report
   */
  generateSummary() {
    const status = this.getStatus();
    const errorEvents = this.getEventsByType('error');
    const milestones = this.getEventsByType('milestone');
    const decisions = this.getEventsByType('decision');

    let summary = `
╔════════════════════════════════════════════════════════════════╗
║                    PROJECT COMPLETION SUMMARY                   ║
╠════════════════════════════════════════════════════════════════╣
║ Total Runtime: ${status.runtime.padEnd(47)} ║
║ Tasks Completed: ${String(status.completedTasks).padEnd(45)} ║
║ Errors Encountered: ${String(status.errors).padEnd(42)} ║
╚════════════════════════════════════════════════════════════════╝
`;

    if (milestones.length > 0) {
      summary += `\n🎯 MILESTONES ACHIEVED:\n`;
      for (const m of milestones) {
        summary += `  • ${m.message}\n`;
      }
    }

    if (decisions.length > 0) {
      summary += `\n📋 KEY DECISIONS:\n`;
      for (const d of decisions) {
        summary += `  • ${d.message}\n`;
      }
    }

    if (errorEvents.length > 0) {
      summary += `\n❌ ERRORS:\n`;
      for (const e of errorEvents) {
        summary += `  • ${e.message}\n`;
      }
    }

    return summary;
  }

  /**
   * Clear history and reset
   */
  reset() {
    this.eventHistory = [];
    this.currentStatus = {
      phase: 'idle',
      activeAgents: 0,
      completedTasks: 0,
      errors: 0,
      startTime: null
    };
    this.agentStatuses.clear();
  }
}
