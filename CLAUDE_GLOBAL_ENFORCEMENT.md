# Claude Code Global Tool Enforcement System

## How Claude Code Knows About and Uses Global Tools

### 1. **Global Configuration File**
Location: `~/.claude/CLAUDE.md`
- Read by Claude Code for EVERY project
- Defines mandatory tool usage
- Cannot be overridden by local configs

### 2. **Automatic Detection**
Claude Code checks for:
1. `~/.claude/CLAUDE.md` (global requirements)
2. `./CLAUDE.md` (project-specific additions)
3. `./mcp.json` (available tools)

### 3. **Enforcement Hierarchy**
```
~/.claude/CLAUDE.md (MANDATORY - applies everywhere)
    ↓
./CLAUDE.md (ADDITIVE - project specific)
    ↓
Claude's behavior
```

### 4. **Making Tools Required**

#### Method 1: Global CLAUDE.md (Already Created)
```markdown
## 🚨 MANDATORY GLOBAL TOOL USAGE
**CRITICAL**: The following tools are GLOBALLY AVAILABLE and MUST be used in ALL projects:
- Start EVERY session: `@context generate_briefing`
```

#### Method 2: Project Templates
```bash
# Run in any new project
~/.claude/auto-setup.sh
```

#### Method 3: Shell Aliases (Optional)
Add to `~/.zshrc` or `~/.bashrc`:
```bash
# Remind yourself to set up Claude tools
alias claude-init='~/.claude/auto-setup.sh'

# Quick project setup
new-project() {
    mkdir "$1" && cd "$1"
    git init
    ~/.claude/auto-setup.sh
}
```

### 5. **Ensuring Compliance**

#### A. File Markers
The global CLAUDE.md uses specific markers that Claude recognizes:
- `🚨 MANDATORY`
- `**CRITICAL**`
- `REQUIRED USAGE`

#### B. Behavioral Patterns
Claude is instructed to:
1. Check for context tool first
2. Run briefing before any work
3. Preserve before closing

#### C. Automatic Setup
When you run `claude` in a project:
1. Wrapper checks for `.claude-context` directory
2. If missing, runs auto-setup silently
3. Claude starts with everything configured
4. Global tools are immediately available

### 6. **Testing Enforcement**

To verify Claude uses global tools:

1. **New Project Test**
```bash
mkdir test-project
cd test-project
# Don't run auto-setup
# Start Claude Code here
# Claude should still use @context because of global config
```

2. **Existing Project Test**
```bash
cd existing-project
# Remove @context from mcp.json
# Claude should complain or request to add it
```

### 7. **Making New Tools Mandatory**

When you create a new global tool:

1. **Deploy it**
```bash
./deploy.sh new-tool
```

2. **Update Global CLAUDE.md**
```bash
echo "### 3. New Tool (@new-tool)
**REQUIRED USAGE**:
- Use for X: \`@new-tool command\`" >> ~/.claude/CLAUDE.md
```

3. **Update Auto-Setup**
Edit `~/.claude/auto-setup.sh` to include new tool

### 8. **Troubleshooting**

If Claude doesn't use tools automatically:

1. **Check file exists**
```bash
ls -la ~/.claude/CLAUDE.md
```

2. **Verify Claude can read it**
Claude reads files in this order:
- `~/.claude/CLAUDE.md` (global)
- `./CLAUDE.md` (local)

3. **Test manually**
Ask Claude: "What are your global requirements?"
Claude should cite the global CLAUDE.md

### 9. **Best Practices**

1. **Keep tools project-agnostic**
   - Use `process.cwd()` not hardcoded paths
   - Auto-detect project types

2. **Make tools discoverable**
   - Clear command names
   - Good error messages
   - Help commands

3. **Update regularly**
   ```bash
   cd ~/Documents/Claude-MCP-Tools
   # Update tool
   ./deploy.sh tool-name
   ```

### 10. **Summary**

The enforcement system works through:
1. **Global ~/.claude/CLAUDE.md** - Mandatory requirements
2. **Tool availability** - Global tools in mcp.json
3. **Claude's training** - Recognizes MANDATORY/CRITICAL markers
4. **Project setup** - Auto-setup script
5. **Consistent patterns** - Same commands everywhere

This creates a system where Claude MUST use your global tools in every project!