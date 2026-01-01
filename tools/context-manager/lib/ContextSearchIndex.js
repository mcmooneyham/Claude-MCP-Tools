import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';

export class ContextSearchIndex {
  constructor(projectRoot) {
    this.projectRoot = projectRoot;
    this.indexPath = path.join(projectRoot, '.claude-context', 'search_index.json');
    this.index = null;
    this.lastIndexTime = null;
  }

  async initialize() {
    await this.loadOrCreateIndex();
  }

  async loadOrCreateIndex() {
    try {
      const content = await fs.readFile(this.indexPath, 'utf-8');
      const data = JSON.parse(content);
      this.index = data.index;
      this.lastIndexTime = new Date(data.lastUpdated);
    } catch {
      await this.rebuildIndex();
    }
  }

  async rebuildIndex() {
    console.log('Building search index...');
    this.index = {
      documents: [],
      terms: {},
      metadata: {}
    };

    // Index documentation files
    await this.indexDocumentation();
    
    // Index code files
    await this.indexCode();
    
    // Index context files
    await this.indexContext();

    // Save index
    await this.saveIndex();
    console.log('Search index built successfully');
  }

  async indexDocumentation() {
    const docPaths = [
      path.join(this.projectRoot, 'Documentation'),
      path.join(this.projectRoot, 'README.md'),
      path.join(this.projectRoot, 'CLAUDE.md')
    ];

    for (const docPath of docPaths) {
      try {
        const stat = await fs.stat(docPath);
        if (stat.isDirectory()) {
          const files = await glob('**/*.md', { cwd: docPath });
          for (const file of files) {
            await this.indexFile(path.join(docPath, file), 'documentation');
          }
        } else {
          await this.indexFile(docPath, 'documentation');
        }
      } catch {
        // Path doesn't exist, skip
      }
    }
  }

  async indexCode() {
    const codePath = path.join(this.projectRoot, 'Orchestrator', 'Orchestrator');
    const extensions = ['swift', 'js', 'ts'];
    
    for (const ext of extensions) {
      const files = await glob(`**/*.${ext}`, { cwd: codePath });
      for (const file of files) {
        await this.indexFile(path.join(codePath, file), 'code');
      }
    }
  }

  async indexContext() {
    const contextPath = path.join(this.projectRoot, '.orchestrator', 'context');
    try {
      const files = await glob('**/*.{md,json}', { cwd: contextPath });
      for (const file of files) {
        await this.indexFile(path.join(contextPath, file), 'context');
      }
    } catch {
      // Context directory doesn't exist yet
    }
  }

  async indexFile(filepath, type) {
    try {
      const content = await fs.readFile(filepath, 'utf-8');
      const docId = this.index.documents.length;
      
      // Add document
      this.index.documents.push({
        id: docId,
        path: filepath,
        type,
        title: path.basename(filepath),
        indexed: new Date().toISOString()
      });

      // Extract and index terms
      const terms = this.extractTerms(content);
      for (const term of terms) {
        if (!this.index.terms[term]) {
          this.index.terms[term] = [];
        }
        this.index.terms[term].push({
          docId,
          frequency: terms.filter(t => t === term).length
        });
      }

      // Extract metadata
      this.extractMetadata(content, docId);
    } catch (error) {
      console.error(`Failed to index ${filepath}:`, error.message);
    }
  }

  extractTerms(content) {
    // Simple term extraction - can be improved with better NLP
    const words = content
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2);
    
