# Claude Agents - Hierarchical AI Development Team

A Model Context Protocol (MCP) server that provides Claude Code with access to a complete hierarchical AI development team. Delegate entire projects to specialized agents that handle everything from planning to implementation to testing.

## Overview

The Claude Agents tool creates a comprehensive development team with specialized roles:

- **Project Manager**: Top-level orchestration and coordination
- **Product Owner**: Requirements analysis and feature prioritization
- **Architect**: System design and technical architecture
- **Tech Lead**: Implementation planning and developer coordination
- **Developers**: Senior, Mid, and Junior developers for implementation
- **Code Reviewer**: Code quality and best practices enforcement
- **QA Lead**: Testing strategy and quality assurance
- **QA Tester**: Functional testing and bug reporting
- **Security Engineer**: Security analysis and vulnerability detection
- **DevOps**: Infrastructure, deployment, and CI/CD
- **Data Engineer**: Database design and data pipelines
- **ML Engineer**: Machine learning and AI features
- **UX Designer**: User experience and UI design
- **Technical Writer**: Documentation and guides

## Features

### Hierarchical Agent Structure
Agents can spawn sub-agents based on a defined hierarchy, breaking down complex projects into manageable tasks. Each agent operates autonomously within their scope.

### Intelligent Task Delegation
The Project Manager analyzes requirements and delegates tasks to the most appropriate team members based on their expertise and availability.

### Queue-Based Concurrency Control
Each agent type has a maximum concurrent capacity. When capacity is reached, requests are queued and processed in order.

### File Locking System
Ensures only one agent can edit a file at a time, preventing conflicts and race conditions.

### Real-Time Status Updates
Streaming status updates show what each agent is working on, progress, milestones, and any issues encountered.

### Session-Only Persistence
Agents exist only during the current session, with a final summary saved at completion.

## Installation

### 1. Install Dependencies

```bash
cd tools/claude-agents
npm install
```

### 2. Configure Environment

Set your Anthropic API key:

```bash
export ANTHROPIC_API_KEY="your-api-key"
```

Or add to your shell profile (`.bashrc`, `.zshrc`, etc.):

```bash
echo 'export ANTHROPIC_API_KEY="your-api-key"' >> ~/.bashrc
```

### 3. Add to MCP Configuration

Add to your project's `mcp.json`:

```json
{
  "mcpServers": {
    "claude-agents": {
      "command": "node",
      "args": ["/path/to/Claude-MCP-Tools/tools/claude-agents/index.js"],
      "env": {
        "ANTHROPIC_API_KEY": "your-api-key"
      }
    }
  }
}
```

Or install globally:

```bash
cd tools/claude-agents
npm link

# Then in any project:
{
  "mcpServers": {
    "claude-agents": {
      "command": "claude-agents"
    }
  }
}
```

## Usage

### Starting a Project

Use the `start_project` tool to delegate a complete project to the agent team:

```typescript
// Example: Claude Code calling the tool
@claude-agents start_project
  --projectDescription "Build a REST API for a task management system with user authentication, CRUD operations for tasks, and SQLite database"
  --goals '["User registration and login", "Task CRUD endpoints", "Database schema", "API documentation", "Unit tests"]'
```

The agent team will:
1. Analyze requirements (Product Owner)
2. Design architecture (Architect)
3. Plan implementation (Tech Lead)
4. Implement features (Developers)
5. Review code (Code Reviewer)
6. Test functionality (QA Team)
7. Set up deployment (DevOps)
8. Write documentation (Technical Writer)

### Monitoring Progress

Get real-time status:

```typescript
@claude-agents get_status --format text
```

View recent activity:

```typescript
@claude-agents get_recent_activity --count 100
```

### Emergency Shutdown

If something goes wrong:

```typescript
@claude-agents emergency_shutdown
```

## Agent Hierarchy

### Level 0: Orchestration
- **Project Manager** (1 max): Top-level coordination

### Level 1: Strategy
- **Product Owner** (1 max): Requirements
- **Architect** (2 max): Design
- **QA Lead** (1 max): Quality strategy
- **DevOps** (2 max): Infrastructure
- **Data Engineer** (2 max): Data systems
- **ML Engineer** (2 max): ML/AI
- **UX Designer** (2 max): User experience
- **Technical Writer** (2 max): Documentation

### Level 2: Tactics
- **Tech Lead** (2 max): Development planning
- **QA Tester** (4 max): Testing
- **Security Engineer** (2 max): Security

### Level 3: Execution
- **Senior Dev** (4 max): Complex features
- **Code Reviewer** (3 max): Code review

### Level 4: Implementation
- **Mid Dev** (6 max): Standard features
- **Junior Dev** (8 max): Simple tasks

## How It Works

### 1. Project Initialization
The Project Manager agent is spawned with the project description and goals.

### 2. Task Breakdown
The PM analyzes requirements and creates an execution plan with phases.

### 3. Delegation
Tasks are delegated to specialized agents based on:
- Agent expertise and role
- Task complexity
- Agent availability (queue-based)

### 4. Execution
Agents work autonomously:
- Acquire file locks before editing
- Make decisions within their scope
- Report progress regularly
- Spawn sub-agents for subtasks

