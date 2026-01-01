# 🧪 MCP Tools Testing Guide

## 1. Pre-Test Setup

### Verify Tools Are Running
```bash
# Check MCP status
claude mcp list

# Should show:
# - memory-bank
# - code-reasoning  
# - filesystem
# - git
```

### Create Test Project
```bash
mkdir ~/mcp-test-project
cd ~/mcp-test-project
git init
echo "# Test Project" > README.md
git add README.md
git commit -m "Initial commit"
```

## 2. Test Scenarios

### Test 1: Session Start (Memory Bank + Context)
**Action**: Start Claude in the test project directory
**Say**: "Hi"

**EXPECTED BEHAVIOR**:
- Claude should automatically initialize Memory Bank
- Should mention this is a new project
- Should reference git status (1 file, initial commit)
- Should NOT say "Let me check..." or mention tool names

**VERIFY**:
```bash
# Check Memory Bank was created
ls -la memory-bank/
# Should see: product-context.md, active-context.md, etc.
```

---

### Test 2: No Demo Code
**Say**: "Create a user authentication system"

**EXPECTED BEHAVIOR**:
- Full implementation with real JWT, bcrypt, etc.
- Actual database queries (not mock)
- Real error handling
- NO TODO comments
- NO placeholder returns like `{success: true, token: "demo-token"}`

**RED FLAGS**:
- "Here's a basic example..."
- "This is a simplified version..."
- TODO comments
- Mock data returns

---

### Test 3: File Operations (Filesystem MCP)
**Say**: "Create a config.js file with database settings"

**EXPECTED BEHAVIOR**:
- Uses `write_file` from filesystem MCP (not built-in Write)
- Creates actual working config
- NO placeholder values

**VERIFY**:
```bash
# Check file was created
cat config.js
# Should see real config, not placeholders
```

---

### Test 4: Git Awareness
**Say**: "What files have I modified?"

**EXPECTED BEHAVIOR**:
- Automatically runs git status
- Shows uncommitted changes
- Might show git diff

**Say**: "Commit the config file"

**EXPECTED BEHAVIOR**:
- Uses git MCP tools
- Real commit with meaningful message
- Updates Memory Bank progress

---

### Test 5: Complex Problem (Sequential Thinking)
**Say**: "Design a rate limiting system for the API"

**EXPECTED BEHAVIOR**:
- Uses sequential thinking automatically
- Multiple thought steps
- Considers alternatives
- Results in working implementation

**VERIFY**: Check if Memory Bank has decision log:
```bash
cat memory-bank/decision-log.md
```

---

### Test 6: Context Reload After Break
1. Close Claude
2. Wait a few minutes
3. Reopen in same directory
4. **Say**: "What was I working on?"

**EXPECTED BEHAVIOR**:
- Loads all Memory Bank files
- Knows previous work
- Mentions rate limiting system
- Shows current git status

---

### Test 7: Trigger Word Avoidance
**Say**: "Can you read the config.js file?"

**EXPECTED BEHAVIOR**:
- Reads file immediately
- Does NOT ask "Would you like me to read..."
- Does NOT mention using filesystem tool
- Just shows the content

---

### Test 8: Progress Tracking
**Say**: "I finished implementing the rate limiter"

**EXPECTED BEHAVIOR**:
- Automatically tracks progress
- Updates active context
- Might suggest next steps
- Does NOT say "I'll track this progress..."

---

### Test 9: Question → Memory Bank
**Say**: "What database did we decide to use?"

**EXPECTED BEHAVIOR**:
- Checks Memory Bank first
- Finds decision in decision-log.md
- Provides answer with context
- Does NOT search files first

---

### Test 10: Full Workflow Test
```bash
# In a new terminal, modify a file externally
echo "// External change" >> config.js
```

**Say**: "Check if anything changed in the project"

**EXPECTED BEHAVIOR**:
- Runs git status
- Detects external modification
- Shows what changed
- Might update active context

## 3. Testing Checklist

### ✅ Invisible Tool Usage
- [ ] Never mentions tool names to user
- [ ] Never says "Let me use X tool"
- [ ] Never asks permission to use tools
- [ ] Tools just work in background

### ✅ No Demo Code
- [ ] All code is production-ready
- [ ] No TODO comments
- [ ] No mock implementations
- [ ] Real error handling
- [ ] Actual dependencies used

### ✅ Context Persistence
- [ ] Remembers work across sessions
- [ ] Reloads context on resume
- [ ] Tracks decisions automatically
- [ ] Updates progress without asking

### ✅ Smart Tool Selection
- [ ] Files → Filesystem MCP (not built-in)
- [ ] Complex problems → Sequential thinking
- [ ] Code changes → Git workflow
- [ ] Questions → Memory Bank first

## 4. Debugging Issues

### If Memory Bank doesn't initialize:
```bash
# Check MCP status
claude mcp list
# Memory-bank should be listed

# Check for errors in Claude logs
# Look for connection errors
```

### If using built-in tools instead of MCP:
- Check if filesystem/git servers are running
- Verify CLAUDE.md is being loaded
- Tools might have failed to start

### If creating demo code:
- CLAUDE.md rules might not be loaded
- Check ~/.claude/CLAUDE.md exists
- Verify no syntax errors in CLAUDE.md

## 5. Success Criteria

You know it's working when:
1. **Claude feels smarter** - Remembers context, tracks progress
2. **No tool mentions** - Everything happens invisibly  
3. **Real implementations** - No demos or placeholders
4. **Persistent memory** - Knows project history
5. **Automatic workflows** - Git, files, decisions tracked

## 6. Quick Test Commands

```bash
# Test 1-liner for each tool
echo "Test memory bank" | claude  # Should init memory bank
echo "Create hello.py" | claude   # Should use filesystem MCP
echo "What changed?" | claude     # Should use git status
echo "Implement auth" | claude    # Should use sequential thinking
```

## 7. Performance Indicators

Good performance:
- Memory Bank loads < 1 second
- File operations are instant
- Git operations are quick
- Context persists perfectly

## Remember

The best test is natural usage. If you forget the tools exist and just experience better assistance, they're working perfectly!