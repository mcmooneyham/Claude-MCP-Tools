# Code-Fixer: Universal Code Analysis & Fixing Tool

A powerful MCP tool that automatically analyzes and fixes code issues across any programming language or framework.

## Features

- 🌍 **Multi-Language Support**: JavaScript, TypeScript, Python, Go, Rust, Java, Swift, C++, Ruby, PHP, and more
- 🔍 **Deep Analysis**: Surface, deep, and comprehensive analysis modes
- 🔧 **Automated Fixes**: Safely apply fixes with validation and rollback
- 🏗️ **Build System Detection**: NPM, Python, Go, Cargo, Maven, Gradle, Make, Xcode
- 📊 **Detailed Reports**: JSON and Markdown reports with actionable insights
- ⚡ **Parallel Processing**: Fast analysis using all available CPU cores
- 🎯 **Customizable**: Project-specific patterns and configurations

## Installation

### As a Global MCP Tool

```bash
# Clone Claude-MCP-Tools repository
git clone https://github.com/yourusername/Claude-MCP-Tools.git
cd Claude-MCP-Tools

# Deploy code-fixer globally
./deploy.sh code-fixer
```

### Add to Your Project

Add to your project's `mcp.json`:

```json
{
  "mcpServers": {
    "fixer": {
      "command": "node",
      "args": ["~/.claude/global-tools/code-fixer/index.js"]
    }
  }
}
```

## Usage

### Basic Commands

```bash
# Analyze and fix all issues automatically
@fixer analyze_and_fix --target "." --autoFix true

# Analyze specific directory
@fixer analyze_feature --feature "src" --depth deep

# Analyze with comprehensive depth
@fixer analyze_feature --feature "." --depth comprehensive --includeTests true

# Configure for your project
@fixer configure --language javascript --buildCommand "npm run build"

# List available patterns
@fixer list_patterns --language javascript

# Disable a specific pattern
@fixer disable_pattern --pattern "longLines"

# Check fix status
@fixer fix_status --verbose true
```

### Target Patterns

- `.` - All files in current directory
- `src/**/*.js` - All JavaScript files in src
- `main.py` - Single file
- `*.go` - All Go files in current directory
- `build_errors` - Special target for build error fixing

### Analysis Depth

- `surface` - Quick scan for obvious issues
- `deep` - Standard analysis (default)
- `comprehensive` - Full analysis including architectural patterns

## Configuration

### Project Configuration (.codefixer.json)

```json
{
  "extends": "global",
  "language": "auto",
  "builders": {
    "primary": "npm",
    "commands": {
      "build": "npm run build",
      "test": "npm test",
      "lint": "npm run lint"
    }
  },
  "patterns": {
    "custom": [
      {
        "name": "noConsoleLog",
        "pattern": "console\\.log",
        "message": "Remove console.log statements",
        "severity": "medium"
      }
    ],
    "disabled": ["longLines", "trailingWhitespace"]
  }
}
```

### Global Configuration (~/.codefixer/config.json)

```json
{
  "version": "2.0",
  "defaults": {
    "depth": "deep",
    "autoBackup": true,
    "maxRevisions": 3,
    "ignorePaths": [
      "**/node_modules/**",
      "**/.git/**",
      "**/dist/**"
    ]
  }
}
```

## Pattern Categories

### Universal Patterns
- `todoComments` - TODO/FIXME comments
- `hardcodedSecrets` - Potential API keys or passwords
- `hardcodedUrls` - Localhost or private IPs
- `debugOutput` - Console.log, print statements
- `trailingWhitespace` - Spaces at line end

### JavaScript/TypeScript
- `varUsage` - Replace var with let/const
- `asyncWithoutAwait` - Async functions without await
- `unusedImports` - Potentially unused imports
- `mockData` - Mock/fake data in code

### Python
- `printStatements` - Print instead of logging
- `bareExcept` - Except without exception type
- `mutableDefault` - Mutable default arguments
- `globalUsage` - Global variable usage

### Security Patterns
- `hardcodedSecrets` - API keys, passwords
- `unsafeCode` - Unsafe blocks (Rust)
- `errorSuppression` - Error suppression (@)

## Build System Support

| Language | Build Systems | Test Frameworks |
|----------|--------------|-----------------|
| JavaScript | npm, yarn | jest, mocha |
| Python | pip, poetry | pytest, unittest |
| Go | go build | go test |
| Rust | cargo | cargo test |
| Java | maven, gradle | junit |
| Swift | xcode, spm | XCTest |

## Reports

Reports are saved in `.code-fixer-reports/`:

```
.code-fixer-reports/
├── src_analysis_1234567890.json    # Detailed JSON report
└── src_analysis_1234567890.md      # Human-readable summary
```

## Examples

### Fix JavaScript Project

```bash
@fixer analyze_and_fix --target "src/**/*.js" --autoFix true

# Output:
# 📊 Summary
# - Target: src/**/*.js
# - Languages: javascript
# - Issues found: 24
# - Solutions applied: 24
# - Build status: ✅ Success
# - Duration: 3.45s
```

### Analyze Python Project

```bash
@fixer analyze_feature --feature "." --depth comprehensive

# Output:
# 📊 Summary
# - Target: .
# - Languages detected: python
# - Total issues: 15
#
# By Severity:
# 🟠 high: 3
# 🟡 medium: 8
# 🔵 low: 4
```

### Fix Build Errors

```bash
@fixer analyze_and_fix --target "build_errors" --autoFix true

# Automatically detects and fixes compilation errors
```

## Best Practices

1. **Start with Analysis**: Always analyze before auto-fixing
2. **Use Appropriate Depth**: 
   - `surface` for quick checks
   - `deep` for normal development
   - `comprehensive` for major changes
3. **Configure Your Project**: Create `.codefixer.json` for project-specific settings
4. **Review Reports**: Check the generated reports for insights
5. **Backup Important Code**: Use version control before major fixes

## Supported Languages

- JavaScript/TypeScript
- Python
- Go
- Rust
- Java/Kotlin
- Swift/Objective-C
- C/C++
- C#
- Ruby
- PHP
- Shell Scripts
- YAML/JSON
- Markdown

## Troubleshooting

### Tool Not Found
```bash
# Ensure Claude CLI is restarted after deployment
exit
claude
```

### No Build System Detected
- Create a `.codefixer.json` with custom build commands
- Or use the generic analyzer (skips build verification)

### Pattern Too Aggressive
- Disable specific patterns: `@fixer disable_pattern --pattern "patternName"`
- Or configure in `.codefixer.json`

## Contributing

Contributions welcome! To add new patterns or languages:

1. Add patterns to `lib/patterns/PatternRegistry.js`
2. Add language detection to `lib/LanguageDetector.js`
3. Add build system to `lib/builders/BuilderManager.js`
4. Submit a pull request

## License

MIT License - see LICENSE file for details