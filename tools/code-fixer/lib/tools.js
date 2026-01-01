import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

export function registerTools(server, engine) {
  // Register tool list handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
      tools: [
        {
          name: 'analyze_and_fix',
          description: 'Analyze code and automatically fix issues in any language/framework',
          inputSchema: {
            type: 'object',
            properties: {
              target: {
                type: 'string',
                description: "Files or patterns to analyze (e.g., 'src/**/*.js', '.', 'main.py')"
              },
              autoFix: {
                type: 'boolean',
                description: 'Automatically apply fixes without confirmation',
                default: false
              },
              maxRevisions: {
                type: 'integer',
                description: 'Maximum revision cycles before manual intervention',
                default: 3
              },
              depth: {
                type: 'string',
                enum: ['surface', 'deep', 'comprehensive'],
                description: 'Analysis depth',
                default: 'deep'
              }
            },
            required: ['target']
          }
        },
        {
          name: 'analyze_problem',
          description: 'AI-powered analysis of logical problems with iterative solution validation',
          inputSchema: {
            type: 'object',
            properties: {
              target: {
                type: 'string',
                description: "Files or patterns to analyze (e.g., 'src/**/*.js', '.', 'main.py')"
              },
              problem: {
                type: 'string',
                description: 'Natural language description of the problem'
              },
              expected: {
                type: 'string',
                description: 'Description of expected behavior'
              },
              context: {
                type: 'string',
                description: 'Additional context or background information'
              },
              autoFix: {
                type: 'boolean',
                description: 'Automatically apply the validated solution',
                default: false
              },
              maxRevisions: {
                type: 'integer',
                description: 'Maximum revision cycles before manual intervention',
                default: 5
              }
            },
            required: ['target', 'problem']
          }
        },
        {
          name: 'analyze_feature',
          description: 'Analyze code for issues without fixing',
          inputSchema: {
            type: 'object',
            properties: {
              feature: {
                type: 'string',
                description: 'Feature, file, or directory to analyze'
              },
              depth: {
                type: 'string',
                enum: ['surface', 'deep', 'comprehensive'],
                description: 'Analysis depth',
                default: 'deep'
              },
              includeTests: {
                type: 'boolean',
                description: 'Also analyze related tests',
                default: true
              }
            },
            required: ['feature']
          }
        },
        {
          name: 'configure',
          description: 'Configure code-fixer for the current project',
          inputSchema: {
            type: 'object',
            properties: {
              language: {
                type: 'string',
                description: 'Primary language (auto-detect if not specified)'
              },
              buildCommand: {
                type: 'string',
                description: 'Custom build command'
              },
              testCommand: {
                type: 'string',
                description: 'Custom test command'
              },
              patterns: {
                type: 'array',
                description: 'Custom patterns to add',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    pattern: { type: 'string' },
                    message: { type: 'string' },
                    severity: { 
                      type: 'string',
                      enum: ['low', 'medium', 'high', 'critical']
                    }
                  }
                }
              }
            }
          }
        },
        {
          name: 'list_patterns',
          description: 'List available patterns for the detected languages',
          inputSchema: {
            type: 'object',
            properties: {
              language: {
                type: 'string',
                description: 'Filter by specific language'
              },
              category: {
                type: 'string',
                description: 'Filter by category (security, quality, style, etc.)'
              }
            }
          }
        },
        {
          name: 'disable_pattern',
          description: 'Disable a specific pattern for this project',
          inputSchema: {
            type: 'object',
            properties: {
              pattern: {
                type: 'string',
                description: 'Pattern name to disable'
              }
            },
            required: ['pattern']
          }
        },
        {
          name: 'fix_status',
          description: 'Get current status of fix operations',
          inputSchema: {
            type: 'object',
            properties: {
              verbose: {
                type: 'boolean',
                description: 'Include detailed progress',
                default: false
              }
            }
          }
        }
      ]
    };
  });

  // Register tool call handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      // Initialize engine if needed
      if (!engine.languages) {
        await engine.initialize();
      }

      switch (name) {
        case 'analyze_and_fix':
          const fixResult = await engine.executeFixWorkflow(args.target, {
            autoFix: args.autoFix,
            maxRevisions: args.maxRevisions,
            depth: args.depth
          });
          
          return {
            content: [{
              type: 'text',
              text: formatFixResult(fixResult)
            }]
          };

        case 'analyze_problem':
          const problemResult = await engine.analyzeProblem(args.target, {
            problem: args.problem,
            expected: args.expected,
            context: args.context,
            autoFix: args.autoFix,
            maxRevisions: args.maxRevisions
          });
          
          return {
            content: [{
              type: 'text',
              text: formatProblemResult(problemResult)
            }]
          };

        case 'analyze_feature':
          const issues = await engine.analyzeTarget(args.feature, {
            depth: args.depth,
            includeTests: args.includeTests
          });
          
          return {
            content: [{
              type: 'text',
              text: formatAnalysisResult(args.feature, issues, engine.languages)
            }]
          };

        case 'configure':
          const config = await engine.config.createProjectConfig({
            language: args.language,
            buildCommand: args.buildCommand,
            testCommand: args.testCommand
          });
          
          if (args.patterns) {
            for (const pattern of args.patterns) {
              await engine.config.addCustomPattern(pattern);
            }
          }
          
          return {
            content: [{
              type: 'text',
              text: `✅ Project configured successfully!\n\nConfiguration saved to: .codefixer.json\n\n${JSON.stringify(config, null, 2)}`
            }]
          };

        case 'list_patterns':
          const patterns = engine.patterns.getPatternsForLanguage(args.language || 'universal');
          const formatted = formatPatterns(patterns, args.category);
          
          return {
            content: [{
              type: 'text',
              text: formatted
            }]
          };

        case 'disable_pattern':
          await engine.config.disablePattern(args.pattern);
          engine.patterns.disablePattern(args.pattern);
          
          return {
            content: [{
              type: 'text',
              text: `✅ Pattern '${args.pattern}' disabled for this project`
            }]
          };

        case 'fix_status':
          const status = engine.getStatus();
          
          return {
            content: [{
              type: 'text',
              text: formatStatus(status, args.verbose)
            }]
          };

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      return {
        content: [{
          type: 'text',
          text: `❌ Error: ${error.message}\n\nStack trace:\n${error.stack}`
        }]
      };
    }
  });
}

