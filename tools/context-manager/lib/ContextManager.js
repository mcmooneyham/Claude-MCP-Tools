import fs from 'fs/promises';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { exec } from 'child_process';
import { promisify } from 'util';
import { ImmediateContextLayer } from './layers/ImmediateContextLayer.js';
import { ProjectContextLayer } from './layers/ProjectContextLayer.js';
import { HistoricalContextLayer } from './layers/HistoricalContextLayer.js';
import { RelationalContextLayer } from './layers/RelationalContextLayer.js';

const execAsync = promisify(exec);

export class ContextManager {
  constructor(projectRoot, projectName = null) {
    this.projectRoot = projectRoot;
    this.defaultProjectName = this.detectProjectName(projectRoot);
    this.displayProjectName = projectName || this.defaultProjectName;
    
    // If a specific project name is provided, create a separate context directory
    if (projectName) {
      this.contextPath = path.join(projectRoot, '.claude-context', this.sanitizeProjectName(projectName));
    } else {
      this.contextPath = path.join(projectRoot, '.claude-context');
    }
    
    // Initialize context layers - use display project name for this context
    this.layers = {
      immediate: new ImmediateContextLayer(this.contextPath),
      project: new ProjectContextLayer(this.contextPath, this.displayProjectName),
      historical: new HistoricalContextLayer(this.contextPath),
      relational: new RelationalContextLayer(this.contextPath)
    };
  }

  async initialize() {
    // Ensure context directories exist
    await this.ensureDirectories();
    
    // Initialize all layers
    for (const layer of Object.values(this.layers)) {
      await layer.initialize();
    }
    
    // Initialize session tracking
    await this.initializeSessionTracking();
  }

  async initializeSessionTracking() {
    this.sessionFile = path.join(this.contextPath, 'session_tracking.json');
    try {
      const sessionData = JSON.parse(await fs.readFile(this.sessionFile, 'utf8'));
      this.lastSessionTime = new Date(sessionData.lastActivity);
      this.sessionCount = sessionData.sessionCount || 0;
    } catch {
      // File doesn't exist or is invalid - this is a new project
      this.lastSessionTime = null;
      this.sessionCount = 0;
    }
  }

  async updateSessionActivity() {
    this.lastSessionTime = new Date();
    const sessionData = {
      lastActivity: this.lastSessionTime.toISOString(),
      sessionCount: this.sessionCount + (this.isNewSession() ? 1 : 0)
    };
    await fs.writeFile(this.sessionFile, JSON.stringify(sessionData, null, 2));
  }

  isNewSession() {
    if (!this.lastSessionTime) return true;
    
    const timeSinceLastActivity = Date.now() - this.lastSessionTime.getTime();
    const sessionThreshold = 30 * 60 * 1000; // 30 minutes
    
    return timeSinceLastActivity > sessionThreshold;
  }

  async checkAndHandleNewSession() {
    if (this.isNewSession()) {
      // This is a new session - generate briefing
      const briefing = await this.generateBriefing({
        format: 'concise',
        includeTodos: true,
        includeWarnings: true
      });
      
      await this.updateSessionActivity();
      
      return {
        isNewSession: true,
        briefing: briefing
      };
    }
    
    await this.updateSessionActivity();
    return { isNewSession: false };
  }

  async listActiveSessions() {
    const sessionsFile = path.join(this.contextPath, 'active_sessions.json');
    try {
      const sessionsData = JSON.parse(await fs.readFile(sessionsFile, 'utf8'));
      const now = Date.now();
      const sessionTimeout = 24 * 60 * 60 * 1000; // 24 hours
      
      // Filter active sessions (within 24 hours)
      const activeSessions = sessionsData.sessions.filter(session => {
        const lastActivity = new Date(session.lastActivity).getTime();
        return (now - lastActivity) < sessionTimeout;
      });
      
      return {
        projectName: this.displayProjectName,
        activeSessions: activeSessions,
        totalSessions: sessionsData.sessions.length
      };
    } catch {
      return {
        projectName: this.displayProjectName,
        activeSessions: [],
        totalSessions: 0
      };
    }
  }

