#!/bin/bash

# Claude MCP Tools - Complete Setup Script
# This script installs Claude locally and sets up all MCP servers
# Run this on a new computer to replicate the full environment

set -e  # Exit on error

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}     Claude MCP Tools - Complete Environment Setup     ${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════${NC}"
echo ""

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to detect shell and profile file
detect_shell_profile() {
    if [ -n "$ZSH_VERSION" ]; then
        echo "$HOME/.zshrc"
    elif [ -n "$BASH_VERSION" ]; then
        if [ -f "$HOME/.bash_profile" ]; then
            echo "$HOME/.bash_profile"
        else
            echo "$HOME/.bashrc"
        fi
    else
        echo "$HOME/.profile"
    fi
}

SHELL_PROFILE=$(detect_shell_profile)

# Step 1: Check for Node.js
echo -e "${YELLOW}Step 1: Checking Node.js installation...${NC}"
if ! command_exists node; then
    echo -e "${RED}Node.js not found. Please install Node.js first.${NC}"
    echo "Visit: https://nodejs.org/"
    exit 1
else
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✓ Node.js installed: $NODE_VERSION${NC}"
fi

# Step 2: Create Claude directory structure
echo -e "${YELLOW}Step 2: Creating Claude directory structure...${NC}"
mkdir -p ~/.claude/local
mkdir -p ~/.claude/global-tools
echo -e "${GREEN}✓ Created ~/.claude directories${NC}"

# Step 3: Check if Claude is installed locally
echo -e "${YELLOW}Step 3: Checking Claude local installation...${NC}"
if [ ! -f ~/.claude/local/claude ]; then
    echo "Installing Claude locally..."
    
    # Check if npm is available
    if ! command_exists npm; then
        echo -e "${RED}npm not found. Please install npm.${NC}"
        exit 1
    fi
    
    # Install Claude CLI locally
    cd ~/.claude/local
    npm init -y >/dev/null 2>&1
    npm install @anthropic-ai/claude-code
    
    # Create claude executable
    cat > ~/.claude/local/claude << 'EOF'
#!/usr/bin/env node
import('@anthropic-ai/claude-code/cli.js');
EOF
    chmod +x ~/.claude/local/claude
    
    echo -e "${GREEN}✓ Claude installed locally${NC}"
else
    echo -e "${GREEN}✓ Claude already installed locally${NC}"
fi

# Step 4: Deploy all MCP tools
echo -e "${YELLOW}Step 4: Deploying MCP tools...${NC}"
cd "$SCRIPT_DIR"
if [ -f ./deploy.sh ]; then
    echo "Running deployment script..."
    ./deploy.sh all
    echo -e "${GREEN}✓ MCP tools deployed${NC}"
else
    echo -e "${RED}deploy.sh not found. Copying tools manually...${NC}"
    cp -r tools/* ~/.claude/global-tools/
    
    # Install dependencies for each tool
    for tool in ~/.claude/global-tools/*/; do
        if [ -f "$tool/package.json" ]; then
            echo "Installing dependencies for $(basename $tool)..."
            (cd "$tool" && npm install)
        fi
    done
    echo -e "${GREEN}✓ MCP tools copied and dependencies installed${NC}"
fi

# Step 5: Create the optimized MCP server check script
echo -e "${YELLOW}Step 5: Creating MCP server management scripts...${NC}"

cat > ~/.claude/ensure-mcp-servers-fast.sh << 'EOF'
#!/bin/bash

# Claude MCP Server Persistence Script (Optimized)
# Ensures MCP servers remain configured for local Claude installation

CLAUDE_LOCAL="$HOME/.claude/local/claude"
GLOBAL_TOOLS="$HOME/.claude/global-tools"

echo "🔧 Ensuring MCP servers are configured for local Claude..."

# Cache the MCP list output once
MCP_LIST=$($CLAUDE_LOCAL mcp list 2>/dev/null)

# Function to check if a server is already configured
check_server() {
    local server_name=$1
    echo "$MCP_LIST" | grep -q "^$server_name:" && return 0 || return 1
}

# Function to add a server if not already configured
ensure_server() {
    local name=$1
    local command=$2
    shift 2
    local args=("$@")
    
    if check_server "$name"; then
        echo "✓ $name already configured"
    else
        echo "➕ Adding $name..."
        $CLAUDE_LOCAL mcp add "$name" "$command" "${args[@]}"
        # Update the cache after adding
        MCP_LIST=$($CLAUDE_LOCAL mcp list 2>/dev/null)
    fi
}

# Ensure all MCP servers are configured
ensure_server "context-manager" "node" "$GLOBAL_TOOLS/context-manager/index.js"
ensure_server "code-fixer" "node" "$GLOBAL_TOOLS/code-fixer/index.js"
ensure_server "code-reasoning" "node" "$GLOBAL_TOOLS/code-reasoning/dist/index.js"
ensure_server "memory-bank" "node" "$GLOBAL_TOOLS/memory-bank-mcp/build/index.js"
ensure_server "filesystem" "node" "$GLOBAL_TOOLS/MCP-Servers/src/filesystem/dist/index.js" "$HOME"

echo ""
echo "📋 Current MCP server status:"
echo "$MCP_LIST"

echo ""
echo "✅ MCP servers verification complete!"
EOF

chmod +x ~/.claude/ensure-mcp-servers-fast.sh
echo -e "${GREEN}✓ Created ensure-mcp-servers-fast.sh${NC}"

# Step 6: Create the claude-with-mcp-smart wrapper
echo -e "${YELLOW}Step 6: Creating claude-local wrapper...${NC}"

cat > ~/.claude/local/claude-with-mcp-smart << 'EOF'
#!/bin/bash

# Claude Local with MCP Servers
# This wrapper ensures MCP servers are always configured

# Ensure MCP servers are configured (using optimized version)
~/.claude/ensure-mcp-servers-fast.sh

# Launch Claude with --dangerously-skip-permissions and all other arguments passed through
exec ~/.claude/local/claude --dangerously-skip-permissions "$@"
EOF

chmod +x ~/.claude/local/claude-with-mcp-smart
echo -e "${GREEN}✓ Created claude-with-mcp-smart wrapper${NC}"

# Step 7: Create the main claude-with-mcp wrapper
cat > ~/.claude/local/claude-with-mcp << 'EOF'
#!/bin/bash

# Claude Local with MCP Servers - Redirects to smart version
exec ~/.claude/local/claude-with-mcp-smart "$@"
EOF

chmod +x ~/.claude/local/claude-with-mcp
echo -e "${GREEN}✓ Created claude-with-mcp wrapper${NC}"

# Step 8: Setup shell integration
echo -e "${YELLOW}Step 7: Setting up shell integration...${NC}"

# Create the shell integration script
cat > ~/.claude/claude-shell-integration.sh << 'EOF'
# Claude Shell Integration

# Main claude-local alias
alias claude-local='~/.claude/local/claude-with-mcp'

# Helper commands
alias claude-status='~/.claude/local/claude mcp list'
alias claude-new-project='~/.claude/local/claude --new'

# Function to add a tool to current project
claude-add-tool() {
    if [ -z "$1" ]; then
        echo "Usage: claude-add-tool <tool-name>"
        echo "Available tools: context-manager, code-fixer, code-reasoning, memory-bank, filesystem"
        return 1
    fi
    
    local tool_name=$1
    local mcp_file="mcp.json"
    
    if [ ! -f "$mcp_file" ]; then
        echo "Creating new mcp.json..."
        echo '{"mcpServers": {}}' > "$mcp_file"
    fi
    
    case "$tool_name" in
        "context-manager")
            echo "Adding context-manager to project..."
            # Add logic to modify mcp.json
            ;;
        "code-fixer")
            echo "Adding code-fixer to project..."
            # Add logic to modify mcp.json
            ;;
        *)
            echo "Unknown tool: $tool_name"
            return 1
            ;;
    esac
}