// Formatting helpers
function formatFixResult(result) {
  let output = '# Code Fix Results\n\n';
  
  output += `📊 **Summary**\n`;
  output += `- Target: ${result.target}\n`;
  output += `- Languages: ${result.languages.join(', ')}\n`;
  output += `- Issues found: ${result.issuesFound}\n`;
  
  if (result.applied !== false) {
    output += `- Solutions applied: ${result.solutionsApplied}\n`;
    output += `- Revisions made: ${result.revisionsMade}\n`;
    output += `- Build status: ${result.buildSuccess === true ? '✅ Success' : result.buildSuccess === 'not tested' ? '⏭️ Not tested' : '❌ Failed'}\n`;
  }
  
  output += `- Duration: ${(result.duration / 1000).toFixed(2)}s\n`;
  
  if (result.reportPath) {
    output += `\n📄 Detailed report saved to: ${result.reportPath}\n`;
  }
  
  if (result.issuesFound === 0) {
    output += '\n✨ No issues found! Your code is clean.\n';
  } else if (result.applied === false) {
    output += '\n💡 Run with --autoFix true to apply fixes automatically.\n';
  }
  
  return output;
}

function formatAnalysisResult(target, issues, languages) {
  let output = `# Code Analysis Results\n\n`;
  
  output += `📊 **Summary**\n`;
  output += `- Target: ${target}\n`;
  output += `- Languages detected: ${languages.join(', ')}\n`;
  output += `- Total issues: ${issues.length}\n\n`;
  
  if (issues.length === 0) {
    output += '✨ No issues found!\n';
    return output;
  }
  
  // Group by severity
  const bySeverity = {};
  for (const issue of issues) {
    if (!bySeverity[issue.severity]) {
      bySeverity[issue.severity] = [];
    }
    bySeverity[issue.severity].push(issue);
  }
  
  // Show counts by severity
  output += '**By Severity:**\n';
  const severityOrder = ['critical', 'high', 'medium', 'low'];
  for (const severity of severityOrder) {
    if (bySeverity[severity]) {
      const emoji = {
        critical: '🔴',
        high: '🟠',
        medium: '🟡',
        low: '🔵'
      }[severity];
      output += `${emoji} ${severity}: ${bySeverity[severity].length}\n`;
    }
  }
  
  // Show first few issues of each severity
  output += '\n**Sample Issues:**\n';
  for (const severity of severityOrder) {
    if (bySeverity[severity]) {
      output += `\n### ${severity.toUpperCase()}\n`;
      const samples = bySeverity[severity].slice(0, 3);
      for (const issue of samples) {
        output += `- ${issue.file}:${issue.line || '?'} - ${issue.message}\n`;
        if (issue.snippet) {
          output += `  \`${issue.snippet.trim().substring(0, 60)}...\`\n`;
        }
      }
      if (bySeverity[severity].length > 3) {
        output += `  ... and ${bySeverity[severity].length - 3} more\n`;
      }
    }
  }
  
  return output;
}

