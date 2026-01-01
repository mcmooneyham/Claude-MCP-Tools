import fs from 'fs/promises';
import path from 'path';

export class HistoricalContextLayer {
  constructor(contextPath) {
    this.layerPath = path.join(contextPath, 'historical');
    this.decisionsPath = path.join(this.layerPath, 'decisions');
    this.fixesPath = path.join(this.layerPath, 'fixes');
    this.evolutionFile = path.join(this.layerPath, 'evolution.md');
  }

  async initialize() {
    await fs.mkdir(this.decisionsPath, { recursive: true });
    await fs.mkdir(this.fixesPath, { recursive: true });
  }

  async getContext(area, timeRange) {
    let context = '';

    // Get relevant decisions
    const decisions = await this.getDecisions(area, timeRange);
    if (decisions.length > 0) {
      context += '### Historical Decisions\n\n';
      for (const decision of decisions) {
        context += `#### ${decision.decision}\n`;
        context += `- **Date**: ${decision.timestamp}\n`;
        context += `- **Rationale**: ${decision.rationale}\n`;
        if (decision.impact) {
          context += `- **Impact**: ${decision.impact}\n`;
        }
        context += '\n';
      }
    }

    // Get relevant fixes
    const fixes = await this.getFixes(area, timeRange);
    if (fixes.length > 0) {
      context += '### Historical Fixes\n\n';
      for (const fix of fixes) {
        context += `- ${fix.summary} (${fix.date})\n`;
      }
    }

    return context;
  }

  async getDecisions(area, timeRange) {
    try {
      const files = await fs.readdir(this.decisionsPath);
      const decisions = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          const content = await fs.readFile(
            path.join(this.decisionsPath, file),
            'utf-8'
          );
          const decision = JSON.parse(content);

          // Filter by area and time
          if (this.matchesArea(decision, area) && 
              this.isInTimeRange(decision.timestamp, timeRange)) {
            decisions.push(decision);
          }
        }
      }

      return decisions.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      );
    } catch {
      return [];
    }
  }

  async getFixes(area, timeRange) {
    try {
      const files = await fs.readdir(this.fixesPath);
      const fixes = [];

      for (const file of files) {
        if (file.endsWith('.md')) {
          const content = await fs.readFile(
            path.join(this.fixesPath, file),
            'utf-8'
          );
          
          // Extract metadata from file
          const metadata = this.extractFixMetadata(content, file);
          
          if (this.matchesArea(metadata, area) && 
              this.isInTimeRange(metadata.date, timeRange)) {
            fixes.push(metadata);
          }
        }
      }

      return fixes;
    } catch {
      return [];
    }
  }

  matchesArea(item, area) {
    if (!area) return true;
    
    const areaLower = area.toLowerCase();
    const searchFields = [
      item.decision,
      item.summary,
      item.components?.join(' '),
      item.tags?.join(' ')
    ].filter(Boolean).join(' ').toLowerCase();

    return searchFields.includes(areaLower);
  }

  isInTimeRange(timestamp, range) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = (now - date) / (1000 * 60 * 60 * 24);

    switch (range) {
      case 'recent':
        return diffDays <= 7;
      case 'month':
        return diffDays <= 30;
      case 'all':
        return true;
      default:
        return diffDays <= 7;
    }
  }

  extractFixMetadata(content, filename) {
    // Extract summary from first heading
    const summaryMatch = content.match(/^#\s+(.+)$/m);
    const summary = summaryMatch ? summaryMatch[1] : filename;

    // Extract date from filename or content
    const dateMatch = filename.match(/(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch ? dateMatch[1] : new Date().toISOString().split('T')[0];

    return { summary, date, filename };
  }

  async trackDecision(decisionData) {
    const filename = `${decisionData.id}.json`;
    const filepath = path.join(this.decisionsPath, filename);

    await fs.writeFile(
      filepath,
      JSON.stringify(decisionData, null, 2),
      'utf-8'
    );

    // Also update evolution timeline
    await this.updateEvolution(decisionData);
  }

  async updateEvolution(decisionData) {
    let content = '';
    
    try {
      content = await fs.readFile(this.evolutionFile, 'utf-8');
    } catch {
      content = '# Orchestrator Evolution Timeline\n\n';
    }

    // Add new entry at the top
    const entry = `\n## ${decisionData.timestamp.split('T')[0]} - ${decisionData.decision}\n\n`;
    const lines = content.split('\n');
    lines.splice(2, 0, entry);
    
    await fs.writeFile(this.evolutionFile, lines.join('\n'), 'utf-8');
  }

  async recordFix(fixData) {
    const date = new Date().toISOString().split('T')[0];
    const filename = `${date}_${fixData.title.toLowerCase().replace(/\s+/g, '_')}.md`;
    const filepath = path.join(this.fixesPath, filename);

    let content = `# ${fixData.title}\n\n`;
    content += `**Date**: ${date}\n`;
    content += `**Components**: ${fixData.components.join(', ')}\n\n`;
    content += `## Problem\n\n${fixData.problem}\n\n`;
    content += `## Solution\n\n${fixData.solution}\n\n`;
    
    if (fixData.impact) {
      content += `## Impact\n\n${fixData.impact}\n\n`;
    }

    await fs.writeFile(filepath, content, 'utf-8');
  }
}