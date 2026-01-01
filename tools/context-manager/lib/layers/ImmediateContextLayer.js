import fs from 'fs/promises';
import path from 'path';

export class ImmediateContextLayer {
  constructor(contextPath) {
    this.layerPath = path.join(contextPath, 'immediate');
    this.currentWorkFile = path.join(this.layerPath, 'current_work.md');
    this.sessionsPath = path.join(this.layerPath, 'sessions');
  }

  async initialize() {
    await fs.mkdir(this.sessionsPath, { recursive: true });
  }

  async getContext(area, timeRange) {
    let context = '';

    // Get current work
    const currentWork = await this.getCurrentWork();
    if (currentWork) {
      context += currentWork;
    }

    // Get recent sessions based on time range
    const sessions = await this.getRecentSessions(timeRange);
    if (sessions.length > 0) {
      context += '\n\n### Recent Sessions\n\n';
      for (const session of sessions) {
        context += `- ${session.summary} (${session.timestamp})\n`;
      }
    }

    return context;
  }

  async getCurrentWork() {
    try {
      return await fs.readFile(this.currentWorkFile, 'utf-8');
    } catch (error) {
      return null;
    }
  }

  async getRecentChanges() {
    const sessions = await this.getRecentSessions('recent');
    return sessions.map(s => ({
      summary: s.summary,
      timestamp: s.timestamp
    }));
  }

  async getRecentSessions(timeRange) {
    try {
      const files = await fs.readdir(this.sessionsPath);
      const sessions = [];

      for (const file of files) {
        if (file.endsWith('.json')) {
          const content = await fs.readFile(
            path.join(this.sessionsPath, file),
            'utf-8'
          );
          const session = JSON.parse(content);
          
          // Filter by time range
          if (this.isInTimeRange(session.timestamp, timeRange)) {
            sessions.push(session);
          }
        }
      }

      return sessions.sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
      );
    } catch (error) {
      return [];
    }
  }

  isInTimeRange(timestamp, range) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffHours = (now - date) / (1000 * 60 * 60);

    switch (range) {
      case 'recent':
        return diffHours <= 48;
      case 'week':
        return diffHours <= 168;
      case 'all':
        return true;
      default:
        return diffHours <= 48;
    }
  }

  async preserveSession(sessionData) {
    const filename = `${sessionData.id}.json`;
    const filepath = path.join(this.sessionsPath, filename);

    await fs.writeFile(
      filepath,
      JSON.stringify(sessionData, null, 2),
      'utf-8'
    );

    // Update current work file
    await this.updateCurrentWork(sessionData);
  }

  async updateCurrentWork(sessionData) {
    let content = `# Current Work Status\n\n`;
    content += `Last Updated: ${sessionData.timestamp}\n\n`;
    
    if (sessionData.summary) {
      content += `## Session Summary\n\n${sessionData.summary}\n\n`;
    }

    if (sessionData.unfinishedWork && sessionData.unfinishedWork.length > 0) {
      content += `## Unfinished Work\n\n`;
      for (const work of sessionData.unfinishedWork) {
        content += `- ${work}\n`;
      }
      content += '\n';
    }

    if (sessionData.keyDecisions && sessionData.keyDecisions.length > 0) {
      content += `## Key Decisions\n\n`;
      for (const decision of sessionData.keyDecisions) {
        content += `- ${decision}\n`;
      }
    }

    await fs.writeFile(this.currentWorkFile, content, 'utf-8');
  }

  async getTodos() {
    const currentWork = await this.getCurrentWork();
    if (!currentWork) return [];

    const todoSection = currentWork.match(/## Unfinished Work\n\n([\s\S]*?)(?=\n## |$)/);
    if (!todoSection) return [];

    const todos = todoSection[1]
      .split('\n')
      .filter(line => line.startsWith('- '))
      .map(line => line.substring(2));

    return todos;
  }
}