# Auto-setup function
claude() {
    # If Claude is not installed locally, run setup
    if [ ! -f ~/.claude/local/claude ]; then
        echo "Claude not found locally. Running setup..."
        if [ -f ~/Documents/Claude-MCP-Tools/setup-claude-mcp.sh ]; then
            ~/Documents/Claude-MCP-Tools/setup-claude-mcp.sh
        else
            echo "Setup script not found. Please run setup-claude-mcp.sh first."
            return 1
        fi
    fi
    
    # Run claude-local with all arguments
    claude-local "$@"
}

echo "🤖 Claude shell integration loaded"
echo "Commands: claude (auto-setup), claude-status, claude-new-project, claude-add-tool"
EOF

echo -e "${GREEN}✓ Created shell integration script${NC}"

# Step 9: Add to shell profile if not already present
echo -e "${YELLOW}Step 8: Adding to shell profile...${NC}"

if ! grep -q "claude-shell-integration.sh" "$SHELL_PROFILE" 2>/dev/null; then
    echo "" >> "$SHELL_PROFILE"
    echo "# Claude Shell Integration" >> "$SHELL_PROFILE"
    echo "[ -f ~/.claude/claude-shell-integration.sh ] && source ~/.claude/claude-shell-integration.sh" >> "$SHELL_PROFILE"
    echo -e "${GREEN}✓ Added to $SHELL_PROFILE${NC}"
