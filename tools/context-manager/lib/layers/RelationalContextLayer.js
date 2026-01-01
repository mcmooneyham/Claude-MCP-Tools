import fs from 'fs/promises';
import path from 'path';

export class RelationalContextLayer {
  constructor(contextPath) {
    this.layerPath = path.join(contextPath, 'relationships');
    this.dependenciesFile = path.join(this.layerPath, 'dependencies.json');
    this.graphFile = path.join(this.layerPath, 'component_graph.json');
  }

  async initialize() {
    await fs.mkdir(this.layerPath, { recursive: true });
    
    // Initialize default files if they don't exist
    await this.initializeDefaultFiles();
  }

  async initializeDefaultFiles() {
    // Initialize dependencies file
    try {
      await fs.access(this.dependenciesFile);
    } catch {
      await fs.writeFile(
        this.dependenciesFile,
        JSON.stringify(this.getDefaultDependencies(), null, 2),
        'utf-8'
      );
    }

    // Initialize graph file
    try {
      await fs.access(this.graphFile);
    } catch {
      await fs.writeFile(
        this.graphFile,
        JSON.stringify(this.getDefaultGraph(), null, 2),
        'utf-8'
      );
    }
  }

  getDefaultDependencies() {
    return {
      "OrchestratorEngine": {
        "dependsOn": ["UniversalEventBus", "AgentManager", "WorkflowEngine"],
        "usedBy": ["UI Views", "Tests"]
      },
      "WorkflowEngine": {
        "dependsOn": ["UniversalEventBus", "AgentManager"],
        "usedBy": ["OrchestratorEngine"]
      },
      "BaseAgent": {
        "dependsOn": ["UniversalEventBus", "ClaudeIntegration"],
        "usedBy": ["All Agent Types"]
      },
      "UniversalEventBus": {
        "dependsOn": [],
        "usedBy": ["OrchestratorEngine", "WorkflowEngine", "BaseAgent"]
      },
      "ClaudeIntegration": {
        "dependsOn": [],
        "usedBy": ["BaseAgent"]
      }
    };
  }

  getDefaultGraph() {
    return {
      "nodes": [
        {
          "id": "OrchestratorEngine",
          "type": "engine",
          "name": "Orchestrator Engine",
          "metadata": {
            "stability": "stable",
            "criticality": "high"
          }
        },
        {
          "id": "WorkflowEngine",
          "type": "engine",
          "name": "Workflow Engine",
          "metadata": {
            "stability": "stable",
            "criticality": "high"
          }
        },
        {
          "id": "UniversalEventBus",
          "type": "infrastructure",
          "name": "Universal Event Bus",
          "metadata": {
            "stability": "stable",
            "criticality": "critical"
          }
        },
        {
          "id": "BaseAgent",
          "type": "agent",
          "name": "Base Agent",
          "metadata": {
            "stability": "stable",
            "criticality": "high"
          }
        },
        {
          "id": "ClaudeIntegration",
          "type": "service",
          "name": "Claude Integration",
          "metadata": {
            "stability": "stable",
            "criticality": "high"
          }
        }
      ],
      "edges": [
        {
          "source": "OrchestratorEngine",
          "target": "UniversalEventBus",
          "type": "depends",
          "weight": 1.0
        },
        {
          "source": "OrchestratorEngine",
          "target": "WorkflowEngine",
          "type": "manages",
          "weight": 0.8
        },
        {
          "source": "WorkflowEngine",
          "target": "UniversalEventBus",
          "type": "depends",
          "weight": 1.0
        },
        {
          "source": "BaseAgent",
          "target": "UniversalEventBus",
          "type": "depends",
          "weight": 1.0
        },
        {
          "source": "BaseAgent",
          "target": "ClaudeIntegration",
          "type": "uses",
          "weight": 0.9
        }
      ]
    };
  }

  async getContext(area) {
    let context = '';

    // Get dependencies for the area
    const dependencies = await this.getDependencies();
    if (area && dependencies[area]) {
      context += `### ${area} Dependencies\n\n`;
      context += `**Depends On**: ${dependencies[area].dependsOn.join(', ') || 'None'}\n`;
      context += `**Used By**: ${dependencies[area].usedBy.join(', ') || 'None'}\n\n`;
    }

    // Get related components from graph
    const graph = await this.getGraph();
    const related = this.findRelatedComponents(graph, area);
    if (related.length > 0) {
      context += '### Related Components\n\n';
      for (const component of related) {
        context += `- **${component.name}** (${component.relationship})\n`;
      }
    }

    return context;
  }

  async getDependencies() {
    try {
      const content = await fs.readFile(this.dependenciesFile, 'utf-8');
      return JSON.parse(content);
    } catch {
      return {};
    }
  }

  async getGraph() {
    try {
      const content = await fs.readFile(this.graphFile, 'utf-8');
      return JSON.parse(content);
    } catch {
      return { nodes: [], edges: [] };
    }
  }

  findRelatedComponents(graph, componentName) {
    if (!componentName) return [];

    const related = [];
    const component = graph.nodes.find(n => 
      n.id.toLowerCase() === componentName.toLowerCase() ||
      n.name.toLowerCase().includes(componentName.toLowerCase())
    );

    if (!component) return [];

    // Find direct relationships
    for (const edge of graph.edges) {
      if (edge.source === component.id) {
        const target = graph.nodes.find(n => n.id === edge.target);
        if (target) {
          related.push({
            ...target,
            relationship: edge.type
          });
        }
      } else if (edge.target === component.id) {
        const source = graph.nodes.find(n => n.id === edge.source);
        if (source) {
          related.push({
            ...source,
            relationship: `${edge.type} by`
          });
        }
      }
    }

    return related;
  }

  async updateDependencies(component, dependencies) {
    const current = await this.getDependencies();
    current[component] = dependencies;
    
    await fs.writeFile(
      this.dependenciesFile,
      JSON.stringify(current, null, 2),
      'utf-8'
    );
  }

  async updateGraph(updates) {
    const graph = await this.getGraph();
    
    // Update nodes
    if (updates.nodes) {
      for (const node of updates.nodes) {
        const existing = graph.nodes.findIndex(n => n.id === node.id);
        if (existing >= 0) {
          graph.nodes[existing] = { ...graph.nodes[existing], ...node };
        } else {
          graph.nodes.push(node);
        }
      }
    }

    // Update edges
    if (updates.edges) {
      for (const edge of updates.edges) {
        const existing = graph.edges.findIndex(e => 
          e.source === edge.source && e.target === edge.target
        );
        if (existing >= 0) {
          graph.edges[existing] = { ...graph.edges[existing], ...edge };
        } else {
          graph.edges.push(edge);
        }
      }
    }

    await fs.writeFile(
      this.graphFile,
      JSON.stringify(graph, null, 2),
      'utf-8'
    );
  }
}