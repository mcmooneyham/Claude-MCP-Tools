### 2. Code Fixer (@code-fixer)
**REQUIRED USAGE**:
- **Before manual fixes**: `@code-fixer analyze_feature --feature "<target>"`
- **For systematic changes**: `@code-fixer analyze_and_fix --target "<target>" --autoFix true`
- **After complex changes**: `@code-fixer validate_changes --target "<target>"`
- **For build errors**: `@code-fixer analyze_and_fix --target "build_errors"`

**CRITICAL**: Use code-fixer for ANY systematic code changes or fixes affecting multiple files.