# Global Requirements for Claude Agents

This document defines mandatory usage patterns for the Claude Agents MCP tool when integrated into Claude Code workflows.

## Purpose

The Claude Agents tool provides a complete hierarchical AI development team that can handle entire projects autonomously, from planning through implementation to testing and deployment.

---

## Required Usage Patterns

### 1. When to Use Claude Agents (@claude-agents)

**REQUIRED for:**
- Complete feature development (planning → implementation → testing)
- Full project builds requiring multiple specializations
- Complex multi-phase projects
- Projects requiring coordination between architecture, dev, QA, and ops
- Large refactoring projects affecting many files
- Setting up new projects from scratch

**USE WHEN:**
- User requests "build a complete..."
- User wants end-to-end feature implementation
- User needs multiple specialist skills (dev + QA + ops + docs)
- User requests "take care of everything" or similar
- Project requires orchestrated work across multiple domains

**EXAMPLE TRIGGERS:**
- "Build a REST API with tests and documentation"
- "Create a full-stack application with auth"
- "Implement a new microservice with deployment"
- "Refactor the entire authentication system"
- "Set up CI/CD pipeline for the project"

---

### 2. When NOT to Use Claude Agents

**DON'T USE for:**
- Single file edits
- Simple bug fixes
- Code explanations or analysis
- Quick prototypes or experiments
- Minor refactoring (< 3 files)
- One-off scripts
- Questions about code

**USE ALTERNATIVES INSTEAD:**
- Simple edits → Use Edit/Write tools directly
- Code review → @code-fixer analyze_feature
- Understanding code → Read + Grep tools
- Context gathering → @context get_context

---

### 3. Standard Invocation Pattern

**BASIC USAGE:**
```typescript
@claude-agents start_project
  --projectDescription "<comprehensive description of what to build>"
  --goals '["goal 1", "goal 2", "goal 3"]'
```

**COMPREHENSIVE USAGE:**
```typescript
@claude-agents start_project
  --projectDescription "
    Build a task management REST API with:
    - User authentication (JWT)
    - CRUD operations for tasks
    - SQLite database
    - Express.js backend
    - Input validation
    - Error handling
    - Comprehensive tests
  "
  --goals '[
    "User registration and login endpoints",
    "Task CRUD endpoints with auth",
    "Database schema and migrations",
    "Unit and integration tests",
    "API documentation",
    "Deployment configuration"
  ]'
```

---

### 4. Monitoring Progress

**CHECK STATUS:**
```typescript
@claude-agents get_status --format text
```

**VIEW ACTIVITY:**
```typescript
@claude-agents get_recent_activity --count 50
```

**DURING LONG OPERATIONS:**
- Status updates automatically stream to console every 5 seconds
- Shows active agents, current tasks, and progress
- Displays recent events and milestones

---

### 5. Integration with Workflow

**BEFORE STARTING:**
1. Ensure project requirements are clear
2. Define concrete goals and deliverables
3. Set ANTHROPIC_API_KEY environment variable
4. Understand this will spawn many agents (API costs)

