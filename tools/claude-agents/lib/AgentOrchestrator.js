/**
 * Agent Orchestrator
 *
 * Core component that orchestrates the entire agent team:
 * 1. Manages agent lifecycle (spawn, monitor, complete)
 * 2. Coordinates between AgentPoolManager and FileLockManager
 * 3. Delegates tasks through agent hierarchy
 * 4. Streams status updates via StatusReporter
 * 5. Uses Claude Agent SDK to spawn and manage agents
 */

import { query } from '@anthropic-ai/claude-agent-sdk';
import { AgentPoolManager } from './AgentPoolManager.js';
import { FileLockManager } from './FileLockManager.js';
import { StatusReporter } from './StatusReporter.js';
import {
  getAgentDefinition,
  canSpawnAgent,
  getAllAgentRoles,
  AGENT_DEFINITIONS
} from './AgentDefinitions.js';

export class AgentOrchestrator {
  constructor(options = {}) {
    // Initialize managers
    this.poolManager = new AgentPoolManager();
    this.lockManager = new FileLockManager();
    this.statusReporter = new StatusReporter();

    // Configuration
    this.apiKey = options.apiKey || process.env.ANTHROPIC_API_KEY;
    this.projectRoot = options.projectRoot || process.cwd();

    // Active agent sessions
    this.activeSessions = new Map(); // agentId -> session info

    // Session state
    this.projectDescription = null;
    this.projectGoals = [];
    this.sessionActive = false;

    // Wire up event handlers
    this._setupEventHandlers();
  }

  /**
   * Initialize the orchestrator
   */
  async initialize() {
    this.poolManager.initialize();
    this.statusReporter.initialize();

    this.statusReporter.reportInfo('Agent orchestrator initialized');
  }

  /**
   * Setup event handlers for cross-component communication
   */
  _setupEventHandlers() {
    // Pool manager events
    this.poolManager.on('agentSpawned', (event) => {
      this.statusReporter.reportAgentSpawn(
        event.agentId,
        event.role,
        event.taskDescription,
        event.parentId
      );
    });

    this.poolManager.on('agentQueued', (event) => {
      this.statusReporter.reportAgentQueued(
        event.role,
        event.taskDescription,
        event.queuePosition
      );
    });

    this.poolManager.on('agentCompleted', (event) => {
      this.statusReporter.reportAgentCompletion(
        event.agentId,
        'success',
        `Completed in ${(event.duration / 1000).toFixed(1)}s`
      );
    });

    // Lock manager events
    this.lockManager.on('lockAcquired', (event) => {
      this.statusReporter.reportLockAcquired(event.agentId, event.filePath);
    });

    this.lockManager.on('lockReleased', (event) => {
      this.statusReporter.reportLockReleased(
        event.agentId,
        event.filePath,
        event.holdDuration
      );
    });

    this.lockManager.on('lockQueued', (event) => {
      this.statusReporter.reportLockQueued(
        event.agentId,
        event.filePath,
        event.currentHolder,
        event.queuePosition
      );
    });
  }

  /**
   * Start a new development project
   */
  async startProject(projectDescription, goals = []) {
    if (this.sessionActive) {
      throw new Error('A project session is already active');
    }

    this.sessionActive = true;
    this.projectDescription = projectDescription;
    this.projectGoals = goals;

    this.statusReporter.startPhase('Project Initialization');
    this.statusReporter.reportInfo(`Starting project: ${projectDescription}`);

    try {
      // Spawn the Project Manager as the top-level orchestrator
      const projectManagerPrompt = `
You are the Project Manager for a new development project.

PROJECT DESCRIPTION:
${projectDescription}

PROJECT GOALS:
${goals.map((g, i) => `${i + 1}. ${g}`).join('\n')}

YOUR RESPONSIBILITIES:
1. Analyze the project requirements thoroughly
2. Create a comprehensive execution plan with phases
3. Delegate tasks to specialized team members
4. Monitor progress and coordinate between teams
5. Ensure goals are met

IMPORTANT INSTRUCTIONS:
- You can spawn sub-agents using the Task tool
- Available agent types: ${getAllAgentRoles().join(', ')}
- Each agent has specific expertise - delegate appropriately
- Provide regular status updates about progress
- Make clear decisions and document them
- Break the project into manageable phases

DELEGATION RULES:
- ProductOwner: Requirements analysis, feature specs
- Architect: System design, architecture
- TechLead: Implementation planning, developer coordination
- QALead: Testing strategy, quality assurance
- DevOps: Infrastructure, deployment
- DataEngineer: Database, data pipelines
- MLEngineer: ML/AI features
- UXDesigner: UI/UX design
- TechnicalWriter: Documentation

Begin by analyzing the requirements and creating an execution plan.
Then delegate tasks to the appropriate team members.
`;

      // Request PM agent from pool (root agent, no parent)
      const pmAgentId = await this.poolManager.requestAgent(
        'ProjectManager',
        'Orchestrate entire project development',
        null, // no parentId for root agent
        null  // no parentRole for root agent
      );

      // Execute PM agent
      await this._executeAgent(pmAgentId, 'ProjectManager', projectManagerPrompt);

      this.statusReporter.completePhase('Project Initialization', 'Project completed successfully');
      this.statusReporter.reportMilestone('Project Completed', 'All tasks finished');

      return this.statusReporter.generateSummary();
    } catch (error) {
      this.statusReporter.reportAgentError('system', error);
      throw error;
    } finally {
      this.sessionActive = false;
    }
  }

