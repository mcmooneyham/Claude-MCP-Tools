# Claude MCP Tools - Setup Instructions

## Quick Start

To set up Claude with all MCP servers on a new computer:

```bash
# Clone or copy this repository
git clone [repository-url] ~/Documents/Claude-MCP-Tools
# OR copy the folder to ~/Documents/Claude-MCP-Tools

# Run the setup script
cd ~/Documents/Claude-MCP-Tools
./setup-claude-mcp.sh

# Reload your shell
source ~/.zshrc  # or ~/.bashrc depending on your shell

# Start using Claude
claude-local
```

## What the Setup Script Does

1. **Checks Prerequisites**
   - Verifies Node.js is installed
   - Creates necessary directory structure

2. **Installs Claude Locally**
   - Installs Claude CLI in `~/.claude/local/`
   - Sets up proper permissions

3. **Deploys MCP Servers**
   - Copies all MCP tools to `~/.claude/global-tools/`
   - Installs dependencies for each tool
   - Configures the following servers:
     - **context-manager**: Universal context preservation across sessions
     - **code-fixer**: Systematic code analysis and fixing
     - **code-reasoning**: Sequential thinking for complex problems
     - **memory-bank**: Track progress and decisions
     - **filesystem**: File system operations

4. **Creates Wrapper Scripts**
   - `claude-with-mcp-smart`: Ensures MCP servers are configured
   - `ensure-mcp-servers-fast.sh`: Optimized MCP server checker

5. **Sets Up Shell Integration**
   - Adds aliases and functions to your shell profile
   - Creates the following commands:
     - `claude`: Auto-setup and run (installs if needed)
     - `claude-local`: Run Claude with MCP servers
     - `claude-status`: Check MCP server status
     - `claude-new-project`: Start a new Claude project
     - `claude-add-tool`: Add MCP tool to current project

## Prerequisites

- **Node.js** (v16 or higher)
- **npm** (comes with Node.js)
- **macOS** or **Linux** (Windows users: use WSL)

## Manual Installation

If the setup script doesn't work, you can install manually:

### 1. Install Claude locally
```bash
mkdir -p ~/.claude/local
cd ~/.claude/local
npm init -y
npm install @anthropic-ai/claude-code
```

### 2. Deploy MCP tools
```bash
cd ~/Documents/Claude-MCP-Tools
./deploy.sh all
```

### 3. Add to your shell profile
```bash
echo 'alias claude-local="~/.claude/local/claude-with-mcp"' >> ~/.zshrc
source ~/.zshrc
```

## Using Claude with MCP Servers

Once installed, you can use Claude in several ways:

### Basic Usage
```bash
# Start Claude with all MCP servers
claude-local

# Check MCP server status
claude-status

# Start a new project
claude-new-project
```

### In Your Projects
The MCP servers will automatically be available in Claude. You can:
- Use `@context` to manage project context
- Use `@code-fixer` to analyze and fix code
- Use `@memory-bank` to track progress
- Use `@filesystem` for file operations

## Troubleshooting

### MCP servers not connecting
```bash
# Re-run the ensure script
~/.claude/ensure-mcp-servers-fast.sh

# Check status
claude-status
```

### Claude command not found
```bash
# Reload your shell profile
source ~/.zshrc  # or ~/.bashrc

# Or manually run
~/.claude/local/claude-with-mcp
```

### Permission errors
```bash
# Fix permissions
chmod +x ~/.claude/local/claude*
chmod +x ~/.claude/*.sh
```

## Updating

To update the MCP tools:
```bash
cd ~/Documents/Claude-MCP-Tools
git pull  # if using git
./deploy.sh all
```

## Uninstalling

To remove everything:
```bash
rm -rf ~/.claude
# Remove the line sourcing claude-shell-integration.sh from your shell profile
```

## File Structure After Installation

```
~/.claude/
├── local/
│   ├── claude
│   ├── claude-with-mcp
│   ├── claude-with-mcp-smart
│   └── node_modules/
├── global-tools/
│   ├── context-manager/
│   ├── code-fixer/
│   ├── code-reasoning/
│   ├── memory-bank-mcp/
│   └── MCP-Servers/
├── ensure-mcp-servers-fast.sh
├── claude-shell-integration.sh
└── README.md
```

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review ~/.claude/README.md for quick reference
3. Check MCP server logs if servers fail to connect

## License

[Your license here]