import { access } from 'fs/promises';
import { join } from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// Base builder class
class Builder {
  constructor(name) {
    this.name = name;
  }

  async detect(projectRoot) {
    throw new Error('detect() must be implemented by subclass');
  }

  async build() {
    throw new Error('build() must be implemented by subclass');
  }

  async test() {
    throw new Error('test() must be implemented by subclass');
  }

  canBuild() {
    return true;
  }

  parseBuildErrors(output) {
    // Default implementation - override in subclasses
    const errors = [];
    const lines = output.split('\n');
    
    for (const line of lines) {
      if (line.toLowerCase().includes('error')) {
        errors.push({
          type: 'build_error',
          message: line.trim(),
          file: 'unknown',
          line: 0
        });
      }
    }
    
    return errors;
  }
}

// NPM/Node.js builder
class NpmBuilder extends Builder {
  constructor() {
    super('npm');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'package.json'));
      return true;
    } catch {
      return false;
    }
  }

  async build() {
    try {
      // Check if build script exists
      const { stdout: scripts } = await execAsync('npm run', { cwd: this.projectRoot });
      
      if (scripts.includes('build')) {
        const { stdout, stderr } = await execAsync('npm run build', { cwd: this.projectRoot });
        return { success: true, output: stdout + stderr };
      } else {
        // No build script - that's okay for many JS projects
        return { success: true, output: 'No build script defined' };
      }
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('npm test', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }

  parseBuildErrors(output) {
    const errors = [];
    const lines = output.split('\n');
    
    // Parse TypeScript errors
    const tsErrorRegex = /(.+)\((\d+),(\d+)\):\s*error\s+TS\d+:\s*(.+)/;
    
    // Parse ESLint errors
    const eslintErrorRegex = /^\s*(\d+):(\d+)\s+error\s+(.+)\s+(.+)$/;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      
      // TypeScript error
      let match = line.match(tsErrorRegex);
      if (match) {
        errors.push({
          type: 'typescript_error',
          file: match[1],
          line: parseInt(match[2]),
          column: parseInt(match[3]),
          message: match[4]
        });
        continue;
      }
      
      // ESLint error
      match = line.match(eslintErrorRegex);
      if (match) {
        // Get filename from previous lines
        let filename = 'unknown';
        for (let j = i - 1; j >= 0 && j > i - 5; j--) {
          if (lines[j] && !lines[j].match(/^\s*\d+:/)) {
            filename = lines[j].trim();
            break;
          }
        }
        
        errors.push({
          type: 'eslint_error',
          file: filename,
          line: parseInt(match[1]),
          column: parseInt(match[2]),
          message: match[3],
          rule: match[4]
        });
      }
    }
    
    return errors;
  }
}

// Python builder
class PythonBuilder extends Builder {
  constructor() {
    super('python');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    const pythonFiles = ['setup.py', 'pyproject.toml', 'requirements.txt', 'Pipfile'];
    
    for (const file of pythonFiles) {
      try {
        await access(join(projectRoot, file));
        return true;
      } catch {
        // Continue checking
      }
    }
    
    return false;
  }

  async build() {
    // Python doesn't typically have a build step
    // But we can check syntax
    try {
      const { stdout, stderr } = await execAsync(
        'python -m py_compile **/*.py',
        { cwd: this.projectRoot, shell: true }
      );
      return { success: true, output: 'Python syntax check passed' };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      // Try pytest first
      const { stdout: pytestCheck } = await execAsync('which pytest');
      if (pytestCheck) {
        const { stdout, stderr } = await execAsync('pytest', { cwd: this.projectRoot });
        return { success: true, output: stdout + stderr };
      }
      
      // Try unittest
      const { stdout, stderr } = await execAsync(
        'python -m unittest discover',
        { cwd: this.projectRoot }
      );
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }

  parseBuildErrors(output) {
    const errors = [];
    const lines = output.split('\n');
    
    // Parse Python syntax errors
    const syntaxErrorRegex = /File "(.+)", line (\d+)/;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(syntaxErrorRegex);
      
      if (match) {
        // Get error message from next lines
        let message = '';
        if (i + 1 < lines.length) {
          message = lines[i + 1].trim();
        }
        
        errors.push({
          type: 'syntax_error',
          file: match[1],
          line: parseInt(match[2]),
          message: message || 'Syntax error'
        });
      }
    }
    
    return errors;
  }
}

