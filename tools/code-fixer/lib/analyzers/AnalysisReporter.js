import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export class AnalysisReporter {
  async generate(data) {
    const timestamp = new Date().toISOString();
    const reportName = `${data.target.replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;
    
    const report = {
      timestamp,
      version: '2.0',
      summary: {
        target: data.target,
        languages: data.languages,
        buildSystem: data.buildSystem,
        totalIssues: data.issues.length,
        issuesBySeverity: this.groupBySeverity(data.issues),
        issuesByType: this.groupByType(data.issues),
        solutionsApplied: data.solutions.length,
        revisionCount: data.revisionCount
      },
      issues: data.issues.map(issue => ({
        ...issue,
        file: this.relativePath(issue.file)
      })),
      solutions: data.solutions.map(s => ({
        type: s.type,
        title: s.title,
        issuesFixed: s.issues.length,
        files: [...new Set(s.issues.map(i => this.relativePath(i.file)))]
      })),
      metadata: {
        platform: process.platform,
        nodeVersion: process.version,
        cwd: process.cwd()
      }
    };
    
    // Save report
    const reportDir = join(process.cwd(), '.code-fixer-reports');
    await mkdir(reportDir, { recursive: true });
    
    const reportPath = join(reportDir, `${reportName}.json`);
    await writeFile(reportPath, JSON.stringify(report, null, 2));
    
    // Also generate markdown summary
    const markdownPath = join(reportDir, `${reportName}.md`);
    await writeFile(markdownPath, this.generateMarkdown(report));
    
    return {
      path: reportPath,
      markdownPath,
      report
    };
  }

  generateMarkdown(report) {
    let md = `# Code Fix Report\n\n`;
    md += `**Generated**: ${new Date(report.timestamp).toLocaleString()}\n\n`;
    
    md += `## Summary\n\n`;
    md += `- **Target**: ${report.summary.target}\n`;
    md += `- **Languages**: ${report.summary.languages.join(', ')}\n`;
    md += `- **Build System**: ${report.summary.buildSystem}\n`;
    md += `- **Total Issues**: ${report.summary.totalIssues}\n`;
    md += `- **Solutions Applied**: ${report.summary.solutionsApplied}\n`;
    md += `- **Revisions**: ${report.summary.revisionCount}\n\n`;
    
    md += `## Issues by Severity\n\n`;
    for (const [severity, count] of Object.entries(report.summary.issuesBySeverity)) {
      const emoji = {
        critical: '🔴',
        high: '🟠',
        medium: '🟡',
        low: '🔵'
      }[severity] || '⚪';
      md += `- ${emoji} **${severity}**: ${count}\n`;
    }
    
    md += `\n## Issues by Type\n\n`;
    const sortedTypes = Object.entries(report.summary.issuesByType)
      .sort(([, a], [, b]) => b - a);
    
    for (const [type, count] of sortedTypes) {
      md += `- **${type}**: ${count}\n`;
    }
    
    if (report.solutions.length > 0) {
      md += `\n## Solutions Applied\n\n`;
      for (const solution of report.solutions) {
        md += `### ${solution.title}\n`;
        md += `- Fixed ${solution.issuesFixed} issues\n`;
        md += `- Files modified: ${solution.files.length}\n`;
        if (solution.files.length <= 5) {
          for (const file of solution.files) {
            md += `  - ${file}\n`;
          }
        }
        md += '\n';
      }
    }
    
    md += `\n## Detailed Issues\n\n`;
    
    // Group issues by file
    const byFile = {};
    for (const issue of report.issues) {
      if (!byFile[issue.file]) {
        byFile[issue.file] = [];
      }
      byFile[issue.file].push(issue);
    }
    
    // Show up to 10 files
    const files = Object.keys(byFile).slice(0, 10);
    for (const file of files) {
      md += `### ${file}\n\n`;
      for (const issue of byFile[file]) {
        const severity = {
          critical: '🔴',
          high: '🟠',
          medium: '🟡',
          low: '🔵'
        }[issue.severity] || '⚪';
        
        md += `- ${severity} Line ${issue.line || '?'}: ${issue.message}\n`;
        if (issue.snippet) {
          md += `  \`\`\`\n  ${issue.snippet.trim()}\n  \`\`\`\n`;
        }
      }
      md += '\n';
    }
    
    if (Object.keys(byFile).length > 10) {
      md += `\n... and ${Object.keys(byFile).length - 10} more files\n`;
    }
    
    return md;
  }

  groupBySeverity(issues) {
    return issues.reduce((acc, issue) => {
      acc[issue.severity] = (acc[issue.severity] || 0) + 1;
      return acc;
    }, {});
  }

  groupByType(issues) {
    return issues.reduce((acc, issue) => {
      acc[issue.type] = (acc[issue.type] || 0) + 1;
      return acc;
    }, {});
  }

  relativePath(filePath) {
    const cwd = process.cwd();
    if (filePath.startsWith(cwd)) {
      return filePath.substring(cwd.length + 1);
    }
    return filePath;
  }
}