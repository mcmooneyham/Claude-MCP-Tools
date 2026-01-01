import { readFile, writeFile, mkdir, access, readdir } from 'fs/promises';
import { join, dirname, basename, extname } from 'path';
import { glob } from 'glob';
import { LanguageDetector } from './LanguageDetector.js';
import { PatternRegistry } from './patterns/PatternRegistry.js';
import { BuilderManager } from './builders/BuilderManager.js';
import { ConfigManager } from './ConfigManager.js';
import { SolutionEngine } from './solutions/SolutionEngine.js';
import { AnalysisReporter } from './analyzers/AnalysisReporter.js';
import { ClaudeCodeEngine } from './ai/ClaudeCodeEngine.js';

export class CodeFixerEngine {
  constructor(projectRoot = process.cwd()) {
    this.projectRoot = projectRoot;
    this.config = new ConfigManager(projectRoot);
    this.patterns = new PatternRegistry();
    this.builders = new BuilderManager();
    this.solutions = new SolutionEngine();
    this.reporter = new AnalysisReporter();
    this.aiEngine = new ClaudeCodeEngine();
    
    this.currentOperation = null;
    this.fixHistory = [];
    this.backupDir = join(projectRoot, '.code-fixer-backups');
  }

  async initialize() {
    // Load configuration
    await this.config.load();
    
    // Detect project languages
    this.languages = await LanguageDetector.detect(this.projectRoot);
    console.error(`Detected languages: ${this.languages.join(', ')}`);
    
    // Load language-specific patterns
    for (const lang of this.languages) {
      await this.patterns.loadLanguagePatterns(lang);
    }
    
    // Load custom patterns from config
    if (this.config.get('patterns.custom')) {
      await this.patterns.loadCustomPatterns(this.config.get('patterns.custom'));
    }
    
    // Detect build system
    this.builder = await this.builders.detect(this.projectRoot);
    console.error(`Detected build system: ${this.builder.name}`);
  }

  // Main workflow execution
  async executeFixWorkflow(target, options = {}) {
    const startTime = Date.now();
    this.currentOperation = {
      target: target,
      status: 'initializing',
      progress: 0,
      steps: []
    };

    try {
      // Initialize if not already done
      if (!this.languages) {
        await this.initialize();
      }
      
      // Optimize language detection for single file targets
      await this.optimizeLanguageDetection(target);

      // Phase 1: Analysis
      this.updateStatus('analyzing', 10);
      const issues = await this.analyzeTarget(target, options);
      
      if (issues.length === 0) {
        return {
          target: target,
          issuesFound: 0,
          message: 'No issues found',
          languages: this.languages,
          duration: Date.now() - startTime
        };
      }

      // Phase 2: Solution Design
      this.updateStatus('designing_solutions', 25);
      const solutions = await this.solutions.design(issues, this.languages);
      
      // Phase 3: Solution Validation Loop
      this.updateStatus('validating_solutions', 40);
      let validatedSolutions = solutions;
      let revisionCount = 0;
      const maxRevisions = options.maxRevisions || this.config.get('defaults.maxRevisions', 3);
      
      while (revisionCount < maxRevisions) {
        const validationResult = await this.validateSolutions(validatedSolutions);
        if (validationResult.needsRevision) {
          this.updateStatus(`revising_solutions_${revisionCount + 1}`, 45 + (revisionCount * 5));
          validatedSolutions = await this.solutions.revise(validatedSolutions, validationResult.issues);
          revisionCount++;
        } else {
          break;
        }
      }
      
      // Phase 4: Implementation
      let buildResult = null;
      if (options.autoFix || validatedSolutions.length > 0) {
        this.updateStatus('implementing_fixes', 60);
        const implementationResult = await this.implementSolutions(validatedSolutions, options);
        
        // Phase 5: Build Verification
        if (this.builder && this.builder.canBuild()) {
          this.updateStatus('verifying_build', 80);
          buildResult = await this.verifyBuild();
          
          // Phase 6: Build Fix Loop (if needed)
          if (!buildResult.success && options.fixBuildErrors !== false) {
            this.updateStatus('fixing_build_errors', 90);
            const buildFixResult = await this.fixBuildErrors(buildResult.errors);
            if (buildFixResult.success) {
              buildResult.success = true;
            }
          }
        }
        
        this.updateStatus('completed', 100);
        
        // Generate report
        const report = await this.reporter.generate({
          target,
          issues,
          solutions: validatedSolutions,
          revisionCount,
          languages: this.languages,
          buildSystem: this.builder?.name
        });
        
        return {
          target: target,
          issuesFound: issues.length,
          solutionsApplied: validatedSolutions.length,
          revisionsMade: revisionCount,
          buildSuccess: buildResult?.success || 'not tested',
          languages: this.languages,
          duration: Date.now() - startTime,
          reportPath: report.path
        };
      }
      
      return {
        target: target,
        issuesFound: issues.length,
        solutionsDesigned: validatedSolutions.length,
        revisionsMade: revisionCount,
        applied: false,
        languages: this.languages
      };
      
    } catch (error) {
      this.updateStatus('error', -1);
      throw error;
    } finally {
      this.currentOperation = null;
    }
  }