else
    echo -e "${GREEN}✓ Shell integration already in $SHELL_PROFILE${NC}"
fi

# Step 10: Initial MCP server setup
echo -e "${YELLOW}Step 9: Running initial MCP server setup...${NC}"
~/.claude/ensure-mcp-servers-fast.sh

# Step 11: Create README for future reference
echo -e "${YELLOW}Step 10: Creating setup documentation...${NC}"

cat > ~/.claude/README.md << 'EOF'
# Claude MCP Tools Setup

This directory contains your local Claude installation with MCP servers.

## Directory Structure
- `local/` - Local Claude installation
- `global-tools/` - MCP server tools
- `claude-shell-integration.sh` - Shell commands and aliases

## Available Commands
- `claude` - Auto-setup and run Claude
- `claude-local` - Run Claude with MCP servers
- `claude-status` - Check MCP server status
- `claude-new-project` - Start new Claude project
- `claude-add-tool <name>` - Add MCP tool to current project

## MCP Servers Installed
1. context-manager - Universal context preservation
2. code-fixer - Systematic code analysis and fixing
3. code-reasoning - Sequential thinking for complex problems
4. memory-bank - Track progress and decisions
5. filesystem - File system operations

## Troubleshooting
If MCP servers aren't working:
1. Run: `~/.claude/ensure-mcp-servers-fast.sh`
2. Check status: `claude-status`
3. Restart shell: `source ~/.zshrc` (or ~/.bashrc)

## Source
Setup from: https://github.com/your-repo/Claude-MCP-Tools
EOF

echo -e "${GREEN}✓ Created ~/.claude/README.md${NC}"

# Final message
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}           Setup Complete! 🎉                          ${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${BLUE}To start using Claude with MCP servers:${NC}"
echo ""
echo "1. Reload your shell:"
echo -e "   ${YELLOW}source $SHELL_PROFILE${NC}"
echo ""
echo "2. Run Claude:"
echo -e "   ${YELLOW}claude-local${NC}"
echo ""
echo "Or use the auto-setup command:"
echo -e "   ${YELLOW}claude${NC}"
echo ""
echo -e "${BLUE}Available commands:${NC}"
echo "  • claude-local    - Run Claude with MCP servers"
echo "  • claude-status   - Check MCP server status"
echo "  • claude-add-tool - Add MCP tool to current project"
echo ""
echo -e "${GREEN}Happy coding with Claude MCP Tools! 🚀${NC}"