    return [...new Set(words)];
  }

  extractMetadata(content, docId) {
    // Extract headers
    const headers = content.match(/^#+\s+(.+)$/gm) || [];
    if (headers.length > 0) {
      this.index.metadata[docId] = {
        headers: headers.map(h => h.replace(/^#+\s+/, ''))
      };
    }

    // Extract code blocks
    const codeBlocks = content.match(/```[\s\S]*?```/g) || [];
    if (codeBlocks.length > 0) {
      this.index.metadata[docId] = {
        ...this.index.metadata[docId],
        codeBlocks: codeBlocks.length
      };
    }
  }

  async saveIndex() {
    const data = {
      lastUpdated: new Date().toISOString(),
      index: this.index
    };

    await fs.mkdir(path.dirname(this.indexPath), { recursive: true });
    await fs.writeFile(
      this.indexPath,
      JSON.stringify(data, null, 2),
      'utf-8'
    );

    this.lastIndexTime = new Date();
  }

  async findContext({ query, contextType, includeRationale }) {
    // Ensure index is fresh
    if (!this.index || this.isIndexStale()) {
      await this.rebuildIndex();
    }

    // Search for matching documents
    const results = await this.search(query, contextType);
    
    // Format results
    let formatted = `## Search Results: "${query}"\n\n`;
    
    if (results.length === 0) {
      formatted += 'No results found.\n';
      return formatted;
    }

    // Group by type
    const grouped = this.groupResultsByType(results);
    
    for (const [type, typeResults] of Object.entries(grouped)) {
      formatted += `### ${this.formatType(type)}\n\n`;
      
      for (const result of typeResults) {
        formatted += await this.formatResult(result, includeRationale);
        formatted += '\n';
      }
    }

    return formatted;
  }

  async search(query, contextType) {
    const queryTerms = this.extractTerms(query);
    const scores = {};

    // Calculate document scores
    for (const term of queryTerms) {
      const postings = this.index.terms[term] || [];
      for (const posting of postings) {
        const doc = this.index.documents[posting.docId];
        
        // Filter by type if specified
        if (contextType !== 'all' && doc.type !== contextType) {
          continue;
        }

        if (!scores[posting.docId]) {
          scores[posting.docId] = 0;
        }
        scores[posting.docId] += posting.frequency;
      }
    }

    // Sort by score and get top results
    const sortedDocs = Object.entries(scores)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([docId]) => this.index.documents[parseInt(docId)]);

    // Load content for each result
    const results = [];
    for (const doc of sortedDocs) {
      try {
        const content = await fs.readFile(doc.path, 'utf-8');
        const excerpt = this.extractExcerpt(content, queryTerms);
        results.push({
          ...doc,
          excerpt,
          score: scores[doc.id]
        });
      } catch {
        // File no longer exists
      }
    }

    return results;
  }

  extractExcerpt(content, queryTerms) {
    // Find best matching section
    const lines = content.split('\n');
    let bestMatch = '';
    let bestScore = 0;

    for (let i = 0; i < lines.length; i++) {
      const window = lines.slice(i, i + 5).join('\n');
      const score = queryTerms.filter(term => 
        window.toLowerCase().includes(term)
      ).length;

      if (score > bestScore) {
        bestScore = score;
        bestMatch = window;
      }
    }

    return bestMatch.substring(0, 300) + (bestMatch.length > 300 ? '...' : '');
  }

  groupResultsByType(results) {
    const grouped = {};
    for (const result of results) {
      if (!grouped[result.type]) {
        grouped[result.type] = [];
      }
      grouped[result.type].push(result);
    }
    return grouped;
  }

  formatType(type) {
    switch (type) {
      case 'documentation': return 'Documentation';
      case 'code': return 'Code';
      case 'context': return 'Context';
      default: return type;
    }
  }

  async formatResult(result, includeRationale) {
    let formatted = `#### ${result.title}\n`;
    formatted += `**File**: ${this.getRelativePath(result.path)}\n`;
    
    if (result.type === 'code') {
      // Extract file and line info
      const lineMatch = result.excerpt.match(/L(\d+)/);
      if (lineMatch) {
        formatted += `**Line**: ${lineMatch[1]}\n`;
      }
    }

    formatted += `**Summary**: ${result.excerpt}\n`;

    if (includeRationale && this.index.metadata[result.id]) {
      const metadata = this.index.metadata[result.id];
      if (metadata.headers && metadata.headers.length > 0) {
        formatted += `**Sections**: ${metadata.headers.slice(0, 3).join(', ')}\n`;
      }
    }

    return formatted;
  }

  getRelativePath(fullPath) {
    return path.relative(this.projectRoot, fullPath);
  }

  isIndexStale() {
    if (!this.lastIndexTime) return true;
    
    const hoursSinceIndex = (new Date() - this.lastIndexTime) / (1000 * 60 * 60);
    return hoursSinceIndex > 1; // Rebuild if older than 1 hour
  }

  async updateIndex(filepath, action) {
    // Incremental index updates
    if (action === 'delete') {
      const docIndex = this.index.documents.findIndex(d => d.path === filepath);
      if (docIndex >= 0) {
        const docId = this.index.documents[docIndex].id;
        
        // Remove from documents
        this.index.documents.splice(docIndex, 1);
        
        // Remove from terms
        for (const term in this.index.terms) {
          this.index.terms[term] = this.index.terms[term].filter(
            posting => posting.docId !== docId
          );
        }
        
        // Remove metadata
        delete this.index.metadata[docId];
      }
    } else if (action === 'update' || action === 'create') {
      // Remove old version if exists
      await this.updateIndex(filepath, 'delete');
      
      // Add new version
      const type = this.detectFileType(filepath);
      await this.indexFile(filepath, type);
    }

    await this.saveIndex();
  }

  detectFileType(filepath) {
    if (filepath.includes('Documentation') || filepath.endsWith('.md')) {
      return 'documentation';
    } else if (filepath.includes('.orchestrator/context')) {
      return 'context';
    } else {
      return 'code';
    }
  }
}