  // Analyze target (file, directory, or pattern)
  async analyzeTarget(target, options = {}) {
    const depth = options.depth || this.config.get('defaults.depth', 'deep');
    const includeTests = options.includeTests !== false;
    const issues = [];

    try {
      // Special case for build errors
      if (target === 'build_errors') {
        return await this.analyzeBuildErrors();
      }

      // Find files to analyze
      const files = await this.findFiles(target);
      console.error(`Analyzing ${files.length} files...`);
      
      // Analyze files in parallel for performance
      const chunkSize = 10;
      for (let i = 0; i < files.length; i += chunkSize) {
        const chunk = files.slice(i, i + chunkSize);
        const chunkIssues = await Promise.all(
          chunk.map(file => this.analyzeFile(file, depth))
        );
        issues.push(...chunkIssues.flat());
        
        // Update progress
        this.updateStatus('analyzing', 10 + (40 * (i + chunk.length) / files.length));
      }

      // Analyze architectural patterns if deep or comprehensive
      if ((depth === 'deep' || depth === 'comprehensive') && files.length > 1) {
        const archIssues = await this.analyzeArchitecture(files);
        issues.push(...archIssues);
      }

      // Include test analysis
      if (includeTests && depth !== 'surface') {
        const testIssues = await this.analyzeTests(target);
        issues.push(...testIssues);
      }

      return issues;
    } catch (error) {
      console.error('Analysis error:', error);
      return [{
        type: 'analysis_error',
        severity: 'critical',
        message: error.message,
        file: target
      }];
    }
  }

  // Find files based on target pattern
  async findFiles(target) {
    const ignorePaths = this.config.get('defaults.ignorePaths', []);
    let patterns = [];
    
    // Handle different target specifications
    if (target === '.') {
      // All files in project
      patterns = this.languages.map(lang => {
        const exts = LanguageDetector.getExtensions(lang);
        return exts.map(ext => `**/*${ext}`);
      }).flat();
    } else if (target.includes('*')) {
      // Glob pattern
      patterns = [target];
    } else {
      // Check if it's a file or directory
      try {
        const stat = await fs.stat(join(this.projectRoot, target));
        if (stat.isDirectory()) {
          patterns = [`${target}/**/*`];
        } else {
          return [join(this.projectRoot, target)];
        }
      } catch {
        // Assume it's a pattern
        patterns = [`**/*${target}*`];
      }
    }

    // Find all matching files
    const files = new Set();
    for (const pattern of patterns) {
      const matches = await glob(pattern, {
        cwd: this.projectRoot,
        ignore: ignorePaths,
        absolute: true
      });
      matches.forEach(f => files.add(f));
    }

    return Array.from(files);
  }

  // Analyze a single file
  async analyzeFile(filePath, depth) {
    try {
      const content = await readFile(filePath, 'utf8');
      const language = LanguageDetector.detectByExtension(extname(filePath));
      const issues = [];

      // Get patterns for this language
      const patterns = this.patterns.getPatternsForLanguage(language);
      
      // Apply each pattern
      for (const [patternName, patternConfig] of Object.entries(patterns)) {
        if (this.config.isPatternDisabled(patternName)) continue;
        
        const matches = content.matchAll(patternConfig.pattern);
        for (const match of matches) {
          const lineNum = content.substring(0, match.index).split('\n').length;
          
          // For certain issue types, capture the full line instead of just the match
          const fullLineIssues = ['todoComments', 'debugOutput', 'printUsage', 'hardcodedSecrets'];
          let snippet = match[0];
          
          if (fullLineIssues.includes(patternName)) {
            // Get the full line containing this match
            const lines = content.split('\n');
            const lineIndex = lineNum - 1;
            if (lineIndex >= 0 && lineIndex < lines.length) {
              snippet = lines[lineIndex];
            }
          }
          
          issues.push({
            type: patternName,
            severity: patternConfig.severity || this.getSeverity(patternName),
            file: filePath,
            line: lineNum,
            column: match.index - content.lastIndexOf('\n', match.index),
            message: patternConfig.message || `Found ${patternName}: ${match[0].trim()}`,
            snippet: snippet,
            language: language
          });
        }
      }

      // Deep analysis if requested
      if (depth === 'deep' || depth === 'comprehensive') {
        const deepIssues = await this.performDeepAnalysis(filePath, content, language);
        issues.push(...deepIssues);
      }

      return issues;
    } catch (error) {
      return [{
        type: 'file_error',
        severity: 'error',
        file: filePath,
        message: `Could not analyze file: ${error.message}`
      }];
    }
  }

