#!/bin/bash

# Script to add a global Claude MCP tool to current project
# Usage: ~/Documents/Claude-MCP-Tools/add-global-tool.sh <tool-name>

TOOL_NAME=$1
GLOBAL_DIR="$HOME/.claude/global-tools"

if [ -z "$TOOL_NAME" ]; then
    echo "Usage: add-global-tool.sh <tool-name>"
    echo ""
    echo "Available global tools:"
    ls -1 "$GLOBAL_DIR" 2>/dev/null | grep -v "add-tool.sh" || echo "  No tools deployed yet"
    exit 1
fi

if [ ! -d "$GLOBAL_DIR/$TOOL_NAME" ]; then
    echo "Error: Tool '$TOOL_NAME' not found in global tools"
    echo "Run 'deploy.sh $TOOL_NAME' first to deploy it globally"
    exit 1
fi

# Check if mcp.json exists
if [ ! -f "mcp.json" ]; then
    echo "Creating mcp.json..."
    cat > mcp.json << EOF
{
  "mcpServers": {
    "$TOOL_NAME": {
      "command": "node",
      "args": ["$HOME/.claude/global-tools/$TOOL_NAME/index.js"]
    }
  }
}
EOF
    echo "✓ Created mcp.json with $TOOL_NAME"
else
    echo ""
    echo "Add this to your mcp.json file:"
    echo ""
    echo '    "'$TOOL_NAME'": {'
    echo '      "command": "node",'
    echo '      "args": ["'$HOME'/.claude/global-tools/'$TOOL_NAME'/index.js"]'
    echo '    }'
    echo ""
    echo "Note: Don't forget to add a comma after the previous server entry!"
fi