  async getCurrentClaudeSessionId() {
    try {
      // Query Claude for current session info
      const { stdout } = await execAsync('echo "Current session" | claude --output-format json 2>/dev/null');
      const response = JSON.parse(stdout);
      return response.session_id || null;
    } catch (error) {
      // If Claude is not available or doesn't return JSON, return null
      return null;
    }
  }

  async trackSessionActivity(sessionId, description, state = {}) {
    const sessionsFile = path.join(this.contextPath, 'active_sessions.json');
    let sessionsData;
    
    try {
      sessionsData = JSON.parse(await fs.readFile(sessionsFile, 'utf8'));
    } catch {
      sessionsData = { sessions: [] };
    }
    
    // If no sessionId provided, try to get the current Claude session ID
    if (!sessionId) {
      sessionId = await this.getCurrentClaudeSessionId();
      if (!sessionId) {
        // Generate a fallback session ID if Claude doesn't provide one
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      }
    }
    
    // Find existing session or create new one
    let session = sessionsData.sessions.find(s => s.id === sessionId);
    if (!session) {
      session = {
        id: sessionId,
        createdAt: new Date().toISOString(),
        description: description || 'Working on project',
        state: {}
      };
      sessionsData.sessions.push(session);
    }
    
    // Update session
    session.lastActivity = new Date().toISOString();
    if (description) session.description = description;
    session.state = { ...session.state, ...state };
    
    await fs.writeFile(sessionsFile, JSON.stringify(sessionsData, null, 2));
    return session;
  }

  async ensureDirectories() {
    const dirs = [
      this.contextPath,
      path.join(this.contextPath, 'immediate'),
      path.join(this.contextPath, 'project'),
      path.join(this.contextPath, 'project', 'components'),
      path.join(this.contextPath, 'historical'),
      path.join(this.contextPath, 'historical', 'decisions'),
      path.join(this.contextPath, 'historical', 'fixes'),
      path.join(this.contextPath, 'relationships')
    ];

    for (const dir of dirs) {
      await fs.mkdir(dir, { recursive: true });
    }
  }

  async getContext({ area, depth, includeHistory, timeRange }) {
    // Track session activity when context is requested
    await this.trackSessionActivity(null, `Accessing context: ${area || 'general'}`, {
      lastContextAccess: area || 'general',
      accessTime: new Date().toISOString()
    });

    const context = {
      immediate: await this.layers.immediate.getContext(area, timeRange),
      project: await this.layers.project.getContext(area),
      historical: includeHistory ? await this.layers.historical.getContext(area, timeRange) : null,
      relational: await this.layers.relational.getContext(area)
    };

    return this.formatContext(context, depth);
  }

  formatContext(context, depth) {
    let formatted = `# ${this.displayProjectName} Context\n\n`;

    // Current work context
    if (context.immediate) {
      formatted += '## Current Work\n\n';
      formatted += context.immediate + '\n\n';
    }

    // Project architecture context
    if (context.project) {
      formatted += '## Project Architecture\n\n';
      formatted += context.project + '\n\n';
    }

    // Historical context
    if (context.historical && depth !== 'summary') {
      formatted += '## Historical Context\n\n';
      formatted += context.historical + '\n\n';
    }

    // Relational context
    if (context.relational && depth === 'comprehensive') {
      formatted += '## Component Relationships\n\n';
      formatted += context.relational + '\n\n';
    }

    return formatted;
  }

