# Claude MCP Tools Development Hub

This repository contains all custom MCP tools for Claude Code, with an automated deployment system to make them globally available.

## Structure

```
Claude-MCP-Tools/
├── tools/                    # All MCP tools
│   ├── context-manager/     # Universal context preservation
│   ├── code-fixer/         # Universal code analysis & fixing
│   ├── project-scaffolder/ # Create new projects
│   └── shared/            # Shared utilities
├── deploy.sh              # Deploy tools to ~/.claude/global-tools
├── mcp-global.json       # Global MCP configuration
└── README.md            # This file
```

## Quick Start

1. **Deploy all tools globally:**
   ```bash
   ./deploy.sh all
   ```

2. **Deploy a specific tool:**
   ```bash
   ./deploy.sh context-manager
   ```

3. **Add to any project's mcp.json:**
   ```json
   {
     "mcpServers": {
       "context": {
         "command": "node",
         "args": ["~/.claude/global-tools/context-manager/index.js"]
       }
     }
   }
   ```

## Available Tools

### context-manager
Universal context preservation for any project. Maintains project knowledge across Claude sessions.

### code-fixer
Systematic code analysis and fixing tool with validation and rollback capabilities.

### project-scaffolder
Quickly create new projects with best practices and Claude integration.

## Development

1. Create new tool in `tools/` directory
2. Test locally
3. Run `./deploy.sh <tool-name>` to deploy
4. Tool is now available globally!

## Adding Tools to Projects

### Option 1: Manual Addition
Add to your project's `mcp.json`:
```json
{
  "mcpServers": {
    "context": {
      "command": "node",
      "args": ["~/.claude/global-tools/context-manager/index.js"]
    }
  }
}
```

### Option 2: Use Helper Script
```bash
cd /path/to/your/project
~/.claude/global-tools/add-tool.sh context-manager
```

## Tool Development Guidelines

1. **Project-agnostic**: Tools should work in any project type
2. **Environment detection**: Use `process.cwd()` not hardcoded paths
3. **Error handling**: Include comprehensive error handling
4. **Documentation**: Document all commands in tool's README
5. **MCP structure**: Follow the standard MCP tool structure
6. **Global requirements**: Create `GLOBAL_REQUIREMENTS.md` to define mandatory usage

### Creating Global Requirements

Each tool should include a `GLOBAL_REQUIREMENTS.md` file that defines:
- When the tool must be used
- Essential commands and patterns
- Critical usage scenarios

Example structure:
```markdown
### X. Tool Name (@tool-name)
**REQUIRED USAGE**:
- **When to use**: Description and command
- **For scenarios**: Specific use cases

**CRITICAL**: When this tool is mandatory.
```

The deploy script automatically includes these in the global CLAUDE.md.

## Contributing

1. Create tool in `tools/` directory
2. Test thoroughly
3. Update this README
4. Deploy and test globally