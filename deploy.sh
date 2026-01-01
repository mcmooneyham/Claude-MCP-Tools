#!/bin/bash

# Claude MCP Tools Deployment Script
# Deploys MCP tools from development to global location

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Paths
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
TOOLS_DIR="$SCRIPT_DIR/tools"
DEPLOY_DIR="$HOME/.claude/global-tools"
MCP_GLOBAL_CONFIG="$HOME/.claude/mcp-global.json"

# Ensure deployment directory exists
mkdir -p "$DEPLOY_DIR"

# Function to deploy a single tool
deploy_tool() {
    local tool_name=$1
    local source_path="$TOOLS_DIR/$tool_name"
    local dest_path="$DEPLOY_DIR/$tool_name"
    
    if [ ! -d "$source_path" ]; then
        echo -e "${RED}Error: Tool '$tool_name' not found in $TOOLS_DIR${NC}"
        return 1
    fi
    
    echo -e "${YELLOW}Deploying $tool_name...${NC}"
    
    # Remove old version if exists
    if [ -d "$dest_path" ]; then
        echo "  Removing old version..."
        rm -rf "$dest_path"
    fi
    
    # Copy tool to deployment directory
    echo "  Copying files..."
    cp -r "$source_path" "$dest_path"
    
    # Install dependencies if package.json exists
    if [ -f "$dest_path/package.json" ]; then
        echo "  Installing dependencies..."
        cd "$dest_path"
        npm install --silent
        cd - > /dev/null
    fi
    
    # Make executable if index.js has shebang
    if [ -f "$dest_path/index.js" ]; then
        chmod +x "$dest_path/index.js"
    fi
    
    echo -e "${GREEN}✓ $tool_name deployed successfully${NC}"
    echo ""
    
    # Update global CLAUDE.md after each tool deployment
    update_global_claude_md
    
    # Show how to add to mcp.json
    echo "To add to a project's mcp.json:"
    echo -e "${GREEN}\"$tool_name\": {
  \"command\": \"node\",
  \"args\": [\"$HOME/.claude/global-tools/$tool_name/index.js\"]
}${NC}"
    echo ""
}

# Function to update global MCP config and CLAUDE.md
update_global_config() {
    echo -e "${YELLOW}Updating global MCP configuration...${NC}"
    
    # Copy global config template
    if [ -f "$SCRIPT_DIR/mcp-global.json" ]; then
        cp "$SCRIPT_DIR/mcp-global.json" "$MCP_GLOBAL_CONFIG"
        echo -e "${GREEN}✓ Global MCP config updated${NC}"
    else
        echo -e "${YELLOW}No mcp-global.json template found${NC}"
    fi
    
    # Update global CLAUDE.md
    update_global_claude_md
}

# Function to update ~/.claude/CLAUDE.md with deployed tools
update_global_claude_md() {
    local GLOBAL_CLAUDE="$HOME/.claude/CLAUDE.md"
    local TOOLS_SECTION_MARKER="## 🔧 GLOBAL TOOL AVAILABILITY"
    
    echo -e "${YELLOW}Updating global CLAUDE.md...${NC}"
    
    # Create backup
    if [ -f "$GLOBAL_CLAUDE" ]; then
        cp "$GLOBAL_CLAUDE" "$GLOBAL_CLAUDE.bak"
    fi
    
    # Get list of deployed tools
    local deployed_tools=""
    for tool in "$DEPLOY_DIR"/*; do
        if [ -d "$tool" ] && [ "$(basename "$tool")" != "add-tool.sh" ]; then
            local tool_name=$(basename "$tool")
            local tool_desc=""
            
            # Try to get description from tool's README
            if [ -f "$tool/README.md" ]; then
                tool_desc=$(grep -m 1 "^#" "$tool/README.md" | sed 's/^#\+\s*//' || echo "$tool_name")
            else
                tool_desc="$tool_name"
            fi
            
            deployed_tools="${deployed_tools}- \`@${tool_name}\` - ${tool_desc}\n"
        fi
    done
    
    # If CLAUDE.md doesn't exist, create it from template
    if [ ! -f "$GLOBAL_CLAUDE" ]; then
        echo -e "${YELLOW}Creating new global CLAUDE.md...${NC}"
        cat > "$GLOBAL_CLAUDE" << 'EOF'
# GLOBAL CLAUDE CODE CONFIGURATION

This file provides MANDATORY guidance to Claude Code for ALL projects on this system.

## 🚨 MANDATORY GLOBAL TOOL USAGE

**CRITICAL**: The following tools are GLOBALLY AVAILABLE and MUST be used in ALL projects:

### Required Tool Usage Patterns

See specific tool sections below for detailed usage requirements.

## 🎯 AUTOMATIC TRIGGERS

These actions MUST be performed automatically based on available tools.

## 📋 ENFORCEMENT RULES

1. **NO EXCEPTIONS**: These tools must be used in EVERY project
2. **SEARCH FIRST**: Always use context search tools before manual searching
3. **CONTEXT FIRST**: Always get context before making changes
4. **PRESERVE ALWAYS**: Never end a session without preserving (if context tool available)

## 🔧 GLOBAL TOOL AVAILABILITY

Current global tools available in ALL projects:
EOF
    fi
    
    # Update the tools section
    # First, check if the marker exists
    if grep -q "$TOOLS_SECTION_MARKER" "$GLOBAL_CLAUDE"; then
        # Create a temporary file with everything up to and including the marker
        awk "/$TOOLS_SECTION_MARKER/{print; print \"\"; print \"Current global tools available in ALL projects:\"; exit}" "$GLOBAL_CLAUDE" > "$GLOBAL_CLAUDE.tmp"
        
        # Add the deployed tools
        echo -e "$deployed_tools" >> "$GLOBAL_CLAUDE.tmp"
        
        # Add any content after the tools list (look for next ## marker)
        awk "/$TOOLS_SECTION_MARKER/{flag=1; next} flag && /^##/{flag=0} !flag" "$GLOBAL_CLAUDE" >> "$GLOBAL_CLAUDE.tmp"
        
        # Replace the original file
        mv "$GLOBAL_CLAUDE.tmp" "$GLOBAL_CLAUDE"
    else
        # Just append the tools section
        echo -e "\n$TOOLS_SECTION_MARKER\n\nCurrent global tools available in ALL projects:\n$deployed_tools" >> "$GLOBAL_CLAUDE"
    fi
    
    # Update tool-specific requirements
    update_tool_requirements
    
    echo -e "${GREEN}✓ Global CLAUDE.md updated${NC}"
}

