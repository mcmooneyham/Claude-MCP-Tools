#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { CodeFixerEngine } from './lib/CodeFixerEngine.js';
import { registerTools } from './lib/tools.js';

// Create server
const server = new Server(
  {
    name: 'code-fixer',
    version: '2.0.0',
    description: 'Universal code analysis and fixing tool for any project'
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Initialize engine with current working directory
const engine = new CodeFixerEngine(process.cwd());

// Register all tools with the server
registerTools(server, engine);

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Code-Fixer MCP server running (v2.0.0)');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});