**DURING EXECUTION:**
1. Monitor status updates in console
2. Let agents work autonomously (don't interrupt)
3. Watch for errors or blockers in status
4. Use get_status if you need to check progress

**AFTER COMPLETION:**
1. Review the final summary
2. Check generated code and tests
3. Run final builds/tests to verify
4. Document any manual adjustments needed

---

### 6. Cost Awareness

**IMPORTANT:** Claude Agents spawns multiple concurrent AI agents, each making API calls.

**COST MANAGEMENT:**
- One agent team session = 10-50+ API calls (depending on project size)
- Larger projects = more agents = higher cost
- Default settings are conservative (caps on concurrent agents)
- Monitor your API usage in Anthropic console

**RECOMMENDATIONS:**
- Start with smaller, well-defined projects
- Use for high-value work that justifies cost
- Consider breaking very large projects into phases
- Adjust agent caps if needed (see README.md)

---

### 7. Best Practices

**PROJECT DESCRIPTIONS:**
- ✅ Be specific and comprehensive
- ✅ Include technical requirements (frameworks, languages, etc.)
- ✅ Specify non-functional requirements (performance, security)
- ✅ List any constraints or preferences
- ❌ Don't be vague ("make it good")
- ❌ Don't omit critical requirements

**GOALS:**
- ✅ Define concrete, measurable deliverables
- ✅ Break into logical phases
- ✅ Include testing and documentation
- ✅ Prioritize if needed (most important first)
- ❌ Don't make goals too broad
- ❌ Don't skip quality requirements (tests, docs)

**LETTING AGENTS WORK:**
- ✅ Let the agent team work autonomously
- ✅ Trust the hierarchy and delegation
- ✅ Monitor progress via status updates
- ❌ Don't micromanage individual agents
- ❌ Don't interrupt mid-execution unless emergency

---

### 8. Emergency Procedures

**IF SOMETHING GOES WRONG:**

```typescript
@claude-agents emergency_shutdown
```

This will:
- Stop all active agents immediately
- Release all file locks
- Clear all queues
- Reset the system

**WHEN TO USE EMERGENCY SHUTDOWN:**
- Agents appear stuck or deadlocked
- Unexpected errors occurring repeatedly
- Need to stop due to cost concerns
- System behaving erratically

**AFTER SHUTDOWN:**
- Review what went wrong (check activity log)
- Adjust project description if needed
- Consider breaking into smaller projects
- Restart with refined requirements

---

### 9. Troubleshooting

**"Agents not spawning"**
→ Check ANTHROPIC_API_KEY is set correctly
→ Verify network connectivity
→ Check API rate limits

**"High API costs"**
→ Use for high-value projects only
→ Break large projects into smaller phases
→ Consider reducing concurrent agent caps

**"Agents waiting in queue"**
→ This is normal when caps are reached
→ Agents will process in order
→ Consider increasing caps if too slow (see README)

**"File lock timeouts"**
→ Increase lock timeout in configuration
→ Check for complex edits taking too long
→ May indicate task should be broken down

---

## Integration Example

**TYPICAL WORKFLOW WITH CLAUDE CODE:**

```typescript
// 1. User provides high-level request
User: "I need a complete REST API for a blog with authentication"

// 2. Claude Code gathers requirements
Claude: "I'll help build a complete blog REST API. Let me clarify a few things first..."
[Ask about: database choice, auth method, features needed]

// 3. Claude Code delegates to agent team
Claude: "I'm going to use the Claude Agents team to build this for you. This will include:"
- Product Owner: Refine requirements
- Architect: Design API structure
- Developers: Implement endpoints
- QA: Test functionality
- DevOps: Set up deployment
- Tech Writer: Create API docs

@claude-agents start_project
  --projectDescription "..."
  --goals '[...]'

// 4. Monitor and report progress
Claude: [Streams status updates as agents work]
"Project Manager has started..."
"Architect is designing the API structure..."
"Senior Dev is implementing user endpoints..."
etc.

// 5. Review results
Claude: "The agent team has completed the project. Here's the summary:"
[Shows final summary with accomplishments, files created, tests passed]

// 6. Follow-up if needed
Claude: "Would you like me to review the generated code or make any adjustments?"
```

---

## Summary

### USE @claude-agents FOR:
✅ Complete projects (planning → implementation → testing → docs)
✅ Multi-specialist work (dev + QA + ops + security + docs)
✅ Large-scale refactoring or new features
✅ End-to-end feature development
✅ Project setup and scaffolding

### DON'T USE @claude-agents FOR:
❌ Single file edits
❌ Simple bug fixes
❌ Code analysis/explanation
❌ Quick experiments
❌ One-off scripts

### REMEMBER:
- Comprehensive project descriptions get better results
- Define concrete goals and deliverables
- Let agents work autonomously
- Monitor via status updates
- Be aware of API costs
- Use emergency_shutdown if needed

---

**The Claude Agents tool is your complete development team in a box. Use it when you need comprehensive, coordinated work across multiple specializations.**
