# Global Requirements Template

Copy this template to create `GLOBAL_REQUIREMENTS.md` for any new tool:

```markdown
### X. Tool Name (@tool-name)
**REQUIRED USAGE**:
- **When to use**: `@tool-name command --param "value"`
- **For X scenarios**: `@tool-name specific-command`
- **After Y changes**: `@tool-name validation-command`

**CRITICAL**: Brief description of when this tool is mandatory.
```

## Guidelines

1. **Tool Number**: Increment the number (X) based on existing tools
2. **Tool Name**: Use the exact MCP tool name with @ prefix
3. **Required Usage**: List the most common/important commands
4. **Critical Section**: Explain when the tool is mandatory vs optional
5. **Keep It Concise**: Focus on the most essential usage patterns

## Examples

See:
- `context-manager/GLOBAL_REQUIREMENTS.md`
- `code-fixer/GLOBAL_REQUIREMENTS.md`

## Deployment

When you create a new tool with `GLOBAL_REQUIREMENTS.md`:
1. The deploy script automatically includes it in global CLAUDE.md
2. Claude Code will see the requirements in every project
3. The tool becomes part of the mandatory workflow