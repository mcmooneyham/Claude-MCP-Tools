import fs from 'fs/promises';
import path from 'path';

export class KnowledgeGraph {
  constructor(projectRoot) {
    this.projectRoot = projectRoot;
    this.graphPath = path.join(projectRoot, '.claude-context', 'relationships');
    this.graphFile = path.join(this.graphPath, 'knowledge_graph.json');
  }

  async initialize() {
    await fs.mkdir(this.graphPath, { recursive: true });
    
    // Initialize graph if it doesn't exist
    try {
      await fs.access(this.graphFile);
    } catch {
      await this.createDefaultGraph();
    }
  }

  async createDefaultGraph() {
    const graph = {
      version: '1.0',
      lastUpdated: new Date().toISOString(),
      nodes: this.getDefaultNodes(),
      edges: this.getDefaultEdges(),
      metadata: {
        totalNodes: 0,
        totalEdges: 0,
        lastAnalysis: null
      }
    };

    await this.saveGraph(graph);
  }

  getDefaultNodes() {
    return [
      // Core System
      { id: 'system', type: 'category', label: 'System Architecture' },
      { id: 'orchestrator_engine', type: 'component', label: 'OrchestratorEngine', parent: 'system' },
      { id: 'workflow_engine', type: 'component', label: 'WorkflowEngine', parent: 'system' },
      { id: 'event_bus', type: 'component', label: 'UniversalEventBus', parent: 'system' },
      
      // Agents
      { id: 'agents', type: 'category', label: 'Agent System' },
      { id: 'base_agent', type: 'component', label: 'BaseAgent', parent: 'agents' },
      { id: 'project_manager', type: 'agent', label: 'ProjectManager', parent: 'agents' },
      { id: 'project_architect', type: 'agent', label: 'ProjectArchitect', parent: 'agents' },
      { id: 'feature_developer', type: 'agent', label: 'FeatureDeveloper', parent: 'agents' },
      
      // Services
      { id: 'services', type: 'category', label: 'Services' },
      { id: 'claude_integration', type: 'service', label: 'ClaudeIntegration', parent: 'services' },
      { id: 'file_system', type: 'service', label: 'FileSystem', parent: 'services' },
      
      // UI
      { id: 'ui', type: 'category', label: 'User Interface' },
      { id: 'dashboard', type: 'ui', label: 'Dashboard', parent: 'ui' },
      { id: 'agents_view', type: 'ui', label: 'AgentsView', parent: 'ui' },
      { id: 'workflow_view', type: 'ui', label: 'WorkflowView', parent: 'ui' }
    ];
  }

  getDefaultEdges() {
    return [
      // System dependencies
      { source: 'orchestrator_engine', target: 'workflow_engine', type: 'manages', weight: 1.0 },
      { source: 'orchestrator_engine', target: 'event_bus', type: 'uses', weight: 1.0 },
      { source: 'workflow_engine', target: 'event_bus', type: 'uses', weight: 1.0 },
      { source: 'workflow_engine', target: 'project_manager', type: 'delegates_to', weight: 0.9 },
      
      // Agent relationships
      { source: 'base_agent', target: 'event_bus', type: 'uses', weight: 1.0 },
      { source: 'base_agent', target: 'claude_integration', type: 'uses', weight: 0.9 },
      { source: 'project_manager', target: 'base_agent', type: 'extends', weight: 1.0 },
      { source: 'project_architect', target: 'base_agent', type: 'extends', weight: 1.0 },
      { source: 'feature_developer', target: 'base_agent', type: 'extends', weight: 1.0 },
      { source: 'project_manager', target: 'project_architect', type: 'can_spawn', weight: 0.8 },
      { source: 'project_architect', target: 'feature_developer', type: 'can_spawn', weight: 0.8 },
      
      // UI dependencies
      { source: 'dashboard', target: 'orchestrator_engine', type: 'observes', weight: 0.9 },
      { source: 'agents_view', target: 'orchestrator_engine', type: 'observes', weight: 0.9 },
      { source: 'workflow_view', target: 'workflow_engine', type: 'observes', weight: 0.9 }
    ];
  }

  async getGraph() {
    try {
      const content = await fs.readFile(this.graphFile, 'utf-8');
      return JSON.parse(content);
    } catch {
      await this.createDefaultGraph();
      return await this.getGraph();
    }
  }

  async saveGraph(graph) {
    // Update metadata
    graph.metadata.totalNodes = graph.nodes.length;
    graph.metadata.totalEdges = graph.edges.length;
    graph.lastUpdated = new Date().toISOString();

    await fs.writeFile(
      this.graphFile,
      JSON.stringify(graph, null, 2),
      'utf-8'
    );
  }

  async addNode(node) {
    const graph = await this.getGraph();
    
    // Check if node already exists
    const existing = graph.nodes.find(n => n.id === node.id);
    if (existing) {
      // Update existing node
      Object.assign(existing, node);
    } else {
      graph.nodes.push(node);
    }

    await this.saveGraph(graph);
  }

