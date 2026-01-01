import { readFile } from 'fs/promises';
import { join } from 'path';

export class PatternRegistry {
  constructor() {
    this.patterns = {
      universal: this.getUniversalPatterns(),
      javascript: this.getJavaScriptPatterns(),
      typescript: this.getTypeScriptPatterns(),
      python: this.getPythonPatterns(),
      go: this.getGoPatterns(),
      rust: this.getRustPatterns(),
      java: this.getJavaPatterns(),
      swift: this.getSwiftPatterns(),
      cpp: this.getCppPatterns(),
      ruby: this.getRubyPatterns(),
      php: this.getPhpPatterns()
    };
    
    this.customPatterns = {};
    this.disabledPatterns = new Set();
  }

  // Universal patterns that apply to all languages
  getUniversalPatterns() {
    return {
      todoComments: {
        pattern: /(\/\/|#|\/\*|\*|<!--)\s*(TODO|FIXME|HACK|XXX|BUG|OPTIMIZE|REFACTOR):/gi,
        severity: 'low',
        message: 'Found TODO/FIXME comment',
        category: 'maintenance'
      },
      hardcodedSecrets: {
        pattern: /(api[_-]?key|apikey|api[_-]?secret|secret[_-]?key|password|passwd|pwd|token|auth[_-]?token|access[_-]?token|private[_-]?key)[\s]*[:=][\s]*["']([^"']{8,})["']/gi,
        severity: 'critical',
        message: 'Possible hardcoded secret or API key',
        category: 'security'
      },
      hardcodedUrls: {
        pattern: /["'](https?:\/\/(localhost|127\.0\.0\.1|192\.168\.|10\.0\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)[^"']+)["']/gi,
        severity: 'medium',
        message: 'Hardcoded local/private URL',
        category: 'configuration'
      },
      debugOutput: {
        pattern: /(console\.(log|debug|trace)|print\s*\(|fmt\.Print|System\.out\.print|puts\s+|echo\s+["']|var_dump|NSLog|Log\.[divwe]\(|logger\.debug)/gi,
        severity: 'medium',
        message: 'Debug output statement',
        category: 'quality'
      },
      longLines: {
        pattern: /^.{121,}$/gm,
        severity: 'low',
        message: 'Line exceeds 120 characters',
        category: 'style'
      },
      trailingWhitespace: {
        pattern: /[ \t]+$/gm,
        severity: 'low',
        message: 'Trailing whitespace',
        category: 'style'
      }
    };
  }

  // JavaScript-specific patterns
  getJavaScriptPatterns() {
    return {
      varUsage: {
        pattern: /\bvar\s+\w+\s*=/g,
        severity: 'medium',
        message: 'Use let or const instead of var',
        category: 'modernization'
      },
      unusedImports: {
        pattern: /import\s+(?:{[^}]+}|\w+)\s+from\s+['"][^'"]+['"]/g,
        severity: 'low',
        message: 'Potentially unused import',
        category: 'quality',
        requiresContext: true
      },
      asyncWithoutAwait: {
        pattern: /async\s+(?:function\s*)?\w*\s*\([^)]*\)\s*(?:=>)?\s*{[^}]+}/g,
        severity: 'high',
        message: 'Async function without await',
        category: 'correctness',
        requiresContext: true
      },
      callbackHell: {
        pattern: /\)\s*{\s*[^}]+\)\s*{\s*[^}]+\)\s*{\s*[^}]+\)\s*{/g,
        severity: 'medium',
        message: 'Nested callbacks detected - consider using async/await',
        category: 'quality'
      },
      mockData: {
        pattern: /(\/\/\s*(Mock|Fake|Sample|Demo)\s+data|mockData|fakeData|dummyData|testData)/gi,
        severity: 'high',
        message: 'Mock/fake data detected',
        category: 'quality'
      }
    };
  }

  // TypeScript-specific patterns (inherits JavaScript patterns)
  getTypeScriptPatterns() {
    return {
      ...this.getJavaScriptPatterns(),
      anyType: {
        pattern: /:\s*any\b/g,
        severity: 'medium',
        message: 'Avoid using "any" type',
        category: 'type-safety'
      },
      implicitAny: {
        pattern: /(?:function|const|let|var)\s+\w+\s*\([^:)]*\)\s*{/g,
        severity: 'medium',
        message: 'Missing type annotations',
        category: 'type-safety'
      },
      nonNullAssertion: {
        pattern: /\w+!/g,
        severity: 'medium',
        message: 'Non-null assertion operator used',
        category: 'type-safety'
      }
    };
  }

  // Python-specific patterns
  getPythonPatterns() {
    return {
      printStatements: {
        pattern: /^\s*print\s*\(/gm,
        severity: 'medium',
        message: 'Print statement (use logging instead)',
        category: 'quality'
      },
      bareExcept: {
        pattern: /except\s*:/g,
        severity: 'high',
        message: 'Bare except clause catches all exceptions',
        category: 'error-handling'
      },
      mutableDefault: {
        pattern: /def\s+\w+\s*\([^)]*=\s*(\[|\{)/g,
        severity: 'high',
        message: 'Mutable default argument',
        category: 'correctness'
      },
      globalUsage: {
        pattern: /^\s*global\s+/gm,
        severity: 'medium',
        message: 'Global variable usage',
        category: 'quality'
      },
      mockData: {
        pattern: /(#\s*(Mock|Fake|Sample|Demo)\s+data|mock_data|fake_data|dummy_data)/gi,
        severity: 'high',
        message: 'Mock/fake data detected',
        category: 'quality'
      }
    };
  }

  // Go-specific patterns
  getGoPatterns() {
    return {
      errorIgnored: {
        pattern: /_\s*(?:,\s*\w+\s*)?:?=\s*\w+\(/g,
        severity: 'high',
        message: 'Error value ignored',
        category: 'error-handling'
      },
      emptyIfBody: {
        pattern: /if\s+[^{]+{\s*}/g,
        severity: 'medium',
        message: 'Empty if statement body',
        category: 'quality'
      },
      todoPanic: {
        pattern: /panic\s*\(\s*["']TODO/gi,
        severity: 'high',
        message: 'TODO panic in code',
        category: 'quality'
      }
    };
  }

  // Rust-specific patterns
  getRustPatterns() {
    return {
      unwrapUsage: {
        pattern: /\.unwrap\s*\(\s*\)/g,
        severity: 'medium',
        message: 'Using unwrap() instead of proper error handling',
        category: 'error-handling'
      },
      todoMacro: {
        pattern: /todo!\s*\(/g,
        severity: 'high',
        message: 'todo! macro in code',
        category: 'quality'
      },
      unsafeBlock: {
        pattern: /unsafe\s*{/g,
        severity: 'high',
        message: 'Unsafe code block',
        category: 'safety'
      }
    };
  }

  // Java-specific patterns
  getJavaPatterns() {
    return {
      systemOutPrint: {
        pattern: /System\.out\.print/g,
        severity: 'medium',
        message: 'System.out.print (use logger instead)',
        category: 'quality'
      },
      emptyBlock: {
        pattern: /catch\s*\([^)]+\)\s*{\s*}/g,
        severity: 'high',
        message: 'Empty catch block',
        category: 'error-handling'
      },
      publicFields: {
        pattern: /public\s+(?!static\s+final)\w+\s+\w+\s*[;=]/g,
        severity: 'medium',
        message: 'Public field (use getter/setter)',
        category: 'encapsulation'
      }
    };
  }

  // Swift-specific patterns
  getSwiftPatterns() {
    return {
      forceUnwrap: {
        pattern: /\w+!/g,
        severity: 'medium',
        message: 'Force unwrap operator used',
        category: 'safety'
      },
      printUsage: {
        pattern: /\bprint\s*\(/g,
        severity: 'low',
        message: 'Print statement (use logger in production)',
        category: 'quality'
      },
      implicitlyUnwrappedOptional: {
        pattern: /:\s*\w+!/g,
        severity: 'medium',
        message: 'Implicitly unwrapped optional',
        category: 'safety'
      },
      mockData: {
        pattern: /(\/\/\s*(Mock|Demo|Sample)\s+data|mockData|demoData|sampleData)/gi,
        severity: 'high',
        message: 'Mock/demo data detected',
        category: 'quality'
      }
    };
  }

  // C++ patterns
  getCppPatterns() {
    return {
      cStyleCast: {
        pattern: /\(\w+\s*\*?\)\s*\w+/g,
        severity: 'medium',
        message: 'C-style cast (use C++ casts)',
        category: 'modernization'
      },
      usingNamespace: {
        pattern: /using\s+namespace\s+std\s*;/g,
        severity: 'medium',
        message: 'Using namespace std',
        category: 'quality'
      }
    };
  }

  // Ruby patterns
  getRubyPatterns() {
    return {
      putsUsage: {
        pattern: /\bputs\s+/g,
        severity: 'low',
        message: 'puts usage (use logger in production)',
        category: 'quality'
      },
      rescueException: {
        pattern: /rescue\s+Exception/g,
        severity: 'high',
        message: 'Rescuing Exception class',
        category: 'error-handling'
      }
    };
  }

  // PHP patterns
  getPhpPatterns() {
    return {
      varDump: {
        pattern: /var_dump\s*\(/g,
        severity: 'medium',
        message: 'var_dump in code',
        category: 'quality'
      },
      errorSuppression: {
        pattern: /@\w+\s*\(/g,
        severity: 'high',
        message: 'Error suppression operator (@)',
        category: 'error-handling'
      }
    };
  }

  // Get patterns for a specific language
  getPatternsForLanguage(language) {
    const patterns = {};
    
    // Always include universal patterns
    Object.assign(patterns, this.patterns.universal);
    
    // Add language-specific patterns
    if (this.patterns[language]) {
      Object.assign(patterns, this.patterns[language]);
    }
    
    // Add custom patterns
    if (this.customPatterns[language]) {
      Object.assign(patterns, this.customPatterns[language]);
    }
    
    // Remove disabled patterns
    for (const patternName of this.disabledPatterns) {
      delete patterns[patternName];
    }
    
    return patterns;
  }

  // Load custom patterns from configuration
  async loadCustomPatterns(customPatterns) {
    for (const pattern of customPatterns) {
      const lang = pattern.language || 'universal';
      if (!this.customPatterns[lang]) {
        this.customPatterns[lang] = {};
      }
      
      this.customPatterns[lang][pattern.name] = {
        pattern: new RegExp(pattern.pattern, pattern.flags || 'g'),
        severity: pattern.severity || 'medium',
        message: pattern.message || `Custom pattern: ${pattern.name}`,
        category: pattern.category || 'custom'
      };
    }
  }

  // Load language-specific patterns dynamically
  async loadLanguagePatterns(language) {
    // Patterns are already loaded in constructor
    // This method is for future extension (loading from files, etc.)
  }

  // Disable specific patterns
  disablePattern(patternName) {
    this.disabledPatterns.add(patternName);
  }

  // Enable specific patterns
  enablePattern(patternName) {
    this.disabledPatterns.delete(patternName);
  }

  // Get pattern categories
  getCategories() {
    const categories = new Set();
    
    for (const langPatterns of Object.values(this.patterns)) {
      for (const pattern of Object.values(langPatterns)) {
        if (pattern.category) {
          categories.add(pattern.category);
        }
      }
    }
    
    return Array.from(categories).sort();
  }

  // Get patterns by category
  getPatternsByCategory(category) {
    const patterns = {};
    
    for (const [lang, langPatterns] of Object.entries(this.patterns)) {
      for (const [name, pattern] of Object.entries(langPatterns)) {
        if (pattern.category === category) {
          if (!patterns[lang]) patterns[lang] = {};
          patterns[lang][name] = pattern;
        }
      }
    }
    
    return patterns;
  }
}