# Function to update tool-specific requirements in CLAUDE.md
update_tool_requirements() {
    local GLOBAL_CLAUDE="$HOME/.claude/CLAUDE.md"
    local REQUIREMENTS_SECTION=""
    
    # Collect requirements from all deployed tools
    for tool_dir in "$DEPLOY_DIR"/*; do
        if [ -d "$tool_dir" ]; then
            local tool_name=$(basename "$tool_dir")
            if [ "$tool_name" != "add-tool.sh" ]; then
                local req_file="$TOOLS_DIR/$tool_name/GLOBAL_REQUIREMENTS.md"
                if [ -f "$req_file" ]; then
                    REQUIREMENTS_SECTION="$REQUIREMENTS_SECTION\n\n$(cat "$req_file")"
                fi
            fi
        fi
    done
    
    # Remove existing tool requirements section and add new one
    if [ -n "$REQUIREMENTS_SECTION" ]; then
        # Create temp file with everything up to MANDATORY GLOBAL TOOL USAGE
        awk '/## 🚨 MANDATORY GLOBAL TOOL USAGE/{print; print ""; print "**CRITICAL**: The following tools are GLOBALLY AVAILABLE and MUST be used in ALL projects:"; exit}' "$GLOBAL_CLAUDE" > "$GLOBAL_CLAUDE.tmp"
        
        # Add collected requirements
        echo -e "$REQUIREMENTS_SECTION" >> "$GLOBAL_CLAUDE.tmp"
        
        # Add everything after the requirements (starting from ## 🎯 AUTOMATIC TRIGGERS)
        awk '/## 🎯 AUTOMATIC TRIGGERS/,EOF' "$GLOBAL_CLAUDE" >> "$GLOBAL_CLAUDE.tmp"
        
        # Replace original file
        mv "$GLOBAL_CLAUDE.tmp" "$GLOBAL_CLAUDE"
    fi
}

# Function to list available tools
list_tools() {
    echo -e "${YELLOW}Available tools:${NC}"
    for tool in "$TOOLS_DIR"/*; do
        if [ -d "$tool" ]; then
            tool_name=$(basename "$tool")
            echo "  - $tool_name"
        fi
    done
}

# Function to deploy all tools
deploy_all() {
    echo -e "${YELLOW}Deploying all tools...${NC}"
    echo ""
    
    for tool in "$TOOLS_DIR"/*; do
        if [ -d "$tool" ]; then
            tool_name=$(basename "$tool")
            deploy_tool "$tool_name"
        fi
    done
    
    update_global_config
}

# Function to create add-tool helper script
create_helper_scripts() {
    echo -e "${YELLOW}Creating helper scripts...${NC}"
    
    # Create add-tool script
    cat > "$DEPLOY_DIR/add-tool.sh" << 'EOF'
#!/bin/bash
# Add a global MCP tool to current project

TOOL_NAME=$1
DEPLOY_DIR="$HOME/.claude/global-tools"

if [ -z "$TOOL_NAME" ]; then
    echo "Usage: add-tool.sh <tool-name>"
    echo "Available tools:"
    ls -1 "$DEPLOY_DIR" | grep -v "add-tool.sh"
    exit 1
fi

if [ ! -d "$DEPLOY_DIR/$TOOL_NAME" ]; then
    echo "Error: Tool '$TOOL_NAME' not found"
    exit 1
fi

# Check if mcp.json exists
if [ ! -f "mcp.json" ]; then
    echo "Creating mcp.json..."
    echo '{"mcpServers": {}}' > mcp.json
fi

# Add tool configuration (this is simplified - in reality you'd use jq or proper JSON parsing)
echo ""
echo "Add this to your mcp.json:"
echo "\"$TOOL_NAME\": {"
echo "  \"command\": \"node\","
echo "  \"args\": [\"$HOME/.claude/global-tools/$TOOL_NAME/index.js\"]"
echo "}"
EOF
    
    chmod +x "$DEPLOY_DIR/add-tool.sh"
    echo -e "${GREEN}✓ Helper scripts created${NC}"
}

# Main script logic
case "$1" in
    "all")
        deploy_all
        create_helper_scripts
        ;;
    "list")
        list_tools
        ;;
    "")
        echo "Claude MCP Tools Deployment"
        echo ""
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  all              Deploy all tools"
        echo "  list             List available tools"
        echo "  <tool-name>      Deploy specific tool"
        echo ""
        list_tools
        ;;
    *)
        deploy_tool "$1"
        ;;
esac

echo -e "${GREEN}Deployment complete!${NC}"
echo ""
echo "Global tools location: $DEPLOY_DIR"
echo "Add tools to projects: $DEPLOY_DIR/add-tool.sh"