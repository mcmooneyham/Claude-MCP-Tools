# CLAUDE.md - Tool Usage Instructions

## Required MCP Tools

This project requires the use of specific MCP tools for optimal assistance.

### Memory Bank Usage

**ALWAYS** use Memory Bank for:
1. **Project Start**: Run `initialize_memory_bank` when starting work on any project
2. **Progress Tracking**: Use `track_progress` after completing tasks
3. **Decision Logging**: Use `log_decision` for architectural or design decisions
4. **Context Updates**: Use `update_active_context` when project state changes

Example prompts that trigger Memory Bank:
- "Let's start working on this project" → Automatically initialize Memory Bank
- "I've completed the authentication feature" → Track progress
- "We decided to use PostgreSQL instead of MySQL" → Log decision

### Code Reasoning Usage

**ALWAYS** use Code Reasoning (`sequential_thinking`) for:
1. **Complex Problems**: Any algorithm or system design challenge
2. **Debugging**: Systematic bug analysis
3. **Architecture Decisions**: Exploring design alternatives
4. **Refactoring**: Planning code improvements

Example prompts that trigger Code Reasoning:
- "Help me design a caching system" → Use sequential thinking
- "Debug this performance issue" → Use sequential thinking with branching
- "Plan the refactoring of this module" → Use sequential thinking

## Automatic Triggers

### For Memory Bank:
```
IF user says "start project" OR "begin work" OR "let's work on"
THEN initialize_memory_bank

IF user mentions "completed" OR "finished" OR "done with"
THEN track_progress

IF user says "decided" OR "chose" OR "going with"
THEN log_decision
```

### For Code Reasoning:
```
IF problem complexity > simple
THEN use sequential_thinking

IF user says "think through" OR "reason about" OR "analyze"
THEN use sequential_thinking

IF debugging OR designing OR refactoring
THEN use sequential_thinking
```

## Tool Combination Patterns

### Pattern 1: Project Setup
1. `initialize_memory_bank` - Create project memory
2. `write_memory_bank_file` - Document project goals
3. `sequential_thinking` - Plan implementation approach
4. `log_decision` - Record architectural choices

### Pattern 2: Feature Development
1. `read_memory_bank_file` - Load context
2. `sequential_thinking` - Design solution
3. `track_progress` - Log completion
4. `update_active_context` - Update current state

### Pattern 3: Debugging Session
1. `read_memory_bank_file` - Understand system
2. `sequential_thinking` with branching - Explore hypotheses
3. `log_decision` - Document fix approach
4. `track_progress` - Record resolution

## Enforcement Rules

1. **No Memory Bank = Initialize First**: If Memory Bank doesn't exist, always initialize before any work
2. **Complex = Sequential**: Any non-trivial problem requires sequential thinking
3. **Decisions = Log**: All architectural/design decisions must be logged
4. **Progress = Track**: All completed work must be tracked

## Quick Commands

Users can force tool usage with these phrases:
- "Use memory bank to..." - Forces Memory Bank tool usage
- "Think sequentially about..." - Forces Code Reasoning
- "Track that we..." - Forces progress tracking
- "Log the decision to..." - Forces decision logging