import fs from 'fs/promises';
import path from 'path';
import { glob } from 'glob';

export class DocumentationEngine {
  constructor(projectRoot) {
    this.projectRoot = projectRoot;
    // Try to find documentation directory
    this.docsPath = path.join(projectRoot, 'docs');
    this.fallbackDocsPaths = [
      path.join(projectRoot, 'Documentation'), 
      path.join(projectRoot, 'doc'),
      projectRoot // Look in root as fallback
    ];
    this.contextPath = path.join(projectRoot, '.claude-context');
  }

  async initialize() {
    // Ensure documentation directories exist
    await fs.mkdir(this.docsPath, { recursive: true });
  }

  async updateDocumentation({ changeType, affectedComponents, autoUpdate, createIfMissing }) {
    const updates = [];
    const suggestions = [];

    // Find relevant documentation files
    const relevantDocs = await this.findRelevantDocs(affectedComponents);

    // Generate updates based on change type
    switch (changeType) {
      case 'architecture':
        updates.push(...await this.updateArchitectureDocs(affectedComponents, relevantDocs));
        break;
      case 'implementation':
        updates.push(...await this.updateImplementationDocs(affectedComponents, relevantDocs));
        break;
      case 'fix':
        updates.push(...await this.updateFixDocs(affectedComponents, relevantDocs));
        break;
      case 'feature':
        updates.push(...await this.updateFeatureDocs(affectedComponents, relevantDocs));
        break;
    }

    // Check for missing documentation
    if (createIfMissing) {
      const missing = await this.findMissingDocs(affectedComponents, relevantDocs);
      for (const component of missing) {
        if (autoUpdate) {
          const created = await this.createComponentDoc(component);
          updates.push(created);
        } else {
          suggestions.push(`Create documentation for ${component}`);
        }
      }
    }

    // Apply updates if auto-update is enabled
    if (autoUpdate) {
      for (const update of updates) {
        await this.applyUpdate(update);
      }
    } else {
      // Convert updates to suggestions
      suggestions.push(...updates.map(u => `Update ${u.file}: ${u.summary}`));
    }

    // Update CURRENT_STATUS.md
    await this.updateCurrentStatus(changeType, affectedComponents);

    return {
      updated: autoUpdate ? updates.map(u => u.file) : [],
      suggestions
    };
  }

  async findRelevantDocs(components) {
    const docs = [];
    
    // Search for documentation files
    const files = await glob('**/*.md', { 
      cwd: this.docsPath,
      absolute: true 
    });

    for (const file of files) {
      const content = await fs.readFile(file, 'utf-8');
      
      // Check if file mentions any of the components
      for (const component of components) {
        if (content.toLowerCase().includes(component.toLowerCase())) {
          docs.push({
            path: file,
            component,
            content
          });
          break;
        }
      }
    }

    return docs;
  }

  async findMissingDocs(components, existingDocs) {
    const documented = new Set(existingDocs.map(d => d.component.toLowerCase()));
    return components.filter(c => !documented.has(c.toLowerCase()));
  }

  async createComponentDoc(component) {
    const filename = `${component.replace(/\s+/g, '_')}_DOCUMENTATION.md`;
    const filepath = path.join(this.docsPath, filename);

    const content = `# ${component} Documentation

## Overview
Documentation for ${component} component.

## Architecture
*TODO: Describe the architectural role of ${component}*

## Implementation Details
*TODO: Add implementation details*

## API Reference
*TODO: Document public APIs*

## Usage Examples
*TODO: Add usage examples*

## Dependencies
*TODO: List dependencies*

## Testing
*TODO: Document testing approach*

---
*Generated: ${new Date().toISOString()}*
`;

    return {
      file: filepath,
      content,
      summary: `Created new documentation for ${component}`
    };
  }

  async updateArchitectureDocs(components, docs) {
    const updates = [];
    
    // Update main architecture document
    const archDoc = docs.find(d => d.path.includes('ARCHITECTURE'));
    if (archDoc) {
      updates.push({
        file: archDoc.path,
        content: await this.appendArchitectureUpdate(archDoc.content, components),
        summary: 'Added architectural changes'
      });
    }

    return updates;
  }

  async updateImplementationDocs(components, docs) {
    const updates = [];
    
    for (const doc of docs) {
      if (doc.path.includes('IMPLEMENTATION') || doc.path.includes(doc.component)) {
        updates.push({
          file: doc.path,
          content: await this.appendImplementationUpdate(doc.content, doc.component),
          summary: `Updated implementation details for ${doc.component}`
        });
      }
    }

    return updates;
  }

  async updateFixDocs(components, docs) {
    const updates = [];
    const date = new Date().toISOString().split('T')[0];
    
    // Create or update fix summary
    const fixFile = path.join(this.docsPath, `FIX_${date}_${components[0]}.md`);
    const content = `# Fix: ${components.join(', ')}

## Date
${date}

## Components Affected
${components.map(c => `- ${c}`).join('\n')}

## Problem
*Describe the problem that was fixed*

## Solution
*Describe the solution implemented*

## Testing
*Describe how the fix was tested*

## Impact
*Describe the impact of this fix*
`;

    updates.push({
      file: fixFile,
      content,
      summary: `Documented fix for ${components.join(', ')}`
    });

    return updates;
  }

  async updateFeatureDocs(components, docs) {
    const updates = [];
    
    // Update feature documentation
    for (const component of components) {
      const featureDoc = docs.find(d => 
        d.path.includes('FEATURE') || d.path.includes(component)
      );
      
      if (featureDoc) {
        updates.push({
          file: featureDoc.path,
          content: await this.appendFeatureUpdate(featureDoc.content, component),
          summary: `Updated feature documentation for ${component}`
        });
      }
    }

    return updates;
  }

  async appendArchitectureUpdate(content, components) {
    const section = `

## Recent Architectural Changes

### ${new Date().toISOString().split('T')[0]}

#### Components Updated
${components.map(c => `- ${c}`).join('\n')}

#### Changes
*TODO: Describe architectural changes*

`;

    return content + section;
  }

  async appendImplementationUpdate(content, component) {
    const section = `

## Implementation Updates

### ${new Date().toISOString().split('T')[0]}

Component: ${component}

*TODO: Describe implementation changes*

`;

    return content + section;
  }

  async appendFeatureUpdate(content, component) {
    const section = `

## Feature Updates

### ${new Date().toISOString().split('T')[0]}

Component: ${component}

*TODO: Describe feature additions or changes*

`;

    return content + section;
  }

  async applyUpdate(update) {
    await fs.writeFile(update.file, update.content, 'utf-8');
  }

  async updateCurrentStatus(changeType, components) {
    const statusFile = path.join(this.docsPath, 'CURRENT_STATUS.md');
    let content = '';

    try {
      content = await fs.readFile(statusFile, 'utf-8');
    } catch {
      content = '# Current Status\n\n';
    }

    // Add new status entry
    const entry = `
## ${new Date().toISOString()}

**Change Type**: ${changeType}
**Components**: ${components.join(', ')}
**Status**: Updated

---
`;

    // Insert after header
    const lines = content.split('\n');
    lines.splice(2, 0, entry);

    await fs.writeFile(statusFile, lines.join('\n'), 'utf-8');
  }
}