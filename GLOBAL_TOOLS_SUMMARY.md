# Claude MCP Global Tools System

## Overview

You now have a complete system for managing global MCP tools that work across ALL your projects!

## Structure

```
/Users/matthew/Documents/Claude-MCP-Tools/    # Development hub
├── tools/                                     # Tool source code
│   └── context-manager/                      # Universal context tool
├── deploy.sh                                 # Deploy tools globally
└── add-global-tool.sh                       # Add tools to projects

~/.claude/global-tools/                       # Deployed tools (created by deploy.sh)
└── context-manager/                          # Ready to use in any project
```

## How It Works

1. **Development**: Create/modify tools in `Claude-MCP-Tools/tools/`
2. **Deployment**: Run `deploy.sh` to copy to `~/.claude/global-tools/`
3. **Usage**: Add to any project's `mcp.json`

## Quick Commands

### Deploy a tool globally:
```bash
cd /Users/matthew/Documents/Claude-MCP-Tools
./deploy.sh context-manager
```

### Add to any project:
```bash
cd /path/to/any/project
/Users/matthew/Documents/Claude-MCP-Tools/add-global-tool.sh context
```

### Use in Claude Code:
```bash
# The global context tool is now available as @context
@context generate_briefing
@context find_context --query "authentication"
@context preserve_session
```

## Benefits

1. **Write Once, Use Everywhere**: Tools work in ANY project
2. **Easy Updates**: Just redeploy after changes
3. **Local Control**: Everything stays on your machine
4. **Project Agnostic**: Tools auto-detect project type
5. **Version Control**: Can git track the Claude-MCP-Tools folder

## Next Global Tools to Create

1. **code-fixer**: Universal code analysis and fixing
2. **project-scaffolder**: Create new projects with Claude integration
3. **dependency-analyzer**: Analyze and update dependencies
4. **test-generator**: Generate tests for any language
5. **docs-generator**: Auto-generate documentation

## Adding More Global Tools

1. Create tool in `Claude-MCP-Tools/tools/<tool-name>/`
2. Make it project-agnostic (use `process.cwd()` not hardcoded paths)
3. Run `./deploy.sh <tool-name>`
4. Add to projects as needed

## Example: Making orchestrator-fixer global

```bash
# Copy to global tools
cp -r /Users/matthew/Documents/Orchestrator/mcp-servers/orchestrator-fixer \
      /Users/matthew/Documents/Claude-MCP-Tools/tools/code-fixer

# Make it project-agnostic (edit to remove Orchestrator-specific code)
# Deploy
./deploy.sh code-fixer
```

Now you have a professional global tools system that scales with your needs!