// Go builder
class GoBuilder extends Builder {
  constructor() {
    super('go');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'go.mod'));
      return true;
    } catch {
      return false;
    }
  }

  async build() {
    try {
      const { stdout, stderr } = await execAsync('go build ./...', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('go test ./...', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }
}

// Rust builder
class RustBuilder extends Builder {
  constructor() {
    super('cargo');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'Cargo.toml'));
      return true;
    } catch {
      return false;
    }
  }

  async build() {
    try {
      const { stdout, stderr } = await execAsync('cargo build', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('cargo test', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }
}

// Maven builder (Java)
class MavenBuilder extends Builder {
  constructor() {
    super('maven');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'pom.xml'));
      return true;
    } catch {
      return false;
    }
  }

  async build() {
    try {
      const { stdout, stderr } = await execAsync('mvn compile', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('mvn test', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }
}

// Gradle builder
class GradleBuilder extends Builder {
  constructor() {
    super('gradle');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'build.gradle'));
      return true;
    } catch {
      try {
        await access(join(projectRoot, 'build.gradle.kts'));
        return true;
      } catch {
        return false;
      }
    }
  }

  async build() {
    try {
      const { stdout, stderr } = await execAsync('./gradlew build', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('./gradlew test', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }
}

// Make builder
class MakeBuilder extends Builder {
  constructor() {
    super('make');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      await access(join(projectRoot, 'Makefile'));
      return true;
    } catch {
      try {
        await access(join(projectRoot, 'makefile'));
        return true;
      } catch {
        return false;
      }
    }
  }

  async build() {
    try {
      const { stdout, stderr } = await execAsync('make', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync('make test', { cwd: this.projectRoot });
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }
}

// Xcode builder (Swift/Objective-C)
class XcodeBuilder extends Builder {
  constructor() {
    super('xcode');
    this.projectRoot = null;
  }

  async detect(projectRoot) {
    this.projectRoot = projectRoot;
    try {
      // Check for .xcodeproj or Package.swift
      const { stdout } = await execAsync(
        'find . -name "*.xcodeproj" -o -name "Package.swift" | head -1',
        { cwd: projectRoot }
      );
      return stdout.trim().length > 0;
    } catch {
      return false;
    }
  }

  async build() {
    try {
      // Try Swift Package Manager first
      try {
        await access(join(this.projectRoot, 'Package.swift'));
        const { stdout, stderr } = await execAsync('swift build', { cwd: this.projectRoot });
        return { success: true, output: stdout + stderr };
      } catch {
        // Fall back to xcodebuild
        const { stdout, stderr } = await execAsync(
          'xcodebuild -list -json',
          { cwd: this.projectRoot }
        );
        const info = JSON.parse(stdout);
        const scheme = info.project?.schemes?.[0] || 'default';
        
        const buildResult = await execAsync(
          `xcodebuild build -scheme ${scheme}`,
          { cwd: this.projectRoot }
        );
        return { success: true, output: buildResult.stdout + buildResult.stderr };
      }
    } catch (error) {
      return { 
        success: false, 
        output: error.stdout + error.stderr,
        error: error.message 
      };
    }
  }

  async test() {
    try {
      const { stdout, stderr } = await execAsync(
        'swift test',
        { cwd: this.projectRoot }
      );
      return { success: true, output: stdout + stderr };
    } catch (error) {
      return { success: false, output: error.stdout + error.stderr };
    }
  }

  parseBuildErrors(output) {
    const errors = [];
    const lines = output.split('\n');
    
    // Parse Swift/Xcode errors
    const errorRegex = /(.+):(\d+):(\d+):\s*error:\s*(.+)/;
    
    for (const line of lines) {
      const match = line.match(errorRegex);
      if (match) {
        errors.push({
          type: 'compile_error',
          file: match[1],
          line: parseInt(match[2]),
          column: parseInt(match[3]),
          message: match[4]
        });
      }
    }
    
    return errors;
  }
}

// Generic builder for unknown project types
class GenericBuilder extends Builder {
  constructor() {
    super('generic');
  }

  async detect() {
    return true; // Always true as fallback
  }

  async build() {
    return { 
      success: true, 
      output: 'No build system detected - skipping build',
      skipped: true 
    };
  }

  async test() {
    return { 
      success: true, 
      output: 'No test system detected - skipping tests',
      skipped: true 
    };
  }

  canBuild() {
    return false;
  }
}

// Main BuilderManager class
export class BuilderManager {
  constructor() {
    this.builders = [
      new NpmBuilder(),
      new PythonBuilder(),
      new GoBuilder(),
      new RustBuilder(),
      new MavenBuilder(),
      new GradleBuilder(),
      new MakeBuilder(),
      new XcodeBuilder()
    ];
    
    this.genericBuilder = new GenericBuilder();
  }

  async detect(projectRoot) {
    // Try each builder in order
    for (const builder of this.builders) {
      if (await builder.detect(projectRoot)) {
        return builder;
      }
    }
    
    // Fallback to generic
    return this.genericBuilder;
  }

  async detectAll(projectRoot) {
    // Return all detected build systems (for polyglot projects)
    const detected = [];
    
    for (const builder of this.builders) {
      if (await builder.detect(projectRoot)) {
        detected.push(builder);
      }
    }
    
    return detected.length > 0 ? detected : [this.genericBuilder];
  }
}