  // Validate solutions
  async validateSolutions(solutions) {
    const validationIssues = [];
    
    for (const solution of solutions) {
      // Check if solution is applicable
      const validation = await this.solutions.validate(solution, this.languages);
      if (!validation.valid) {
        validationIssues.push(...validation.issues);
      }
    }

    return {
      needsRevision: validationIssues.length > 0,
      issues: validationIssues
    };
  }

  // Implement solutions
  async implementSolutions(solutions, options = {}) {
    const results = [];
    const createBackup = options.createBackup !== false && this.config.get('defaults.autoBackup', true);

    // Create backup directory if needed
    if (createBackup) {
      await mkdir(this.backupDir, { recursive: true });
    }

    for (const solution of solutions) {
      try {
        const result = await this.solutions.implement(solution, {
          backup: createBackup,
          backupDir: this.backupDir
        });
        
        results.push({
          solution: solution.type,
          files: result.files,
          success: true
        });
      } catch (error) {
        results.push({
          solution: solution.type,
          success: false,
          error: error.message
        });

        // Rollback on error if specified
        if (options.rollbackOnError) {
          await this.rollbackChanges();
        }
      }
    }

    return results;
  }

  // Verify build
  async verifyBuild() {
    if (!this.builder || !this.builder.canBuild()) {
      return { success: true, skipped: true };
    }

    try {
      const result = await this.builder.build();
      return {
        success: result.success,
        output: result.output,
        errors: result.errors || []
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        errors: []
      };
    }
  }

  // Helper methods
  updateStatus(status, progress) {
    if (this.currentOperation) {
      this.currentOperation.status = status;
      this.currentOperation.progress = progress;
      this.currentOperation.lastUpdate = new Date();
    }
  }

  getSeverity(issueType) {
    // Default severity mappings
    const severityMap = {
      // Critical
      hardcodedSecrets: 'critical',
      securityVulnerability: 'critical',
      
      // High
      deprecatedAPI: 'high',
      missingErrorHandling: 'high',
      syntaxError: 'high',
      
      // Medium
      debugCode: 'medium',
      hardcodedValues: 'medium',
      unusedImports: 'medium',
      
      // Low
      todoComments: 'low',
      formatting: 'low',
      naming: 'low'
    };
    
    return severityMap[issueType] || 'medium';
  }

  async performDeepAnalysis(filePath, content, language) {
    const issues = [];
    
    // Language-specific deep analysis
    switch (language) {
      case 'javascript':
      case 'typescript':
        // Check for async without await
        if (content.includes('async') && !content.includes('await')) {
          issues.push({
            type: 'async_without_await',
            severity: 'warning',
            file: filePath,
            message: 'Async function without await calls',
            language
          });
        }
        break;
        
      case 'python':
        // Check for missing type hints in Python 3
        const funcRegex = /def\s+(\w+)\s*\([^)]*\)\s*:/g;
        let match;
        while ((match = funcRegex.exec(content)) !== null) {
          if (!content.substring(match.index - 50, match.index).includes('->')) {
            issues.push({
              type: 'missing_type_hints',
              severity: 'low',
              file: filePath,
              line: content.substring(0, match.index).split('\n').length,
              message: `Function '${match[1]}' missing return type hint`,
              language
            });
          }
        }
        break;
    }
    
