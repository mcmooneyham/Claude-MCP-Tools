import { spawn } from 'child_process';
import { promisify } from 'util';

export class ClaudeCodeEngine {
  constructor() {
    this.costPerInputToken = 0.000015;  // Claude 3.5 Sonnet pricing
    this.costPerOutputToken = 0.000075;
    this.totalCost = 0;
    this.conversationHistory = [];
  }

  async analyzeCode(target, problemDescription, expectedBehavior, context) {
    const analysisPrompt = this.buildAnalysisPrompt(target, problemDescription, expectedBehavior, context);
    
    const response = await this.callClaudeCode(analysisPrompt);
    
    // Handle case where response doesn't have expected structure
    if (!response.analysis) {
      // Try to parse from the response.result field if it contains JSON
      if (response.result && typeof response.result === 'string') {
        try {
          // Extract JSON from markdown code blocks
          const jsonMatch = response.result.match(/```json\s*([\s\S]*?)\s*```/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[1]);
            if (parsed.analysis) {
              return {
                rootCause: parsed.analysis.rootCause,
                affectedFiles: parsed.analysis.affectedFiles,
                reasoning: parsed.analysis.reasoning,
                cost: response.cost || 0
              };
            }
          }
          
          // Try parsing the entire result as JSON
          const parsed = JSON.parse(response.result);
          if (parsed.analysis) {
            return {
              rootCause: parsed.analysis.rootCause,
              affectedFiles: parsed.analysis.affectedFiles,
              reasoning: parsed.analysis.reasoning,
              cost: response.cost || 0
            };
          }
        } catch (e) {
          // Fall through to error handling
        }
      }
      
      // Try to parse from the response text if it's a direct JSON response
      if (typeof response === 'string') {
        try {
          const parsed = JSON.parse(response);
          if (parsed.analysis) {
            return {
              rootCause: parsed.analysis.rootCause,
              affectedFiles: parsed.analysis.affectedFiles,
              reasoning: parsed.analysis.reasoning,
              cost: 0
            };
          }
        } catch (e) {
          // Fall through to error handling
        }
      }
      
      // If we still don't have analysis, return error
      throw new Error(`Claude Code response missing 'analysis' property. Response: ${JSON.stringify(response, null, 2)}`);
    }
    
