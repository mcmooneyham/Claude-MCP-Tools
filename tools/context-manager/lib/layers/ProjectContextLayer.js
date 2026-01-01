import fs from 'fs/promises';
import path from 'path';

export class ProjectContextLayer {
  constructor(contextPath) {
    this.layerPath = path.join(contextPath, 'project');
    this.architectureFile = path.join(this.layerPath, 'architecture.md');
    this.patternsFile = path.join(this.layerPath, 'patterns.md');
    this.componentsPath = path.join(this.layerPath, 'components');
  }

  async initialize() {
    await fs.mkdir(this.componentsPath, { recursive: true });
    
    // Initialize default files if they don't exist
    await this.initializeDefaultFiles();
  }

  async initializeDefaultFiles() {
    // Check if architecture file exists
    try {
      await fs.access(this.architectureFile);
    } catch {
      await this.createDefaultArchitectureDoc();
    }

    // Check if patterns file exists
    try {
      await fs.access(this.patternsFile);
    } catch {
      await this.createDefaultPatternsDoc();
    }
  }

  async createDefaultArchitectureDoc() {
    const content = `# Orchestrator Architecture

## Overview
Orchestrator is a multi-agent development system that coordinates specialized AI agents to build software projects.

## Core Components

### 1. OrchestratorEngine
- Central coordination hub
- Manages project lifecycle
- Handles agent spawning and communication

### 2. WorkflowEngine
- Task orchestration
- Dependency management
- Progress tracking

### 3. Agent System
- BaseAgent: Core agent functionality
- Specialized agents for different roles
- Hierarchical task delegation

### 4. Universal Event Bus
- Asynchronous communication
- Event-driven architecture
- Project-scoped event routing

### 5. Claude Integration
- AI-powered decision making
- Natural language processing
- Code generation capabilities

## Key Design Decisions
- Agent-driven task delegation
- Event-based communication
- Project isolation
- Graceful error handling
`;

    await fs.writeFile(this.architectureFile, content, 'utf-8');
  }

  async createDefaultPatternsDoc() {
    const content = `# Orchestrator Design Patterns

## Communication Patterns

### Agent Communication
- All agents communicate through Universal Event Bus
- Events are project-scoped to prevent cross-contamination
- Async streams for reliable message delivery

### Task Delegation
- WorkflowEngine delegates only to ProjectManager
- ProjectManager uses Claude to decide execution vs delegation
- Agents spawn subordinates automatically when needed

## UI Patterns

### Timer-based Refresh
- UI views use 10-second timer intervals
- More efficient than event subscriptions for UI
- Prevents memory leaks from retained subscriptions

### Data Access
- Direct access to OrchestratorEngine.shared
- @MainActor for UI updates
- Published properties for reactive updates

## Error Handling

### Graceful Degradation
- Agents continue operating despite failures
- Error events propagated up hierarchy
- Automatic retry with exponential backoff

### Resource Management
- Agents unregister on shutdown
- Cleanup cascade through hierarchy
- Memory leak prevention

## Testing Patterns

### Integration Tests
- Real Claude integration for end-to-end tests
- Mock Claude for unit tests
- Programmatic test creation for automation
`;

    await fs.writeFile(this.patternsFile, content, 'utf-8');
  }

  async getContext(area) {
    let context = '';

    // Get architecture overview
    const architecture = await this.getArchitecture();
    if (architecture) {
      context += '### Architecture Overview\n\n';
      context += this.extractRelevantSection(architecture, area);
      context += '\n\n';
    }

    // Get relevant patterns
    const patterns = await this.getPatterns(area);
    if (patterns) {
      context += '### Design Patterns\n\n';
      context += patterns;
      context += '\n\n';
    }

    // Get component documentation if area matches
    if (area) {
      const componentDoc = await this.getComponentDoc(area);
      if (componentDoc) {
        context += '### Component Details\n\n';
        context += componentDoc;
      }
    }

    return context;
  }

  async getArchitecture() {
    try {
      return await fs.readFile(this.architectureFile, 'utf-8');
    } catch {
      return null;
    }
  }

  async getPatterns(area) {
    try {
      const content = await fs.readFile(this.patternsFile, 'utf-8');
      
      if (!area) return content;

      // Extract relevant section based on area
      return this.extractRelevantSection(content, area);
    } catch {
      return null;
    }
  }

  extractRelevantSection(content, area) {
    if (!area) return content;

    const areaLower = area.toLowerCase();
    const lines = content.split('\n');
    let relevant = [];
    let inRelevantSection = false;
    let sectionLevel = 0;

    for (const line of lines) {
      // Check if this is a header
      const headerMatch = line.match(/^(#+)\s+(.+)/);
      if (headerMatch) {
        const level = headerMatch[1].length;
        const title = headerMatch[2].toLowerCase();

        // Check if this section is relevant
        if (title.includes(areaLower) || areaLower.includes(title)) {
          inRelevantSection = true;
          sectionLevel = level;
        } else if (inRelevantSection && level <= sectionLevel) {
          // We've left the relevant section
          break;
        }
      }

      if (inRelevantSection) {
        relevant.push(line);
      }
    }

    return relevant.join('\n') || content;
  }

  async getComponentDoc(componentName) {
    const filename = `${componentName.toLowerCase().replace(/\s+/g, '_')}.md`;
    const filepath = path.join(this.componentsPath, filename);

    try {
      return await fs.readFile(filepath, 'utf-8');
    } catch {
      return null;
    }
  }

  async updatePatterns(newPatterns) {
    // Read existing patterns
    let content = await this.getPatterns() || '';

    // Add new patterns section
    content += '\n\n## Recently Established Patterns\n\n';
    
    for (const pattern of newPatterns) {
      content += `- ${pattern}\n`;
    }

    await fs.writeFile(this.patternsFile, content, 'utf-8');
  }

  async updateComponent(componentName, documentation) {
    const filename = `${componentName.toLowerCase().replace(/\s+/g, '_')}.md`;
    const filepath = path.join(this.componentsPath, filename);

    await fs.writeFile(filepath, documentation, 'utf-8');
  }
  
  setProjectName(projectName) {
    this.projectName = projectName;
  }
}