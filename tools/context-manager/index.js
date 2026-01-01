#!/usr/bin/env node
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { ContextManager } from './lib/ContextManager.js';
import { DocumentationEngine } from './lib/DocumentationEngine.js';
import { KnowledgeGraph } from './lib/KnowledgeGraph.js';
import { ContextSearchIndex } from './lib/ContextSearchIndex.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize server
const server = new Server(
  {
    name: 'context-manager',
    version: '2.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Initialize context management components
// Use current working directory as project root
const projectRoot = process.cwd();
const contextManager = new ContextManager(projectRoot);
const docEngine = new DocumentationEngine(projectRoot);
const knowledgeGraph = new KnowledgeGraph(projectRoot);
const searchIndex = new ContextSearchIndex(projectRoot);

// Initialize all components
async function initialize() {
  await contextManager.initialize();
  await docEngine.initialize();
  await knowledgeGraph.initialize();
  await searchIndex.initialize();
}

// Helper function to get the appropriate context manager for a project
function getContextManager(projectName) {
  if (!projectName) {
    return contextManager;
  }
  
  // Create a project-specific context manager with separate storage
  return new ContextManager(projectRoot, projectName);
}

// Set up request handlers
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === 'get_context') {
    try {
      const { area, depth = 'detailed', includeHistory = true, timeRange = 'recent', project } = request.params.arguments || {};
      
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager(project);
      await targetContextManager.initialize();
      
      const context = await targetContextManager.getContext({
        area,
        depth,
        includeHistory,
        timeRange
      });
      
      return {
        content: [
          {
            type: 'text',
            text: context
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error retrieving context: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: preserve_session
  if (request.params.name === 'preserve_session') {
    try {
      const { 
        sessionSummary, 
        keyDecisions = [], 
        unfinishedWork = [], 
        autoDetect = true,
        project
      } = request.params.arguments || {};
      
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager(project);
      await targetContextManager.initialize();
      
      const result = await targetContextManager.preserveSession({
        sessionSummary,
        keyDecisions,
        unfinishedWork,
        autoDetect
      });
      
      return {
        content: [
          {
            type: 'text',
            text: `Session preserved successfully:\n${JSON.stringify(result, null, 2)}`
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error preserving session: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: update_documentation
  if (request.params.name === 'update_documentation') {
    try {
      const {
        changeType,
        affectedComponents = [],
        autoUpdate = true,
        createIfMissing = true
      } = request.params.arguments || {};
      
      const result = await docEngine.updateDocumentation({
        changeType,
        affectedComponents,
        autoUpdate,
        createIfMissing
      });
      
      return {
        content: [
          {
            type: 'text',
            text: `Documentation updated:\n${JSON.stringify(result, null, 2)}`
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error updating documentation: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: find_context
  if (request.params.name === 'find_context') {
    try {
      const {
        query,
        contextType = 'all',
        includeRationale = true
      } = request.params.arguments || {};
      
      const results = await searchIndex.findContext({
        query,
        contextType,
        includeRationale
      });
      
      return {
        content: [
          {
            type: 'text',
            text: results
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error searching context: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: generate_briefing
  if (request.params.name === 'generate_briefing') {
    try {
      const {
        focusArea,
        includeTodos = true,
        includeWarnings = true,
        format = 'concise',
        project
      } = request.params.arguments || {};
      
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager(project);
      await targetContextManager.initialize();
      
      const briefing = await targetContextManager.generateBriefing({
        focusArea,
        includeTodos,
        includeWarnings,
        format
      });
      
      return {
        content: [
          {
            type: 'text',
            text: briefing
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error generating briefing: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: track_decision
  if (request.params.name === 'track_decision') {
    try {
      const {
        decision,
        rationale,
        alternativesConsidered = [],
        impact,
        reversible = true,
        project
      } = request.params.arguments || {};
      
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager(project);
      await targetContextManager.initialize();
      
      const result = await targetContextManager.trackDecision({
        decision,
        rationale,
        alternativesConsidered,
        impact,
        reversible
      });
      
      return {
        content: [
          {
            type: 'text',
            text: `Decision tracked:\n${JSON.stringify(result, null, 2)}`
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error tracking decision: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  // Tool: list_active_sessions
  if (request.params.name === 'list_active_sessions') {
    try {
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager();
      await targetContextManager.initialize();
      
      const sessions = await targetContextManager.listActiveSessions();
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(sessions, null, 2)
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error listing active sessions: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }

  // Tool: context_health
  if (request.params.name === 'context_health') {
    try {
      const {
        checkCompleteness = true,
        checkAccuracy = true,
        checkConflicts = true,
        suggestUpdates = true,
        project
      } = request.params.arguments || {};
      
      // Get the appropriate context manager for this project
      const targetContextManager = getContextManager(project);
      await targetContextManager.initialize();
      
      const health = await targetContextManager.checkHealth({
        checkCompleteness,
        checkAccuracy,
        checkConflicts,
        suggestUpdates
      });
      
      return {
        content: [
          {
            type: 'text',
            text: health
          }
        ]
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error checking context health: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }
  
  return {
    content: [
      {
        type: 'text',
        text: `Unknown tool: ${request.params.name}`
      }
    ],
    isError: true
  };
});

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'get_context',
        description: 'Get comprehensive context for current work area',
        inputSchema: {
          type: 'object',
          properties: {
            area: {
              type: 'string',
              description: 'Specific area of work (e.g., "UI fixes", "agent communication")'
            },
            depth: {
              type: 'string',
              enum: ['summary', 'detailed', 'comprehensive'],
              default: 'detailed',
              description: 'Context depth'
            },
            includeHistory: {
              type: 'boolean',
              default: true,
              description: 'Include historical decisions and rationale'
            },
            timeRange: {
              type: 'string',
              enum: ['recent', 'all', 'custom'],
              default: 'recent',
              description: 'Time range for context'
            },
            project: {
              type: 'string',
              description: 'Specific project name (optional - auto-detected if not provided)'
            }
          }
        }
      },
      {
        name: 'preserve_session',
        description: 'Intelligently preserve current session context',
        inputSchema: {
          type: 'object',
          properties: {
            sessionSummary: {
              type: 'string',
              description: 'Summary of work done in this session'
            },
            keyDecisions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Important decisions made'
            },
            unfinishedWork: {
              type: 'array',
              items: { type: 'string' },
              description: 'Tasks left incomplete'
            },
            autoDetect: {
              type: 'boolean',
              default: true,
              description: 'Automatically detect important changes'
            },
            project: {
              type: 'string',
              description: 'Specific project name (optional - auto-detected if not provided)'
            }
          }
        }
      },
      {
        name: 'update_documentation',
        description: 'Update relevant documentation based on recent changes',
        inputSchema: {
          type: 'object',
          properties: {
            changeType: {
              type: 'string',
              enum: ['architecture', 'implementation', 'fix', 'feature'],
              description: 'Type of change'
            },
            affectedComponents: {
              type: 'array',
              items: { type: 'string' },
              description: 'Components affected by changes'
            },
            autoUpdate: {
              type: 'boolean',
              default: true,
              description: 'Automatically update related docs'
            },
            createIfMissing: {
              type: 'boolean',
              default: true,
              description: 'Create new docs if needed'
            }
          },
          required: ['changeType']
        }
      },
      {
        name: 'find_context',
        description: 'Search project knowledge base for specific context',
        inputSchema: {
          type: 'object',
          properties: {
            query: {
              type: 'string',
              description: 'Search query'
            },
            contextType: {
              type: 'string',
              enum: ['code', 'architecture', 'decisions', 'issues', 'all'],
              default: 'all',
              description: 'Type of context to search'
            },
            includeRationale: {
              type: 'boolean',
              default: true,
              description: 'Include why decisions were made'
            }
          },
          required: ['query']
        }
      },
      {
        name: 'generate_briefing',
        description: 'Generate comprehensive briefing for new Claude session',
        inputSchema: {
          type: 'object',
          properties: {
            focusArea: {
              type: 'string',
              description: 'Specific area to focus on (optional)'
            },
            includeTodos: {
              type: 'boolean',
              default: true,
              description: 'Include pending tasks'
            },
            includeWarnings: {
              type: 'boolean',
              default: true,
              description: 'Include known issues/gotchas'
            },
            format: {
              type: 'string',
              enum: ['concise', 'detailed', 'structured'],
              default: 'concise',
              description: 'Output format'
            },
            project: {
              type: 'string',
              description: 'Specific project name (optional - auto-detected if not provided)'
            }
          }
        }
      },
      {
        name: 'track_decision',
        description: 'Record an architectural decision with rationale',
        inputSchema: {
          type: 'object',
          properties: {
            decision: {
              type: 'string',
              description: 'Description of the decision'
            },
            rationale: {
              type: 'string',
              description: 'Why this decision was made'
            },
            alternativesConsidered: {
              type: 'array',
              items: { type: 'string' },
              description: 'Other options that were considered'
            },
            impact: {
              type: 'string',
              description: 'Expected impact on the system'
            },
            reversible: {
              type: 'boolean',
              default: true,
              description: 'Whether this can be easily reversed'
            },
            project: {
              type: 'string',
              description: 'Specific project name (optional - auto-detected if not provided)'
            }
          },
          required: ['decision', 'rationale']
        }
      },
      {
        name: 'list_active_sessions',
        description: 'List active Claude sessions for this project',
        inputSchema: {
          type: 'object',
          properties: {}
        }
      },
      {
        name: 'context_health',
        description: 'Analyze health of project context and documentation',
        inputSchema: {
          type: 'object',
          properties: {
            checkCompleteness: {
              type: 'boolean',
              default: true,
              description: 'Check for missing documentation'
            },
            checkAccuracy: {
              type: 'boolean',
              default: true,
              description: 'Verify docs match code'
            },
            checkConflicts: {
              type: 'boolean',
              default: true,
              description: 'Find conflicting information'
            },
            suggestUpdates: {
              type: 'boolean',
              default: true,
              description: 'Suggest documentation updates'
            },
            project: {
              type: 'string',
              description: 'Specific project name (optional - auto-detected if not provided)'
            }
          }
        }
      }
    ]
  };
});

// Start server
async function main() {
  try {
    console.error('Initializing Context Manager MCP Server...');
    await initialize();
    
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error('Context Manager MCP Server running on stdio');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

main();