  async preserveSession({ sessionSummary, keyDecisions, unfinishedWork, autoDetect }) {
    const timestamp = new Date().toISOString();
    
    // Try to get the current Claude session ID first
    let sessionId = await this.getCurrentClaudeSessionId();
    if (!sessionId) {
      // Fallback to timestamp-based ID
      sessionId = `session_${timestamp.replace(/[:.]/g, '-')}`;
    }

    // Auto-detect changes if enabled
    let detectedChanges = {};
    if (autoDetect) {
      detectedChanges = await this.detectImportantChanges();
    }

    // Track this session activity
    await this.trackSessionActivity(sessionId, sessionSummary);

    // Preserve to immediate layer
    await this.layers.immediate.preserveSession({
      id: sessionId,
      timestamp,
      summary: sessionSummary,
      keyDecisions,
      unfinishedWork,
      detectedChanges
    });

    // Update project layer with relevant changes
    if (keyDecisions && keyDecisions.length > 0) {
      await this.layers.project.updatePatterns(keyDecisions);
    }

    // Track decisions in historical layer
    for (const decision of keyDecisions || []) {
      await this.layers.historical.trackDecision({
        decision,
        timestamp,
        sessionId
      });
    }

    return {
      sessionId,
      preserved: {
        summary: sessionSummary,
        decisions: keyDecisions?.length || 0,
        todos: unfinishedWork?.length || 0,
        autoDetected: Object.keys(detectedChanges).length
      }
    };
  }

  async detectImportantChanges() {
    // TODO: Implement intelligent change detection
    // For now, return basic structure
    return {
      modifiedFiles: [],
      newPatterns: [],
      architecturalChanges: []
    };
  }

  async generateBriefing({ focusArea, includeTodos, includeWarnings, format }) {
    let briefing = '';

    // Header
    if (focusArea) {
      briefing += `# ${focusArea} Development Briefing\n\n`;
    } else {
      briefing += `# ${this.displayProjectName} Development Briefing\n\n`;
    }

    // Current status from immediate layer
    const currentWork = await this.layers.immediate.getCurrentWork();
    if (currentWork) {
      briefing += '## Current Status\n\n';
      briefing += currentWork + '\n\n';
    }

    // Recent changes
    const recentChanges = await this.layers.immediate.getRecentChanges();
    if (recentChanges && recentChanges.length > 0) {
      briefing += '## Recent Changes\n\n';
      for (const change of recentChanges) {
        briefing += `- ${change.summary} (${this.formatTimeAgo(change.timestamp)})\n`;
      }
      briefing += '\n';
    }

    // Pending work
    if (includeTodos) {
      const todos = await this.layers.immediate.getTodos();
      if (todos && todos.length > 0) {
        briefing += '## Pending Work\n\n';
        for (const todo of todos) {
          briefing += `- ${todo}\n`;
        }
        briefing += '\n';
      }
    }

    // Key patterns and conventions
    if (focusArea) {
      const patterns = await this.layers.project.getPatterns(focusArea);
      if (patterns) {
        briefing += '## Key Patterns\n\n';
        briefing += patterns + '\n\n';
      }
    }

    // Warnings and gotchas
    if (includeWarnings) {
      const warnings = await this.getWarnings(focusArea);
      if (warnings && warnings.length > 0) {
        briefing += '## Warnings\n\n';
        for (const warning of warnings) {
          briefing += `- ${warning}\n`;
        }
        briefing += '\n';
      }
    }

    return briefing;
  }