function formatPatterns(patterns, categoryFilter) {
  let output = '# Available Patterns\n\n';
  
  const patternList = Object.entries(patterns);
  if (patternList.length === 0) {
    output += 'No patterns available.\n';
    return output;
  }
  
  // Group by category if no filter
  if (!categoryFilter) {
    const byCategory = {};
    for (const [name, config] of patternList) {
      const category = config.category || 'other';
      if (!byCategory[category]) {
        byCategory[category] = [];
      }
      byCategory[category].push({ name, ...config });
    }
    
    for (const [category, patterns] of Object.entries(byCategory)) {
      output += `\n## ${category.charAt(0).toUpperCase() + category.slice(1)}\n\n`;
      for (const pattern of patterns) {
        output += `- **${pattern.name}** (${pattern.severity}): ${pattern.message}\n`;
      }
    }
  } else {
    // Show filtered patterns
    output += `## Category: ${categoryFilter}\n\n`;
    for (const [name, config] of patternList) {
      if (config.category === categoryFilter) {
        output += `- **${name}** (${config.severity}): ${config.message}\n`;
      }
    }
  }
  
  return output;
}

function formatStatus(status, verbose) {
  if (status.status === 'idle') {
    return '💤 No operations in progress.';
  }
  
  let output = `# Fix Operation Status\n\n`;
  output += `📊 **Current Operation**\n`;
  output += `- Status: ${status.status}\n`;
  output += `- Progress: ${status.progress}%\n`;
  output += `- Target: ${status.target || 'N/A'}\n`;
  
  if (status.lastUpdate) {
    output += `- Last update: ${status.lastUpdate}\n`;
  }
  
  if (verbose && status.steps) {
    output += `\n**Steps:**\n`;
    for (const step of status.steps) {
      output += `- ${step}\n`;
    }
  }
  
  return output;
}

function formatProblemResult(result) {
  let output = '# AI Problem Analysis Results\n\n';
  
  output += `📊 **Summary**\n`;
  output += `- Target: ${result.target}\n`;
  output += `- Problem: ${result.problem}\n`;
  if (result.expected) {
    output += `- Expected: ${result.expected}\n`;
  }
  output += `- Analysis iterations: ${result.iterations}\n`;
  output += `- Total cost: $${result.totalCost.toFixed(4)}\n`;
  output += `- Duration: ${(result.duration / 1000).toFixed(2)}s\n\n`;
  
  if (result.rootCause) {
    output += `🔍 **Root Cause Analysis**\n`;
    output += `${result.rootCause}\n\n`;
  }
  
  if (result.solution) {
    output += `💡 **Proposed Solution**\n`;
    output += `${result.solution.description}\n\n`;
    
    if (result.solution.changes && result.solution.changes.length > 0) {
      output += `📝 **Code Changes**\n`;
      for (const change of result.solution.changes) {
        output += `- **${change.file}**: ${change.description}\n`;
      }
      output += '\n';
    }
    
    if (result.applied) {
      output += `✅ **Solution Applied Successfully**\n`;
      output += `Changes have been applied to the codebase.\n\n`;
    } else if (result.autoFix === false) {
      output += `💡 **Ready to Apply**\n`;
      output += `Run with --autoFix true to apply the validated solution.\n\n`;
    }
  }
  
  if (result.validationHistory && result.validationHistory.length > 0) {
    output += `🔄 **Validation History**\n`;
    for (let i = 0; i < result.validationHistory.length; i++) {
      const validation = result.validationHistory[i];
      output += `${i + 1}. ${validation.result === 'pass' ? '✅' : '❌'} ${validation.summary}\n`;
    }
  }
  
  return output;
}