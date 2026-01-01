# Smart Tool Tracking System

## Overview

The improved Claude setup system now tracks individual tools instead of just marking "setup done". This enables automatic updates when new global tools are deployed.

## How It Works

### Tool Tracking Directory: `.claude-tools/`

Instead of a single `.setup-done` marker, each project now has:
```
.claude-tools/
├── .context-manager     # Marker for context-manager tool
├── .code-fixer         # Marker for code-fixer tool
└── .new-tool           # Marker for any new tool you add
```

### Automatic Synchronization

When you run `claude` in a project:

1. **Checks global tools**: What's in `~/.claude/global-tools/`
2. **Checks project markers**: What's in `.claude-tools/`
3. **Compares and syncs**:
   - Missing markers? Add the tool to mcp.json and create marker
   - Extra markers? Clean up (tool was removed globally)
   - Everything matches? Continue normally

### Example Flow

```bash
# Initial state: You have context-manager deployed globally
$ cd my-project
$ claude
🔧 Adding global tool: context-manager
✅ Marked context-manager as installed

# Later: You deploy a new tool globally
$ claude-deploy-tool code-fixer

# Next time you use claude in the project
$ cd my-project
$ claude
🔧 Adding global tool: code-fixer
✅ Marked code-fixer as installed

# Your project automatically has the new tool!
```

## Benefits

1. **Always Up-to-Date**: Projects automatically get new global tools
2. **Per-Tool Tracking**: Know exactly which tools are in each project
3. **Clean Uninstalls**: Removed tools get cleaned up automatically
4. **Git-Friendly**: .claude-tools/ is gitignored
5. **Transparent**: Use `claude-status` to see tool states

## Commands

### Check Status
```bash
claude-status

# Shows:
# - Which global tools are available
# - Which are installed in current project
# - Which are pending installation
```

### Force Resync
```bash
# Remove markers to force reinstall
rm -rf .claude-tools
claude  # Will resync all tools
```

### Manual Tool Add
```bash
# Still works if needed
claude-add-tool context-manager
```

## Technical Details

### Marker Files
- Empty files named `.toolname` in `.claude-tools/`
- Presence indicates tool is configured in mcp.json
- Lightweight and fast to check

### JSON Updates
- Uses Node.js for proper JSON manipulation
- Preserves formatting and other settings
- Falls back to manual instructions if needed

### Project Detection
Still only runs in actual projects:
- Has .git, package.json, Cargo.toml, etc.
- Skips random directories

## Future Enhancements

1. **Tool Versions**: Track version in marker files
2. **Tool Dependencies**: Some tools might require others
3. **Project Types**: Different tools for different project types
4. **Tool Configs**: Store tool-specific settings

This system ensures your Claude setup evolves with your tools!