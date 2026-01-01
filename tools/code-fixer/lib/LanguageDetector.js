import { access, readdir } from 'fs/promises';
import { join } from 'path';
import { glob } from 'glob';

export class LanguageDetector {
  static languageIndicators = {
    javascript: {
      files: ['package.json', '.eslintrc', '.eslintrc.js', '.eslintrc.json'],
      extensions: ['.js', '.mjs', '.cjs'],
      patterns: ['*.js', '*.mjs', '*.cjs']
    },
    typescript: {
      files: ['tsconfig.json', 'tsconfig.*.json'],
      extensions: ['.ts', '.tsx', '.d.ts'],
      patterns: ['*.ts', '*.tsx']
    },
    python: {
      files: ['requirements.txt', 'setup.py', 'pyproject.toml', 'Pipfile', '.pylintrc'],
      extensions: ['.py', '.pyw', '.pyi'],
      patterns: ['*.py']
    },
    go: {
      files: ['go.mod', 'go.sum'],
      extensions: ['.go'],
      patterns: ['*.go']
    },
    rust: {
      files: ['Cargo.toml', 'Cargo.lock'],
      extensions: ['.rs'],
      patterns: ['*.rs']
    },
    java: {
      files: ['pom.xml', 'build.gradle', 'build.gradle.kts', '.classpath'],
      extensions: ['.java'],
      patterns: ['*.java']
    },
    swift: {
      files: ['Package.swift', 'Podfile'],
      extensions: ['.swift'],
      patterns: ['*.swift', '*.xcodeproj']
    },
    csharp: {
      files: ['*.csproj', '*.sln', 'packages.config'],
      extensions: ['.cs', '.csx'],
      patterns: ['*.cs']
    },
    cpp: {
      files: ['CMakeLists.txt', 'Makefile', '*.vcxproj'],
      extensions: ['.cpp', '.cc', '.cxx', '.hpp', '.h', '.hxx'],
      patterns: ['*.cpp', '*.cc', '*.hpp', '*.h']
    },
    ruby: {
      files: ['Gemfile', 'Gemfile.lock', '.ruby-version', 'Rakefile'],
      extensions: ['.rb', '.rake'],
      patterns: ['*.rb']
    },
    php: {
      files: ['composer.json', 'composer.lock', '.php-cs-fixer.php'],
      extensions: ['.php', '.phtml'],
      patterns: ['*.php']
    },
    kotlin: {
      files: ['build.gradle.kts', 'settings.gradle.kts'],
      extensions: ['.kt', '.kts'],
      patterns: ['*.kt', '*.kts']
    },
    scala: {
      files: ['build.sbt', 'build.scala'],
      extensions: ['.scala', '.sc'],
      patterns: ['*.scala']
    },
    shell: {
      files: ['.bashrc', '.zshrc', '.profile'],
      extensions: ['.sh', '.bash', '.zsh'],
      patterns: ['*.sh']
    },
    yaml: {
      files: ['.github/workflows/*.yml', '.gitlab-ci.yml', 'docker-compose.yml'],
      extensions: ['.yml', '.yaml'],
      patterns: ['*.yml', '*.yaml']
    },
    json: {
      files: [],
      extensions: ['.json', '.jsonc'],
      patterns: ['*.json']
    },
    markdown: {
      files: ['README.md', 'CHANGELOG.md'],
      extensions: ['.md', '.markdown'],
      patterns: ['*.md']
    }
  };

  static async detect(projectRoot) {
    const detected = new Set();
    
    // Check for language indicator files
    for (const [lang, config] of Object.entries(this.languageIndicators)) {
      for (const file of config.files) {
        if (await this.fileExists(join(projectRoot, file))) {
          detected.add(lang);
          break;
        }
      }
    }
    
    // If no specific indicators found, scan for file extensions
    if (detected.size === 0) {
      const files = await this.scanDirectory(projectRoot);
      for (const file of files) {
        const lang = this.detectByFilename(file);
        if (lang) detected.add(lang);
      }
    }
    
    // Always include universal languages
    detected.add('json');
    detected.add('yaml');
    detected.add('markdown');
    
    return Array.from(detected).sort();
  }

  static detectByExtension(extension) {
    for (const [lang, config] of Object.entries(this.languageIndicators)) {
      if (config.extensions.includes(extension)) {
        return lang;
      }
    }
    return 'unknown';
  }

  static detectByFilename(filename) {
    const ext = filename.match(/\.[^.]+$/)?.[0];
    if (!ext) return null;
    
    return this.detectByExtension(ext);
  }

  static getExtensions(language) {
    return this.languageIndicators[language]?.extensions || [];
  }

  static getPatterns(language) {
    return this.languageIndicators[language]?.patterns || [];
  }

  static async fileExists(filePath) {
    try {
      await access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  static async scanDirectory(projectRoot, maxFiles = 100) {
    try {
      // Quick scan - just look at top-level and src directories
      const patterns = [
        '*.*',
        'src/*.*',
        'lib/*.*',
        'app/*.*',
        'source/*.*'
      ];
      
      const files = [];
      for (const pattern of patterns) {
        const matches = await glob(pattern, {
          cwd: projectRoot,
          nodir: true,
          ignore: ['node_modules/**', '.git/**', 'dist/**', 'build/**']
        });
        files.push(...matches);
        
        if (files.length >= maxFiles) break;
      }
      
      return files.slice(0, maxFiles);
    } catch {
      return [];
    }
  }

  static isTestFile(filePath) {
    const testPatterns = [
      /test/i,
      /spec/i,
      /_test\./,
      /\.test\./,
      /\.spec\./,
      /__tests__/
    ];
    
    return testPatterns.some(pattern => pattern.test(filePath));
  }

  static isConfigFile(filePath) {
    const configPatterns = [
      /^\..*rc/,
      /config\./i,
      /settings\./i,
      /\.json$/,
      /\.yml$/,
      /\.yaml$/,
      /\.toml$/,
      /\.ini$/
    ];
    
    return configPatterns.some(pattern => pattern.test(filePath));
  }
}