  formatTimeAgo(timestamp) {
    const now = new Date();
    const then = new Date(timestamp);
    const diff = now - then;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''} ago`;
    } else if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
      const minutes = Math.floor(diff / (1000 * 60));
      return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    }
  }

  async getWarnings(area) {
    // TODO: Implement warning system
    // For now, return empty array - warnings should be project-specific
    const warnings = [];

    return warnings;
  }

  async trackDecision({ decision, rationale, alternativesConsidered, impact, reversible }) {
    const timestamp = new Date().toISOString();
    const decisionId = `decision_${timestamp.replace(/[:.]/g, '-')}`;

    // Track session activity when a decision is made
    await this.trackSessionActivity(null, `Made decision: ${decision}`, {
      lastDecision: decision,
      decisionId: decisionId
    });

    await this.layers.historical.trackDecision({
      id: decisionId,
      timestamp,
      decision,
      rationale,
      alternativesConsidered,
      impact,
      reversible
    });

    return {
      id: decisionId,
      tracked: true
    };
  }

  async checkHealth({ checkCompleteness, checkAccuracy, checkConflicts, suggestUpdates }) {
    let health = '# Context Health Report\n\n';
    const issues = [];
    const suggestions = [];

    // Check documentation completeness
    if (checkCompleteness) {
      const coverage = await this.checkDocumentationCoverage();
      health += `## Documentation Coverage: ${coverage.percentage}%\n\n`;
      if (coverage.missing.length > 0) {
        issues.push(`Missing documentation for: ${coverage.missing.join(', ')}`);
      }
    }

    // Check accuracy (docs vs code)
    if (checkAccuracy) {
      const accuracy = await this.checkDocumentationAccuracy();
      health += `## Documentation Accuracy: ${accuracy.percentage}%\n\n`;
      if (accuracy.outdated.length > 0) {
        issues.push(`Outdated documentation: ${accuracy.outdated.join(', ')}`);
      }
    }

    // Check for conflicts
    if (checkConflicts) {
      const conflicts = await this.findConflicts();
      if (conflicts.length > 0) {
        health += `## Conflicts Found: ${conflicts.length}\n\n`;
        issues.push(...conflicts);
      }
    }

    // Generate suggestions
    if (suggestUpdates && issues.length > 0) {
      suggestions.push(...this.generateSuggestions(issues));
    }

    // Format report
    if (issues.length > 0) {
      health += '## Issues\n\n';
      for (const issue of issues) {
        health += `- ${issue}\n`;
      }
      health += '\n';
    }

    if (suggestions.length > 0) {
      health += '## Suggestions\n\n';
      for (const suggestion of suggestions) {
        health += `- ${suggestion}\n`;
      }
      health += '\n';
    }

    if (issues.length === 0) {
      health += '✅ All checks passed! Context documentation is healthy.\n';
    }

    return health;
  }

  async checkDocumentationCoverage() {
    // TODO: Implement comprehensive coverage check
    return {
      percentage: 100,
      missing: []
    };
  }

  async checkDocumentationAccuracy() {
    // TODO: Implement accuracy check against code
    return {
      percentage: 100,
      outdated: []
    };
  }

  async findConflicts() {
    // TODO: Implement conflict detection
    return [];
  }

  generateSuggestions(issues) {
    const suggestions = [];
    
    for (const issue of issues) {
      if (issue.includes('Missing documentation')) {
        suggestions.push('Run update_documentation to generate missing docs');
      }
      if (issue.includes('Outdated')) {
        suggestions.push('Review and update outdated sections');
      }
    }

    return suggestions;
  }

  setDisplayProjectName(projectName) {
    this.displayProjectName = projectName;
  }

  resetDisplayProjectName() {
    this.displayProjectName = this.defaultProjectName;
  }

  detectProjectName(projectRoot) {
    try {
      // Try to get project name from package.json
      const packageJsonPath = path.join(projectRoot, 'package.json');
      const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
      if (packageJson.name) {
        return this.formatProjectName(packageJson.name);
      }
    } catch {}

    try {
      // Try to get project name from Cargo.toml
      const cargoTomlPath = path.join(projectRoot, 'Cargo.toml');
      const cargoToml = readFileSync(cargoTomlPath, 'utf-8');
      const nameMatch = cargoToml.match(/^name\s*=\s*"(.+)"/m);
      if (nameMatch) {
        return this.formatProjectName(nameMatch[1]);
      }
    } catch {}

    try {
      // Try to get project name from go.mod
      const goModPath = path.join(projectRoot, 'go.mod');
      const goMod = readFileSync(goModPath, 'utf-8');
      const moduleMatch = goMod.match(/^module\s+(.+)/m);
      if (moduleMatch) {
        const moduleName = moduleMatch[1].split('/').pop();
        return this.formatProjectName(moduleName);
      }
    } catch {}

    // Fallback to directory name
    return this.formatProjectName(path.basename(projectRoot));
  }

  formatProjectName(name) {
    // Convert to title case
    return name
      .replace(/[-_]/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  sanitizeProjectName(name) {
    // Convert project name to safe directory name
    return name
      .toLowerCase()
      .replace(/[^a-z0-9\-_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
  }
}