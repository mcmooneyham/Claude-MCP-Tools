#!/usr/bin/env node

/**
 * Claude Agents MCP Server
 *
 * Hierarchical AI development team using Claude Agent SDK
 * Enables Claude Code to delegate entire projects to specialized agent teams
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from '@modelcontextprotocol/sdk/types.js';
import { AgentOrchestrator } from './lib/AgentOrchestrator.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize MCP server
const server = new Server(
  {
    name: 'claude-agents',
    version: '1.0.0'
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

// Initialize orchestrator
const projectRoot = process.cwd();
const orchestrator = new AgentOrchestrator({
  projectRoot,
  apiKey: process.env.ANTHROPIC_API_KEY
});

// Initialize on startup
await orchestrator.initialize();

// Tool definitions
const TOOLS = [
  {
    name: 'start_project',
    description:
      'Start a development project with the AI agent team. The team will handle everything from planning to implementation to testing. Provide project description and goals.',
    inputSchema: {
      type: 'object',
      properties: {
        projectDescription: {
          type: 'string',
          description:
            'Comprehensive description of the project, features to build, requirements, etc.'
        },
        goals: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of specific project goals and deliverables'
        }
      },
      required: ['projectDescription']
    }
  },
  {
    name: 'get_status',
    description:
      'Get current status of the agent team including active agents, completed tasks, and recent activity',
    inputSchema: {
      type: 'object',
      properties: {
        format: {
          type: 'string',
          enum: ['text', 'json'],
          description: 'Output format (text for human-readable, json for structured data)'
        }
      }
    }
  },
  {
    name: 'get_recent_activity',
    description: 'Get recent activity log from the agent team',
    inputSchema: {
      type: 'object',
      properties: {
        count: {
          type: 'number',
          description: 'Number of recent events to retrieve (default: 50)'
        }
      }
    }
  },
  {
    name: 'emergency_shutdown',
    description:
      'Emergency shutdown of all agents and operations. Use only if something goes wrong.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  }
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS
  };
});

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'start_project': {
        const { projectDescription, goals = [] } = args;

        if (!projectDescription) {
          return {
            content: [
              {
                type: 'text',
                text: 'Error: projectDescription is required'
              }
            ],
            isError: true
          };
        }

        // Start streaming status updates to stderr (visible to Claude Code)
        const statusInterval = setInterval(() => {
          const statusText = orchestrator.getStatusText();
          console.error('\n' + statusText + '\n');
        }, 5000); // Update every 5 seconds

        try {
          // Start the project
          const summary = await orchestrator.startProject(projectDescription, goals);

          // Clear status interval
          clearInterval(statusInterval);

          // Return final summary
          return {
            content: [
              {
                type: 'text',
                text: summary
              }
            ]
          };
        } catch (error) {
          clearInterval(statusInterval);
          throw error;
        }
      }

      case 'get_status': {
        const { format = 'text' } = args;

        if (format === 'json') {
          const status = orchestrator.getStatus();
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify(status, null, 2)
              }
            ]
          };
        } else {
          const statusText = orchestrator.getStatusText();
          return {
            content: [
              {
                type: 'text',
                text: statusText
              }
            ]
          };
        }
      }

      case 'get_recent_activity': {
        const { count = 50 } = args;
        const events = orchestrator.getRecentActivity(count);

        let text = `📝 RECENT ACTIVITY (Last ${count} events):\n\n`;
        for (const event of events) {
          const time = new Date(event.timestamp).toLocaleTimeString();
          text += `[${time}] ${event.message}\n`;
        }

        return {
          content: [
            {
              type: 'text',
              text
            }
          ]
        };
      }

      case 'emergency_shutdown': {
        await orchestrator.shutdown();

        return {
          content: [
            {
              type: 'text',
              text: 'Emergency shutdown completed. All agents stopped and resources released.'
            }
          ]
        };
      }

      default:
        return {
          content: [
            {
              type: 'text',
              text: `Unknown tool: ${name}`
            }
          ],
          isError: true
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: 'text',
          text: `Error executing ${name}: ${error.message}\n\nStack: ${error.stack}`
        }
      ],
      isError: true
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.error('\nReceived SIGINT, shutting down...');
    await orchestrator.shutdown();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.error('\nReceived SIGTERM, shutting down...');
    await orchestrator.shutdown();
    process.exit(0);
  });

  console.error('Claude Agents MCP Server running...');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