### 5. Coordination
The orchestrator:
- Manages agent pools and queuing
- Enforces file locking
- Streams status updates
- Tracks overall progress

### 6. Completion
When all tasks finish:
- Generate final summary
- Release all resources
- Return results to Claude Code

## Configuration

### Agent Pool Caps

Modify caps in `lib/AgentDefinitions.js`:

```javascript
export const AGENT_HIERARCHY = {
  SeniorDev: {
    level: 3,
    canSpawn: ['MidDev', 'JuniorDev'],
    maxConcurrent: 4  // Change this
  }
};
```

### File Lock Timeout

Adjust timeout in orchestrator initialization:

```javascript
const orchestrator = new AgentOrchestrator({
  lockTimeout: 10 * 60 * 1000  // 10 minutes
});
```

### Status Update Frequency

Modify interval in `index.js`:

```javascript
const statusInterval = setInterval(() => {
  // ...
}, 5000);  // 5 seconds
```

## Architecture

### Core Components

#### AgentOrchestrator (`lib/AgentOrchestrator.js`)
- Main coordination engine
- Spawns and manages agents using Claude Agent SDK
- Integrates all other components

#### AgentPoolManager (`lib/AgentPoolManager.js`)
- Manages agent spawning with caps
- Queue-based request handling
- Agent lifecycle tracking

#### FileLockManager (`lib/FileLockManager.js`)
- Exclusive file access control
- Lock acquisition and release
- Queue-based lock requests

#### StatusReporter (`lib/StatusReporter.js`)
- Real-time event streaming
- Progress tracking
- Final summary generation

#### AgentDefinitions (`lib/AgentDefinitions.js`)
- Agent role definitions
- Hierarchy structure
- System prompts and capabilities

## Advanced Usage

### Custom Agent Roles

Add new agent types by:

1. Adding to `AGENT_HIERARCHY` in `AgentDefinitions.js`
2. Adding definition to `AGENT_DEFINITIONS`
3. Updating parent agents' `canSpawn` arrays

### Integration with Existing Tools

While claude-agents is independent, you could integrate it with other tools:

```javascript
// In agent prompts, reference other tools if needed
const customPrompt = `${basePrompt}

AVAILABLE TOOLS:
- Use @context-manager for persistent project context
- Use @code-fixer for systematic code analysis
`;
```

### Event Subscriptions

Subscribe to real-time events programmatically:

```javascript
orchestrator.onStatusUpdate((event) => {
  console.log(`[${event.type}] ${event.message}`);
});
```

## Limitations

### Claude Agent SDK Constraints
- Subagents cannot spawn other subagents (SDK limitation)
- This tool works around it by having the orchestrator manage all spawns

### Concurrency Limits
- Respect your Anthropic API rate limits
- Default caps are conservative to prevent API overload
- Adjust caps based on your API tier

### File Conflicts
- Only one agent can edit a file at a time
- Agents may wait in queue if file is locked
- Consider this when breaking down tasks

### Cost Considerations
- Multiple concurrent agents = multiple API calls
- Monitor usage and costs
- Use smaller models (haiku) for simple agents

## Troubleshooting

### Agents Not Spawning
- Check ANTHROPIC_API_KEY is set correctly
- Verify network connectivity
- Check API rate limits

### File Lock Timeouts
- Increase lock timeout if agents need more time
- Check for deadlocks (rare but possible)
- Use emergency_shutdown and restart

### High API Costs
- Reduce maxConcurrent caps for agent types
- Use haiku model for more agent types
- Break projects into smaller phases

### Status Updates Not Showing
- Status updates print to stderr every 5 seconds
- Check your terminal/IDE shows stderr output
- Try get_status tool manually

## Examples

### Simple REST API
```typescript
@claude-agents start_project
  --projectDescription "Create a REST API for a blog with posts, comments, and users"
  --goals '["User authentication", "Post CRUD", "Comment system", "API tests"]'
```

### Full-Stack Application
```typescript
@claude-agents start_project
  --projectDescription "Build a task management SPA with React frontend, Node.js backend, PostgreSQL database, and Docker deployment"
  --goals '["React UI with routing", "REST API", "Database schema", "Authentication", "Deployment config", "Documentation"]'
```

### ML Feature
```typescript
@claude-agents start_project
  --projectDescription "Add recommendation engine to existing e-commerce platform"
  --goals '["User behavior data collection", "Collaborative filtering model", "Model training pipeline", "API integration", "Performance monitoring"]'
```

## Development

### Running Tests
```bash
npm test
```

### Local Development
```bash
# Start MCP server in debug mode
node --inspect index.js
```

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Credits

Built with:
- [Claude Agent SDK](https://github.com/anthropics/claude-agent-sdk) by Anthropic
- [Model Context Protocol](https://github.com/modelcontextprotocol/sdk) SDK

## Support

For issues, questions, or contributions:
- GitHub Issues: [Create an issue](https://github.com/your-repo/issues)
- Documentation: [Claude Agent SDK Docs](https://platform.claude.com/docs/en/agent-sdk/overview)
