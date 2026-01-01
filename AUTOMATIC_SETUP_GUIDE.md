# Automatic Claude Setup Guide

## What We've Implemented

### 1. **Auto-Updating ~/.claude/CLAUDE.md**
The `deploy.sh` script now automatically:
- Updates the global CLAUDE.md when you deploy tools
- Lists all deployed tools in the "GLOBAL TOOL AVAILABILITY" section
- Adds tool-specific requirements (like context manager usage patterns)
- Creates the file if it doesn't exist
- Makes backups before updating

**Usage:**
```bash
cd ~/Documents/Claude-MCP-Tools
./deploy.sh context-manager
# ~/.claude/CLAUDE.md is automatically updated!
```

### 2. **Non-Interactive Auto-Setup**
The `~/.claude/auto-setup.sh` script now:
- Runs silently by default (no user input needed)
- Only sets up projects that look like code projects
- Skips if already configured
- Can be run with `--interactive` flag for manual mode

**Usage:**
```bash
cd /any/new/project
~/.claude/auto-setup.sh  # Silent mode
# or
~/.claude/auto-setup.sh --interactive  # Ask questions
```

### 3. **Automatic Setup When Using Claude**
Setup happens automatically when you run `claude` in a project!

## Installation Instructions

### Step 1: Enable Shell Integration

Add this line to your `~/.zshrc` (for Zsh) or `~/.bashrc` (for Bash):

```bash
# Claude automatic project setup
source ~/.claude/shell-integration.sh
```

Then reload your shell:
```bash
source ~/.zshrc  # or source ~/.bashrc
```

### Step 2: Test It

1. **Test automatic setup:**
   ```bash
   mkdir test-project
   cd test-project
   git init
   claude  # First time running claude triggers setup!
   # You'll see mcp.json and CLAUDE.md were created
   ```

2. **Test tool deployment:**
   ```bash
   claude-deploy-tool context-manager
   # Check ~/.claude/CLAUDE.md - it's updated!
   ```

3. **Test new project creation:**
   ```bash
   claude-new-project my-awesome-app
   # Creates directory, initializes git, sets up Claude
   ```

## How It Works

### Automatic Setup on Claude Usage
When you run `claude` in a directory:
1. The wrapper checks if `.claude-context` exists
2. If not, checks if it's a project (has .git, package.json, etc.)
3. Runs auto-setup silently before running claude
4. Creates `.claude-context` to mark as done

### Smart Project Detection
Recognizes projects by:
- `.git` directory
- `package.json` (Node.js)
- `Cargo.toml` (Rust)
- `go.mod` (Go)
- `pom.xml` (Java)
- `requirements.txt` (Python)
- And more...

### Why This Approach Is Better
- **No overhead**: Only runs when you actually use Claude
- **No cd pollution**: Doesn't hook into frequently-used commands
- **Explicit intent**: Setup happens when you want to use Claude
- **Clean**: No constant filesystem checks on every directory change

### Available Shell Commands

After sourcing shell-integration.sh:

```bash
# Create new project with Claude
claude-new-project my-app

# Add global tool to current project
claude-add-tool context-manager

# Deploy tool globally
claude-deploy-tool my-new-tool

# Manual setup (interactive)
claude-setup

# Manual setup (silent)
claude-setup-silent
```

## Customization

### Disable Automatic Setup
Set environment variable:
```bash
export CLAUDE_AUTO_SETUP_SILENT=false
```

### Custom Project Detection
Edit `is_project_dir()` in auto-setup.sh to add more project types.

### Tool-Specific Requirements
Edit `update_tool_requirements()` in deploy.sh to add custom requirements for each tool.

## Benefits

1. **Zero Friction**: Just `cd` into a project and it's ready
2. **Always Updated**: Global CLAUDE.md stays current with deployed tools
3. **No Manual Steps**: Everything happens automatically
4. **Customizable**: Can be tailored to your workflow
5. **Non-Intrusive**: Silent mode doesn't interrupt your work

## Troubleshooting

### Setup Not Running?
```bash
# Check if shell integration is loaded
type claude_auto_setup_on_cd
```

### Wrong Directory?
Auto-setup only runs in directories that look like projects.

### Already Setup?
Auto-setup won't run if:
- `mcp.json` exists
- `.claude-context/.setup-done` exists

Delete these to re-run setup.

## Next Steps

1. Source the shell integration
2. Deploy your tools
3. Watch as every project automatically gets Claude superpowers!

No more manual setup needed! 🎉