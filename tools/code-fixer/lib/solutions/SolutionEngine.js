import { readFile, writeFile } from 'fs/promises';
import { dirname, basename, join } from 'path';

export class SolutionEngine {
  constructor() {
    this.templates = this.loadSolutionTemplates();
  }

  loadSolutionTemplates() {
    return {
      // Debug code removal
      debugCode: {
        javascript: (match) => `// ${match.trim()} // REMOVED: Debug statement`,
        python: (match) => `# ${match.trim()} # REMOVED: Debug statement`,
        go: (match) => `// ${match.trim()} // REMOVED: Debug statement`,
        default: (match) => ''
      },
      
      // Mock data replacement
      mockData: {
        javascript: (match, context) => {
          // Try to infer what real data should be used
          if (match.includes('mockUsers') || match.includes('fakeUsers')) {
            return 'await userService.getUsers()';
          }
          if (match.includes('mockData') || match.includes('fakeData')) {
            return 'await dataService.getData()';
          }
          return '// TODO: Replace with real data source';
        },
        python: (match, context) => {
          if (match.includes('mock_users') || match.includes('fake_users')) {
            return 'users = user_service.get_users()';
          }
          if (match.includes('mock_data') || match.includes('fake_data')) {
            return 'data = data_service.get_data()';
          }
          return '# TODO: Replace with real data source';
        },
        default: (match) => '// TODO: Replace mock data with real data'
      },
      
      // Error handling
      missingErrorHandling: {
        javascript: (code) => {
          return code.replace(/try\s*{([^}]+)}/g, (match, body) => {
            return `try {${body}} catch (error) {\n  console.error('Error:', error);\n  throw error;\n}`;
          });
        },
        python: (code) => {
          return code.replace(/try:\s*\n([^]+?)(?=\n(?![ \t]))/g, (match, body) => {
            return `try:\n${body}\nexcept Exception as e:\n    print(f"Error: {e}")\n    raise`;
          });
        }
      },
      
      // Modern syntax updates
      varUsage: {
        javascript: (match) => match.replace(/\bvar\s+/g, 'const ')
      },
      
      // Type safety
      anyType: {
        typescript: (match) => match.replace(/:\s*any\b/g, ': unknown')
      },
      
      // Debug output statements - now expects full line
      debugOutput: {
        swift: (line) => `// ${line.trim()} // REMOVED: Debug statement`,
        javascript: (line) => `// ${line.trim()} // REMOVED: Debug statement`,
        python: (line) => `# ${line.trim()} # REMOVED: Debug statement`,
        default: (line) => `// ${line.trim()} // REMOVED: Debug statement`
      },
      
      // Print usage statements - now expects full line
      printUsage: {
        swift: (line) => `// ${line.trim()} // REMOVED: Print statement (use logger in production)`,
        javascript: (line) => `// ${line.trim()} // REMOVED: Console output`,
        python: (line) => `# ${line.trim()} # REMOVED: Print statement`,
        default: (line) => `// ${line.trim()} // REMOVED: Print statement`
      },
      
      // Hardcoded secrets - now expects full line
      hardcodedSecrets: {
        swift: (line) => line.replace(/"[^"]*"/, '"***REMOVED***"') + ' // TODO: Move to environment variables',
        javascript: (line) => line.replace(/"[^"]*"/, '"***REMOVED***"') + ' // TODO: Move to environment variables',
        python: (line) => line.replace(/"[^"]*"/, '"***REMOVED***"') + ' # TODO: Move to environment variables',
        default: (line) => line.replace(/"[^"]*"/, '"***REMOVED***"') + ' // TODO: Move to environment variables'
      },
      
      // Trailing whitespace
      trailingWhitespace: {
        default: (match) => '' // Simply remove trailing whitespace
      },
      
      // TODO comments - now expects full line
      todoComments: {
        swift: (line) => {
          // Extract the comment content after TODO/FIXME
          const match = line.match(/^(\s*\/\/\s*)(TODO|FIXME):\s*(.*)$/i);
          if (match) {
            const [, prefix, type, content] = match;
            return `${prefix}RESOLVED: ${content.trim()}`;
          }
          return `// RESOLVED: ${line.replace(/^.*?(?:TODO|FIXME):\s*/i, '').trim()}`;
        },
        default: (line) => {
          const match = line.match(/^(\s*\/\/\s*)(TODO|FIXME):\s*(.*)$/i);
          if (match) {
            const [, prefix, type, content] = match;
            return `${prefix}RESOLVED: ${content.trim()}`;
          }
          return `// RESOLVED: ${line.replace(/^.*?(?:TODO|FIXME):\s*/i, '').trim()}`;
        }
      },
      
      // Force unwrap (Swift specific)
      forceUnwrap: {
        swift: (match) => match.replace(/!/, '?') + ' // CHANGED: Force unwrap to optional chaining'
      }
    };
  }

  async design(issues, languages) {
    const solutions = [];
    const groupedIssues = this.groupIssuesByType(issues);
    
    for (const [issueType, issueList] of Object.entries(groupedIssues)) {
      const solution = await this.createSolution(issueType, issueList, languages);
      if (solution) {
        solutions.push(solution);
      }
    }
    
    return solutions;
  }

  async createSolution(issueType, issues, languages) {
    const template = this.templates[issueType];
    if (!template) {
      return null;
    }
    
    return {
      type: issueType,
      title: this.getSolutionTitle(issueType),
      approach: this.getSolutionApproach(issueType),
      issues: issues,
      implementation: async (issue, options) => {
        return await this.applySolution(issue, template, options);
      }
    };
  }

  async applySolution(issue, template, options = {}) {
    const { file, snippet, language } = issue;
    
    try {
      // Read file content
      const content = await readFile(file, 'utf8');
      
      // Get language-specific template or default
      const solutionFunc = template[language] || template.default;
      if (!solutionFunc) {
        throw new Error(`No solution template for ${language}`);
      }
      
      // Apply the solution
      let newContent;
      if (snippet) {
        // Replace specific snippet
        const replacement = solutionFunc(snippet, issue);
        newContent = content.replace(snippet, replacement);
        
        // Debug: Log the replacement attempt
        console.error(`DEBUG: Replacing "${snippet}" with "${replacement}"`);
        console.error(`DEBUG: Content changed: ${content !== newContent}`);
      } else {
        // Apply to entire content
        newContent = solutionFunc(content, issue);
      }
      
      // Only proceed if content actually changed
      if (content === newContent) {
        console.error(`DEBUG: No changes made for ${file}, snippet: "${snippet}"`);
        return {
          file,
          success: false,
          changes: 0,
          reason: 'No content changes detected'
        };
      }
      
      // Backup if requested
      if (options.backup && options.backupDir) {
        const backupPath = join(
          options.backupDir,
          `${Date.now()}_${basename(file)}`
        );
        await writeFile(backupPath, content);
      }
      
      // Write fixed content
      await writeFile(file, newContent);
      console.error(`DEBUG: Successfully wrote changes to ${file}`);
      
      return {
        file,
        success: true,
        changes: this.diffChanges(content, newContent)
      };
    } catch (error) {
      return {
        file,
        success: false,
        error: error.message
      };
    }
  }

  async validate(solution, languages) {
    const issues = [];
    
    // Check if solution is applicable to the project languages
    const supportedLanguages = Object.keys(this.templates[solution.type] || {});
    const hasSupport = languages.some(lang => 
      supportedLanguages.includes(lang) || supportedLanguages.includes('default')
    );
    
    if (!hasSupport) {
      issues.push({
        type: 'unsupported_language',
        message: `Solution '${solution.type}' not available for languages: ${languages.join(', ')}`
      });
    }
    
    return {
      valid: issues.length === 0,
      issues
    };
  }

  async revise(solutions, validationIssues) {
    // Simple revision - remove unsupported solutions
    const revisedSolutions = solutions.filter(solution => {
      const hasIssue = validationIssues.some(issue => 
        issue.message.includes(solution.type)
      );
      return !hasIssue;
    });
    
    return revisedSolutions;
  }

  async implement(solution, options) {
    const results = {
      files: []
    };
    
    for (const issue of solution.issues) {
      const result = await solution.implementation(issue, options);
      results.files.push(result);
    }
    
    return results;
  }

  groupIssuesByType(issues) {
    return issues.reduce((acc, issue) => {
      if (!acc[issue.type]) {
        acc[issue.type] = [];
      }
      acc[issue.type].push(issue);
      return acc;
    }, {});
  }

  getSolutionTitle(issueType) {
    const titles = {
      debugCode: 'Remove Debug Statements',
      mockData: 'Replace Mock Data with Real Data',
      hardcodedSecrets: 'Remove Hardcoded Secrets',
      hardcodedUrls: 'Externalize Hardcoded URLs',
      varUsage: 'Update to Modern Syntax',
      anyType: 'Improve Type Safety',
      missingErrorHandling: 'Add Error Handling',
      unusedImports: 'Remove Unused Imports',
      longLines: 'Format Long Lines',
      trailingWhitespace: 'Remove Trailing Whitespace'
    };
    
    return titles[issueType] || `Fix ${issueType}`;
  }

  getSolutionApproach(issueType) {
    const approaches = {
      debugCode: 'Comment out or remove debug statements',
      mockData: 'Replace with calls to real data services',
      hardcodedSecrets: 'Move to environment variables or config files',
      hardcodedUrls: 'Move to configuration',
      varUsage: 'Replace var with const/let',
      anyType: 'Replace any with unknown or specific types',
      missingErrorHandling: 'Add try-catch blocks',
      unusedImports: 'Remove imports not used in code',
      longLines: 'Break into multiple lines',
      trailingWhitespace: 'Remove spaces at end of lines'
    };
    
    return approaches[issueType] || 'Apply automated fix';
  }

  diffChanges(original, modified) {
    const originalLines = original.split('\n');
    const modifiedLines = modified.split('\n');
    
    let changes = 0;
    for (let i = 0; i < Math.max(originalLines.length, modifiedLines.length); i++) {
      if (originalLines[i] !== modifiedLines[i]) {
        changes++;
      }
    }
    
    return changes;
  }
}