    return issues;
  }

  async analyzeBuildErrors() {
    if (!this.builder) {
      return [];
    }

    const buildResult = await this.builder.build();
    if (buildResult.success) {
      return [];
    }

    return this.builder.parseBuildErrors(buildResult.output || buildResult.error);
  }

  async analyzeArchitecture(files) {
    // Placeholder for architectural analysis
    return [];
  }

  async analyzeTests(target) {
    // Placeholder for test analysis
    return [];
  }

  async fixBuildErrors(errors) {
    // Create issues from build errors
    const buildIssues = errors.map(error => ({
      type: 'build_error',
      severity: 'critical',
      file: error.file,
      line: error.line,
      message: error.message
    }));

    // Design and implement solutions
    const solutions = await this.solutions.design(buildIssues, this.languages);
    await this.implementSolutions(solutions, { createBackup: true });
    
    // Verify build again
    return await this.verifyBuild();
  }

  async rollbackChanges() {
    // Implement rollback logic using backups
    console.error('Rolling back changes...');
    // TODO: Implement actual rollback
  }

  // Status method for external monitoring
  getStatus() {
    return this.currentOperation || { status: 'idle' };
  }

  async optimizeLanguageDetection(target) {
    // Check if target is a single file
    if (target && !target.includes('*') && !target.includes('/') && target.includes('.')) {
      const extension = extname(target);
      const fileLanguage = LanguageDetector.detectByExtension(extension);
      
      if (fileLanguage && fileLanguage !== 'unknown') {
        // For single file analysis, prioritize the file's language
        const originalLanguages = [...this.languages];
        this.languages = [fileLanguage, ...originalLanguages.filter(lang => 
          ['json', 'yaml', 'markdown'].includes(lang) // Keep universal languages
        )];
        
        console.error(`Optimized languages for ${target}: ${this.languages.join(', ')}`);
      }
    }
  }

  async analyzeProblem(target, options = {}) {
    const startTime = Date.now();
    const { problem, expected, context, autoFix = false, maxRevisions = 5 } = options;
    
    // Reset AI engine cost tracking
    this.aiEngine.resetCost();
    
    this.currentOperation = {
      target: target,
      status: 'analyzing',
      progress: 0,
      steps: []
    };

    try {
      // Initialize if not already done
      if (!this.languages) {
        await this.initialize();
      }
      
      // Step 1: AI Analysis
      this.updateStatus('ai_analysis', 20);
      const analysis = await this.aiEngine.analyzeCode(target, problem, expected, context);
      
      // Step 2: Generate Initial Solution
      this.updateStatus('generating_solution', 40);
      let solution = await this.aiEngine.generateSolution(analysis, target);
      
      // Step 3: Single Validation with Confidence Check
      this.updateStatus('validating_solution', 60);
      const validationHistory = [];
      let validationResult = await this.aiEngine.validateSolution(solution, target);
      validationHistory.push(validationResult);
      let iterations = 1;
      
      // Only regenerate solution if validation fails AND confidence is low (< 0.8)
      if (validationResult.result === 'fail' && validationResult.confidence < 0.8 && maxRevisions > 0) {
        this.updateStatus('regenerating_solution', 75);
        // Generate a new solution (not iterative validation)
        const refinementPrompt = this.buildRefinementPrompt(solution, validationResult);
        solution = await this.aiEngine.generateSolution({
          ...analysis,
          previousSolution: solution,
          validationFeedback: validationResult
        }, target);
        
        // Validate the new solution once
        validationResult = await this.aiEngine.validateSolution(solution, target);
        validationHistory.push(validationResult);
        iterations = 2;
      }
      
      // Step 4: Apply Solution (if autoFix is enabled and validation passed)
      let applied = false;
      if (autoFix && validationResult.result === 'pass') {
        this.updateStatus('applying_solution', 90);
        const applicationResult = await this.aiEngine.applySolution(solution, target);
        applied = applicationResult.success;
      }
      
      this.updateStatus('completed', 100);
      
      return {
        target: target,
        problem: problem,
        expected: expected,
        rootCause: analysis.rootCause,
        solution: solution,
        iterations: iterations,
        validationHistory: validationHistory,
        applied: applied,
        autoFix: autoFix,
        totalCost: this.aiEngine.getTotalCost(),
        duration: Date.now() - startTime
      };
      
    } catch (error) {
      this.currentOperation.status = 'error';
      throw error;
    }
  }

  buildRefinementPrompt(solution, validationResult) {
    return `The previous solution has validation issues. Please refine it.

PREVIOUS SOLUTION:
${solution.description}

VALIDATION ISSUES:
${validationResult.issues.join('\n')}

SUGGESTIONS:
${validationResult.suggestions.join('\n')}

Please generate an improved solution that addresses these validation concerns.`;
  }
}