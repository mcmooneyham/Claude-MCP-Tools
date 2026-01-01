### 1. Context Manager (@context)
**REQUIRED USAGE**:
- **Start EVERY session**: `@context generate_briefing`
- **Before ANY work**: `@context get_context --area "<feature>"`
- **End EVERY session**: `@context preserve_session`
- **Search for info**: `@context find_context` (NEVER use grep first)

**CRITICAL**: Context manager is MANDATORY for session management and knowledge preservation.