    return {
      rootCause: response.analysis.rootCause,
      affectedFiles: response.analysis.affectedFiles,
      reasoning: response.analysis.reasoning,
      cost: response.cost || 0
    };
  }

  async generateSolution(analysisResult, target) {
    const solutionPrompt = this.buildSolutionPrompt(analysisResult, target);
    
    const response = await this.callClaudeCode(solutionPrompt);
    
    return {
      description: response.solution.description,
      changes: response.solution.changes,
      reasoning: response.solution.reasoning,
      cost: response.cost
    };
  }

  async validateSolution(solution, target) {
    const validationPrompt = this.buildValidationPrompt(solution, target);
    
    const response = await this.callClaudeCode(validationPrompt);
    
    return {
      result: response.validation.result, // 'pass' or 'fail'
      confidence: response.validation.confidence || 0.0,
      issues: response.validation.issues || [],
      suggestions: response.validation.suggestions || [],
      summary: response.validation.summary,
      cost: response.cost
    };
  }

  async applySolution(solution, target) {
    const applicationPrompt = this.buildApplicationPrompt(solution, target);
    
    const response = await this.callClaudeCode(applicationPrompt);
    
    return {
      success: response.application.success,
      filesModified: response.application.filesModified || [],
      summary: response.application.summary,
      cost: response.cost
    };
  }

  buildAnalysisPrompt(target, problem, expected, context) {
    return `You are an expert code analyst. Analyze the following code for logical errors.

TARGET: ${target}
PROBLEM: ${problem}
EXPECTED BEHAVIOR: ${expected || 'Not specified'}
CONTEXT: ${context || 'None provided'}

Please analyze the code in the target files and identify:
1. The root cause of the described problem
2. Which specific files and functions are involved
3. Your reasoning for this analysis

Provide your response in JSON format:
{
  "analysis": {
    "rootCause": "Clear description of the root cause",
    "affectedFiles": ["file1.js", "file2.js"],
    "reasoning": "Detailed explanation of your analysis"
  }
}`;
  }

  buildSolutionPrompt(analysisResult, target) {
    return `Based on the following analysis, generate a complete solution with specific code changes.

ANALYSIS:
Root Cause: ${analysisResult.rootCause}
Affected Files: ${analysisResult.affectedFiles.join(', ')}
Reasoning: ${analysisResult.reasoning}

TARGET: ${target}

Generate a solution that includes:
1. A clear description of what needs to be changed
2. Specific code changes for each file
3. Your reasoning for this solution

Provide your response in JSON format:
{
  "solution": {
    "description": "Clear description of the solution",
    "changes": [
      {
        "file": "path/to/file.js",
        "description": "What changes to make in this file",
        "action": "modify|create|delete",
        "content": "Complete new content for the file (if creating/modifying)"
      }
    ],
    "reasoning": "Why this solution will fix the problem"
  }
}`;
  }

  buildValidationPrompt(solution, target) {
    return `Validate the following solution for potential issues or problems.

SOLUTION:
Description: ${solution.description}
Reasoning: ${solution.reasoning}

CHANGES:
${solution.changes.map(change => 
  `- ${change.file}: ${change.description}`
).join('\n')}

TARGET: ${target}

Carefully review this solution and check for:
1. Logic errors in the proposed changes
2. Potential side effects or breaking changes
3. Missing edge cases
4. Code quality issues
5. Security concerns

Provide your response in JSON format:
{
  "validation": {
    "result": "pass|fail",
    "confidence": 0.95,
    "issues": ["list of any issues found"],
    "suggestions": ["list of improvement suggestions"],
    "summary": "Brief summary of validation result"
  }
}`;
  }

  buildApplicationPrompt(solution, target) {
    return `Apply the following validated solution to the codebase.

SOLUTION:
Description: ${solution.description}

CHANGES TO APPLY:
${solution.changes.map(change => 
  `File: ${change.file}
Action: ${change.action}
Description: ${change.description}
${change.content ? `Content:\n${change.content}` : ''}`
).join('\n\n')}

Please apply these changes to the codebase.

Provide your response in JSON format:
{
  "application": {
    "success": true|false,
    "filesModified": ["list of files that were changed"],
    "summary": "Summary of what was applied"
  }
}`;
  }

  async callClaudeCode(prompt) {
    return new Promise((resolve, reject) => {
      const claudeProcess = spawn('claude', [
        '-p',
        '--dangerously-skip-permissions', 
        '--output-format', 'json'
      ], {
        stdio: ['pipe', 'pipe', 'pipe']
      });

      let stdout = '';
      let stderr = '';

      claudeProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      claudeProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      claudeProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`Claude Code failed with code ${code}: ${stderr}`));
          return;
        }

        try {
          const response = JSON.parse(stdout);
          
          // Extract cost information from response metadata
          const cost = this.calculateCost(response);
          this.totalCost += cost;
          
          resolve({
            ...response,
            cost: cost
          });
        } catch (error) {
          reject(new Error(`Failed to parse Claude Code response: ${error.message}`));
        }
      });

      // Send the prompt to Claude Code
      claudeProcess.stdin.write(prompt);
      claudeProcess.stdin.end();
    });
  }

  calculateCost(response) {
    // Extract token usage from Claude response metadata
    const usage = response.usage || {};
    const inputTokens = usage.input_tokens || 0;
    const outputTokens = usage.output_tokens || 0;
    
    return (inputTokens * this.costPerInputToken) + (outputTokens * this.costPerOutputToken);
  }

  getTotalCost() {
    return this.totalCost;
  }

  resetCost() {
    this.totalCost = 0;
  }
}