  /**
   * Execute an agent using Claude Agent SDK
   */
  async _executeAgent(agentId, role, prompt, parentId = null) {
    const agentDef = getAgentDefinition(role);
    if (!agentDef) {
      throw new Error(`Unknown agent role: ${role}`);
    }

    this.statusReporter.reportAgentProgress(agentId, 'running', 0.1, 'Agent started');

    // Build agent configuration with all possible sub-agents
    const agentConfig = this._buildAgentConfig(role, agentId, parentId);

    try {
      // Create the query with the agent configuration
      const queryOptions = {
        model: agentDef.model || 'sonnet',
        systemPrompt: agentDef.prompt,
        agents: agentConfig,
        maxTurns: 100,
        permissionMode: 'default'
      };

      // Store session info
      this.activeSessions.set(agentId, {
        role,
        parentId,
        startTime: Date.now(),
        queryOptions
      });

      // Execute the agent
      const agentQuery = query({
        prompt,
        options: queryOptions
      });

      let finalResult = null;
      let turnCount = 0;

      // Stream agent execution
      for await (const message of agentQuery) {
        turnCount++;

        // Handle different message types
        if (message.type === 'assistant' || message.type === 'partial_assistant') {
          // Agent is thinking/responding
          if (message.text) {
            this.statusReporter.reportAgentProgress(
              agentId,
              'working',
              Math.min(0.9, turnCount / 100),
              message.text.substring(0, 100)
            );
          }
        } else if (message.type === 'result') {
          // Agent completed
          finalResult = message;
          this.statusReporter.reportAgentProgress(agentId, 'completed', 1.0, 'Agent finished');
        } else if (message.type === 'tool_use') {
          // Agent is using a tool
          this.statusReporter.reportAgentProgress(
            agentId,
            'executing_tool',
            Math.min(0.8, turnCount / 100),
            `Using tool: ${message.tool_name}`
          );
        }
      }

      // Clean up
      this.activeSessions.delete(agentId);
      this.poolManager.releaseAgent(agentId);
      this.lockManager.releaseAllLocksForAgent(agentId);

      return finalResult;
    } catch (error) {
      this.statusReporter.reportAgentError(agentId, error);
      this.activeSessions.delete(agentId);
      this.poolManager.releaseAgent(agentId);
      this.lockManager.releaseAllLocksForAgent(agentId);
      throw error;
    }
  }

  /**
   * Build agent configuration with all spawnable sub-agents
   */
  _buildAgentConfig(role, agentId, parentId) {
    const config = {};

    // Add all agent definitions as potential sub-agents
    for (const [agentRole, definition] of Object.entries(AGENT_DEFINITIONS)) {
      // Check if this agent can spawn the sub-agent
      if (canSpawnAgent(role, agentRole)) {
        config[agentRole.toLowerCase()] = {
          description: definition.description,
          prompt: this._buildSubAgentPrompt(definition.prompt, agentId, agentRole),
          tools: definition.tools,
          model: definition.model || 'inherit'
        };
      }
    }

    return config;
  }

  /**
   * Build sub-agent prompt with context and file locking instructions
   */
  _buildSubAgentPrompt(basePrompt, parentId, role) {
    return `${basePrompt}

CONTEXT:
- You were spawned by agent: ${parentId}
- Your role: ${role}
- Project root: ${this.projectRoot}

FILE LOCKING RULES:
- Before editing any file, you MUST check if it's locked
- If a file is locked by another agent, you must wait or work on something else
- Always release file locks when done editing
- Never edit files that are locked by other agents

REPORTING:
- Provide progress updates as you work
- Report any blockers or issues immediately
- When complete, summarize what you accomplished

TASK SCOPE:
- Focus ONLY on your assigned task
- Do not work outside your task scope
- If you need help with something outside your scope, report it
- Delegate subtasks to appropriate team members if needed

Begin working on your assigned task now.
`;
  }

  /**
   * Get overall status of the agent team
   */
  getStatus() {
    return {
      orchestrator: this.statusReporter.getStatus(),
      pool: this.poolManager.getPoolStatus(),
      locks: this.lockManager.getStatus(),
      agents: this.statusReporter.getAgentStatuses(),
      session: {
        active: this.sessionActive,
        projectDescription: this.projectDescription,
        goals: this.projectGoals
      }
    };
  }

  /**
   * Get status as formatted text
   */
  getStatusText() {
    return this.statusReporter.formatStatusText();
  }

  /**
   * Get recent activity
   */
  getRecentActivity(count = 50) {
    return this.statusReporter.getRecentEvents(count);
  }

  /**
   * Subscribe to real-time status updates
   */
  onStatusUpdate(callback) {
    this.statusReporter.on('event', callback);
  }

  /**
   * Unsubscribe from status updates
   */
  offStatusUpdate(callback) {
    this.statusReporter.off('event', callback);
  }

  /**
   * Emergency shutdown
   */
  async shutdown() {
    this.statusReporter.reportWarning('Initiating emergency shutdown...');

    // Shutdown all managers
    this.poolManager.shutdown();
    this.lockManager.shutdown();

    // Clear active sessions
    this.activeSessions.clear();

    this.sessionActive = false;
    this.statusReporter.reportInfo('Orchestrator shutdown complete');
  }
}