  async addEdge(edge) {
    const graph = await this.getGraph();
    
    // Check if edge already exists
    const existing = graph.edges.find(e => 
      e.source === edge.source && e.target === edge.target && e.type === edge.type
    );
    
    if (existing) {
      // Update weight if provided
      if (edge.weight !== undefined) {
        existing.weight = edge.weight;
      }
    } else {
      graph.edges.push({
        ...edge,
        weight: edge.weight || 0.5
      });
    }

    await this.saveGraph(graph);
  }

  async findPath(fromId, toId) {
    const graph = await this.getGraph();
    
    // Simple BFS pathfinding
    const queue = [[fromId]];
    const visited = new Set();
    
    while (queue.length > 0) {
      const path = queue.shift();
      const current = path[path.length - 1];
      
      if (current === toId) {
        return path;
      }
      
      if (visited.has(current)) continue;
      visited.add(current);
      
      // Find all neighbors
      const neighbors = graph.edges
        .filter(e => e.source === current)
        .map(e => e.target);
      
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          queue.push([...path, neighbor]);
        }
      }
    }
    
    return null; // No path found
  }

  async getRelatedNodes(nodeId, depth = 1) {
    const graph = await this.getGraph();
    const related = new Set();
    const toExplore = [[nodeId, 0]];
    const explored = new Set();
    
    while (toExplore.length > 0) {
      const [current, currentDepth] = toExplore.shift();
      
      if (explored.has(current) || currentDepth > depth) continue;
      explored.add(current);
      
      if (current !== nodeId) {
        related.add(current);
      }
      
      // Find all connected nodes
      const connections = graph.edges.filter(e => 
        e.source === current || e.target === current
      );
      
      for (const edge of connections) {
        const next = edge.source === current ? edge.target : edge.source;
        if (!explored.has(next) && currentDepth < depth) {
          toExplore.push([next, currentDepth + 1]);
        }
      }
    }
    
    // Convert to nodes with details
    return Array.from(related).map(id => 
      graph.nodes.find(n => n.id === id)
    ).filter(Boolean);
  }

  async analyzeImpact(nodeId) {
    const graph = await this.getGraph();
    const impact = {
      direct: [],
      indirect: [],
      severity: 'low'
    };
    
    // Find direct dependencies
    const directEdges = graph.edges.filter(e => e.target === nodeId);
    impact.direct = directEdges.map(e => ({
      node: graph.nodes.find(n => n.id === e.source),
      relationship: e.type,
      weight: e.weight
    }));
    
    // Find indirect dependencies (2 levels deep)
    for (const direct of impact.direct) {
      const indirectEdges = graph.edges.filter(e => e.target === direct.node.id);
      for (const edge of indirectEdges) {
        const node = graph.nodes.find(n => n.id === edge.source);
        if (node && !impact.direct.find(d => d.node.id === node.id)) {
          impact.indirect.push({
            node,
            relationship: `${edge.type} -> ${direct.relationship}`,
            weight: edge.weight * direct.weight
          });
        }
      }
    }
    
    // Calculate severity
    const totalImpact = impact.direct.length + impact.indirect.length * 0.5;
    if (totalImpact > 10) impact.severity = 'critical';
    else if (totalImpact > 5) impact.severity = 'high';
    else if (totalImpact > 2) impact.severity = 'medium';
    
    return impact;
  }

  async generateMermaidDiagram(focusNode = null) {
    const graph = await this.getGraph();
    let mermaid = 'graph TB\n';
    
    // Add nodes
    for (const node of graph.nodes) {
      const style = this.getNodeStyle(node.type);
      mermaid += `    ${node.id}["${node.label}"]${style}\n`;
    }
    
    mermaid += '\n';
    
    // Add edges
    for (const edge of graph.edges) {
      const arrow = this.getEdgeArrow(edge.type);
      const label = edge.type.replace(/_/g, ' ');
      mermaid += `    ${edge.source} ${arrow}|${label}| ${edge.target}\n`;
    }
    
    // Add focus styling if provided
    if (focusNode) {
      const related = await this.getRelatedNodes(focusNode, 2);
      mermaid += '\n    %% Highlight focus area\n';
      mermaid += `    style ${focusNode} fill:#ff9999,stroke:#ff0000,stroke-width:4px\n`;
      for (const node of related) {
        mermaid += `    style ${node.id} fill:#ffcccc\n`;
      }
    }
    
    return mermaid;
  }

  getNodeStyle(type) {
    switch (type) {
      case 'category': return ':::category';
      case 'component': return ':::component';
      case 'agent': return ':::agent';
      case 'service': return ':::service';
      case 'ui': return ':::ui';
      default: return '';
    }
  }

  getEdgeArrow(type) {
    switch (type) {
      case 'extends': return '-->';
      case 'uses': return '-->';
      case 'manages': return '==>';
      case 'delegates_to': return '-..->';
      case 'can_spawn': return '-.->';
      case 'observes': return '-..->';
      default: return '-->';
    }
  }
}