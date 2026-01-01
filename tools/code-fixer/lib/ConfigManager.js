import { readFile, writeFile, mkdir } from 'fs/promises';
import { join, dirname } from 'path';
import { homedir } from 'os';

export class ConfigManager {
  constructor(projectRoot) {
    this.projectRoot = projectRoot;
    this.globalConfigPath = join(homedir(), '.codefixer', 'config.json');
    this.projectConfigPath = join(projectRoot, '.codefixer.json');
    
    this.config = this.getDefaultConfig();
    this.projectConfig = {};
  }

  getDefaultConfig() {
    return {
      version: '2.0',
      defaults: {
        depth: 'deep',
        autoBackup: true,
        maxRevisions: 3,
        parallelAnalysis: true,
        ignorePaths: [
          '**/node_modules/**',
          '**/.git/**',
          '**/dist/**',
          '**/build/**',
          '**/.next/**',
          '**/__pycache__/**',
          '**/target/**',
          '**/.cache/**',
          '**/coverage/**',
          '**/.pytest_cache/**',
          '**/vendor/**'
        ],
        fileExtensions: {
          include: ['*'],
          exclude: ['.map', '.min.js', '.lock', '.sum']
        }
      },
      patterns: {
        custom: [],
        disabled: []
      },
      builders: {
        autoDetect: true,
        custom: {}
      },
      reporting: {
        format: 'json',
        saveReports: true,
        reportDir: '.code-fixer-reports'
      },
      ui: {
        showProgress: true,
        verbosity: 'normal'
      }
    };
  }

  async load() {
    // Load global config
    try {
      const globalContent = await readFile(this.globalConfigPath, 'utf8');
      const globalConfig = JSON.parse(globalContent);
      this.config = this.mergeConfigs(this.config, globalConfig);
    } catch (error) {
      // Global config doesn't exist - use defaults
      console.error('No global config found, using defaults');
    }

    // Load project config
    try {
      const projectContent = await readFile(this.projectConfigPath, 'utf8');
      this.projectConfig = JSON.parse(projectContent);
      
      // Handle inheritance
      if (this.projectConfig.extends !== false) {
        this.config = this.mergeConfigs(this.config, this.projectConfig);
      } else {
        // Project config completely replaces global
        this.config = this.projectConfig;
      }
    } catch (error) {
      // Project config doesn't exist - use global/defaults
      console.error('No project config found, using global config');
    }

    return this.config;
  }

  async save(isGlobal = false) {
    const configPath = isGlobal ? this.globalConfigPath : this.projectConfigPath;
    const configData = isGlobal ? this.config : this.projectConfig;
    
    // Ensure directory exists
    await mkdir(dirname(configPath), { recursive: true });
    
    // Write config
    await writeFile(
      configPath,
      JSON.stringify(configData, null, 2),
      'utf8'
    );
  }

  mergeConfigs(base, override) {
    const merged = JSON.parse(JSON.stringify(base)); // Deep clone
    
    for (const [key, value] of Object.entries(override)) {
      if (value === null || value === undefined) {
        continue;
      }
      
      if (typeof value === 'object' && !Array.isArray(value)) {
        if (typeof merged[key] === 'object' && !Array.isArray(merged[key])) {
          merged[key] = this.mergeConfigs(merged[key], value);
        } else {
          merged[key] = value;
        }
      } else {
        merged[key] = value;
      }
    }
    
    return merged;
  }

  get(path, defaultValue = null) {
    const parts = path.split('.');
    let value = this.config;
    
    for (const part of parts) {
      if (value && typeof value === 'object' && part in value) {
        value = value[part];
      } else {
        return defaultValue;
      }
    }
    
    return value;
  }

  set(path, value) {
    const parts = path.split('.');
    let target = this.config;
    
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in target) || typeof target[part] !== 'object') {
        target[part] = {};
      }
      target = target[part];
    }
    
    target[parts[parts.length - 1]] = value;
  }

  isPatternDisabled(patternName) {
    const disabled = this.get('patterns.disabled', []);
    return disabled.includes(patternName);
  }

  getIgnorePaths() {
    return this.get('defaults.ignorePaths', []);
  }

  getCustomPatterns() {
    return this.get('patterns.custom', []);
  }

  getBuildCommand() {
    return this.get('builders.commands.build');
  }

  getTestCommand() {
    return this.get('builders.commands.test');
  }

  async createProjectConfig(options = {}) {
    const projectConfig = {
      extends: 'global',
      language: options.language || 'auto',
      builders: {
        primary: options.builder || 'auto',
        commands: {
          build: options.buildCommand,
          test: options.testCommand,
          lint: options.lintCommand
        }
      },
      patterns: {
        custom: [],
        disabled: []
      }
    };

    this.projectConfig = projectConfig;
    await this.save(false);
    
    return projectConfig;
  }

  async createGlobalConfig() {
    await mkdir(dirname(this.globalConfigPath), { recursive: true });
    await this.save(true);
  }

  // Project-specific helpers
  async addCustomPattern(pattern) {
    if (!this.projectConfig.patterns) {
      this.projectConfig.patterns = {};
    }
    if (!this.projectConfig.patterns.custom) {
      this.projectConfig.patterns.custom = [];
    }
    
    this.projectConfig.patterns.custom.push(pattern);
    await this.save(false);
  }

  async disablePattern(patternName) {
    if (!this.projectConfig.patterns) {
      this.projectConfig.patterns = {};
    }
    if (!this.projectConfig.patterns.disabled) {
      this.projectConfig.patterns.disabled = [];
    }
    
    if (!this.projectConfig.patterns.disabled.includes(patternName)) {
      this.projectConfig.patterns.disabled.push(patternName);
      await this.save(false);
    }
  }

  async enablePattern(patternName) {
    if (this.projectConfig.patterns?.disabled) {
      const index = this.projectConfig.patterns.disabled.indexOf(patternName);
      if (index > -1) {
        this.projectConfig.patterns.disabled.splice(index, 1);
        await this.save(false);
      }
    }
  }

  // Configuration validation
  validate() {
    const errors = [];
    
    // Check version
    if (!this.config.version) {
      errors.push('Missing version in config');
    }
    
    // Check depth value
    const validDepths = ['surface', 'deep', 'comprehensive'];
    if (this.config.defaults?.depth && !validDepths.includes(this.config.defaults.depth)) {
      errors.push(`Invalid depth: ${this.config.defaults.depth}`);
    }
    
    // Validate custom patterns
    if (this.config.patterns?.custom) {
      for (const pattern of this.config.patterns.custom) {
        if (!pattern.name || !pattern.pattern) {
          errors.push('Custom pattern missing name or pattern');
        }
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}