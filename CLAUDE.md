# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Claude-MCP-Tools is a development hub for creating universal MCP (Model Context Protocol) tools that work globally across all Claude Code projects. The repository contains:

- **tools/**: Individual MCP tools (context-manager, code-fixer, etc.)
- **deploy.sh**: Automated deployment system to `~/.claude/global-tools`
- **mcp-global.json**: Global MCP configuration template

## Key Architecture

### MCP Tool Structure
Each tool follows the standard MCP pattern:
- `index.js`: Main server using `@modelcontextprotocol/sdk`
- `lib/`: Core functionality modules
- `package.json`: ES modules (`"type": "module"`)
- `README.md`: Tool documentation
- `GLOBAL_REQUIREMENTS.md`: Mandatory usage patterns

### Global Deployment System
Tools are deployed globally via:
1. `./deploy.sh <tool-name>` - Deploy specific tool
2. `./deploy.sh all` - Deploy all tools
3. Copies to `~/.claude/global-tools/`
4. Installs dependencies (`npm install`)
5. Updates global `~/.claude/CLAUDE.md` with tool requirements

## Development Commands

### Deploy Tools
```bash
# Deploy all tools globally
./deploy.sh all

# Deploy specific tool
./deploy.sh context-manager

# List available tools
./deploy.sh list
```

### Test Tools
```bash
# Test context-manager
node tools/context-manager/index.js

# Test code-fixer
node tools/code-fixer/index.js
```

### Add Tool to Project
```bash
# Use helper script
~/.claude/global-tools/add-tool.sh context-manager

# Manual addition to mcp.json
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
- **Purpose**: Universal context preservation across Claude sessions
- **Key Components**: ContextManager, DocumentationEngine, KnowledgeGraph, ContextSearchIndex
- **Context Storage**: `.claude-context/` directory in project root
- **Project Detection**: Auto-detects project name from package.json, Cargo.toml, go.mod, or directory name
- **Essential Commands**: `generate_briefing`, `get_context`, `preserve_session`
- **Project Parameter**: Optional `--project "ProjectName"` parameter to override auto-detection

### code-fixer
- **Purpose**: Systematic code analysis and fixing across all languages
- **Key Components**: CodeFixerEngine, PatternRegistry, BuilderManager, SolutionEngine
- **Analysis Modes**: surface, deep, comprehensive
- **Target Patterns**: `.`, `src/**/*.js`, `build_errors`

## Project-Specific Context

### Context Manager Project Parameter
The context manager supports specifying a project name for display purposes:

```bash
# Use auto-detected project name (default)
@context get_context --area "authentication"

# Override display name (data still stored per-project directory)
@context get_context --area "authentication" --project "MyProject"

# Generate briefing with custom display name
@context generate_briefing --project "MyProject"
```

**Important**: 
- Context data is always stored in the current project's `.claude-context/` directory
- The `--project` parameter only affects display headers, not data storage location
- Each project directory maintains its own persistent context across sessions
- Context automatically loads existing data when Claude Code starts in a project

## Tool Development Guidelines

### Creating New Tools
1. Create directory in `tools/`
2. Follow MCP SDK patterns with ES modules
3. Use `process.cwd()` for project-agnostic operation
4. Include comprehensive error handling
5. Create `GLOBAL_REQUIREMENTS.md` for mandatory usage
6. Document all commands in `README.md`

### Global Requirements Pattern
```markdown
### X. Tool Name (@tool-name)
**REQUIRED USAGE**:
- **When to use**: Description and command
- **For scenarios**: Specific use cases

**CRITICAL**: When this tool is mandatory.
```

### Dependencies
- All tools use `@modelcontextprotocol/sdk` ^0.5.0
- Additional tool-specific dependencies in individual package.json
- Node.js >=16.0.0 required

## Important Implementation Details

### Project Detection
- Tools auto-detect project type using `process.cwd()`
- Support multiple languages/frameworks
- Graceful fallback for unknown project types

### Error Handling
- Comprehensive error handling in all MCP handlers
- Graceful degradation when tools fail
- Clear error messages for debugging

### File Management
- Tools create necessary directories automatically
- Use `.claude-context/` for context storage
- Respect `.gitignore` patterns

## Integration Points

### With Global CLAUDE.md
- Deployment script automatically updates `~/.claude/CLAUDE.md`
- Includes tool requirements and availability
- Enforces mandatory usage patterns

### With Project MCP Configuration
- Tools designed to work in any project
- Add via `mcp.json` configuration
- Helper scripts for easy integration