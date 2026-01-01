# Context Manager - Global MCP Tool

Universal context preservation for any project. Maintains project knowledge across Claude Code sessions.

## Features

- **Multi-Layer Context**: Immediate, Project, Historical, and Relational layers
- **Auto-Detection**: Automatically detects project type and structure
- **Smart Search**: Full-text search across all project documentation
- **Knowledge Graph**: Maps component relationships
- **Session Preservation**: Never lose context between sessions

## Installation

This tool is deployed globally via the Claude-MCP-Tools deployment system.

## Usage

### In any project's mcp.json:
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

### Commands

#### Start of session
```bash
@context generate_briefing
```

#### Get context for work area
```bash
@context get_context --area "authentication"
```

#### Search for information
```bash
@context find_context --query "error handling pattern"
```

#### Track decisions
```bash
@context track_decision --decision "Use JWT for auth" --rationale "Stateless and scalable"
```

#### End of session
```bash
@context preserve_session --session_summary "Implemented auth system"
```

## Project Structure

The tool creates a `.claude-context/` directory in your project root:

```
.claude-context/
├── immediate/          # Current session data
├── project/           # Architecture and patterns
├── historical/        # Past decisions and fixes
├── relationships/     # Component dependencies
└── search_index.json  # Search index
```

## Configuration

Create `.claude-context.json` in your project root for custom configuration:

```json
{
  "projectType": "auto",
  "documentationPaths": ["docs", "README.md"],
  "codePaths": ["src", "lib"],
  "ignorePatterns": ["**/node_modules/**", "**/build/**"]
}
```

## Supported Project Types

- Node.js/JavaScript (package.json)
- Python (requirements.txt, setup.py)
- Rust (Cargo.toml)
- Go (go.mod)
- Java (pom.xml, build.gradle)
- Swift/iOS (*.xcodeproj)
- Ruby (Gemfile)
- And more...

## Privacy

All context data is stored locally in your project. Nothing is sent to external services.