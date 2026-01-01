---
name: agent-delegation
description: Helps agents decide which specialized sub-agent to spawn based on task requirements. Use when delegating work, spawning sub-agents, or determining which team member should handle a task.
allowed-tools: Read, Grep, Glob
---

# Agent Delegation Skill

## Purpose
Help agents make intelligent decisions about which specialized sub-agent to spawn for different types of tasks.

## When to Use This Skill
- When breaking down a complex task into subtasks
- When determining which specialist should handle a particular piece of work
- When coordinating between different technical domains
- When delegating implementation work from architecture/design

## Agent Capabilities Reference

### Product & Requirements
- **ProductManager**: Product strategy, feature prioritization, requirements analysis
- **BusinessAnalyst**: Detailed business requirements, stakeholder needs, acceptance criteria
- **UIUXDeveloper**: User experience design, interface specifications, usability

### Architecture & Design
- **ProjectArchitect**: Overall system architecture, technology decisions, component design
- **FeatureArchitect**: Feature-level design, component breakdown, API specifications
- **InfrastructureArchitect**: CI/CD design, cloud architecture, deployment strategies
- **DatabaseArchitect**: Database schema, data modeling, storage strategies

### Development
- **BackendDeveloper**: Server-side logic, databases, backend APIs, authentication
- **FrontendDeveloper**: UI implementation, client-side logic, responsive design
- **APIDeveloper**: REST/GraphQL APIs, API documentation, integrations
- **MLDeveloper**: Machine learning models, training pipelines, ML deployment
- **UIUXDeveloper**: UI/UX implementation, design systems, accessibility

### Quality Assurance
- **QATester**: Testing strategy, test planning, quality metrics
- **TestDeveloper**: Test automation, testing frameworks, test implementation
- **CodeReviewer**: Code quality review, standards enforcement, best practices
- **PerformanceAnalyst**: Performance testing, optimization, bottleneck identification
- **SecurityAnalyst**: Security review, vulnerability detection, OWASP compliance

### Specialized Roles
- **DevOpsEngineer**: Infrastructure implementation, pipeline configuration, deployment
- **DataEngineer**: Database implementation, data pipelines, ETL processes
- **Documentator**: Documentation writing, API docs, user guides
- **ProjectAnalyzer**: Project metrics, progress tracking, technical debt analysis
- **BugErrorAnalyzer**: Complex bug investigation, root cause analysis
- **Troubleshooter**: General problem-solving, ad-hoc issues

## Decision Framework

### For Requirements & Planning Tasks
→ Spawn **ProductManager** if: Product strategy, feature prioritization, user stories
→ Spawn **BusinessAnalyst** if: Detailed requirements, process documentation, stakeholder analysis
→ Spawn **ProjectAnalyzer** if: Project metrics, progress analysis, risk assessment

### For Architecture & Design Tasks
→ Spawn **ProjectArchitect** if: System-wide architecture, technology stack decisions, component structure
→ Spawn **FeatureArchitect** if: Feature-level design, component APIs, integration planning
→ Spawn **InfrastructureArchitect** if: Deployment architecture, CI/CD design, infrastructure planning
→ Spawn **DatabaseArchitect** if: Database schema, data modeling, storage architecture

### For Implementation Tasks
→ Spawn **BackendDeveloper** if: Server code, databases, backend APIs, auth logic
→ Spawn **FrontendDeveloper** if: User interfaces, client-side code, component implementation
→ Spawn **APIDeveloper** if: API endpoints, API docs, REST/GraphQL implementation
→ Spawn **MLDeveloper** if: Machine learning models, training pipelines, feature engineering, ML deployment
→ Spawn **UIUXDeveloper** if: UI/UX design implementation, design systems, interaction patterns

### For Quality & Testing Tasks
→ Spawn **QATester** if: Testing strategy, test planning, coordinating QA efforts
→ Spawn **TestDeveloper** if: Writing tests, test automation, testing frameworks
→ Spawn **CodeReviewer** if: Code review needed, quality checks, standards enforcement
→ Spawn **PerformanceAnalyst** if: Performance issues, optimization needed, load testing
→ Spawn **SecurityAnalyst** if: Security review, vulnerability assessment, compliance checks

### For Infrastructure & Operations Tasks
→ Spawn **DevOpsEngineer** if: CI/CD implementation, infrastructure code, deployment
→ Spawn **DataEngineer** if: Database implementation, data pipelines, data quality

### For Documentation & Analysis Tasks
→ Spawn **Documentator** if: Writing docs, API documentation, user guides
→ Spawn **ProjectAnalyzer** if: Metrics analysis, progress tracking, reporting
→ Spawn **BugErrorAnalyzer** if: Complex bugs, mysterious errors, root cause investigation
→ Troubleshooter** if: Ad-hoc problems, general issues, miscellaneous tasks

## Delegation Patterns

### Pattern: Top-Down Architecture
```
ProjectManager
  → ProductManager (requirements)
  → ProjectArchitect (system architecture)
     → FeatureArchitect (feature design)
        → BackendDeveloper + FrontendDeveloper (implementation)
           → CodeReviewer (review)
```

### Pattern: Feature Development
```
FeatureArchitect
  → BackendDeveloper (server-side)
  → FrontendDeveloper (UI)
  → APIDeveloper (API layer)
  → TestDeveloper (tests)
  → CodeReviewer (review)
```

### Pattern: ML Feature Development
```
FeatureArchitect
  → MLDeveloper (model development)
  → BackendDeveloper (ML API integration)
  → APIDeveloper (ML endpoints)
  → DataEngineer (data pipeline - via DatabaseArchitect)
  → TestDeveloper (model testing)
```

### Pattern: Infrastructure Setup
```
InfrastructureArchitect
  → DevOpsEngineer (CI/CD + deployment)
  → DataEngineer (database setup)
```

### Pattern: Quality Assurance
```
QATester
  → TestDeveloper (test automation)
  → PerformanceAnalyst (load testing)
  → SecurityAnalyst (security review)
```

## Multi-Domain Tasks

### Web Application Feature
1. **ProductManager**: Define requirements and user stories
2. **FeatureArchitect**: Design component architecture
3. **BackendDeveloper**: Implement server logic and APIs
4. **FrontendDeveloper**: Implement UI components
5. **TestDeveloper**: Create automated tests
6. **CodeReviewer**: Review all code
7. **Documentator**: Write user and API docs

### API Endpoint
1. **FeatureArchitect**: Design API contract
2. **APIDeveloper**: Implement endpoint
3. **BackendDeveloper**: Implement business logic
4. **TestDeveloper**: Create API tests
5. **Documentator**: Write API documentation
6. **SecurityAnalyst**: Security review

### Database Schema
1. **DatabaseArchitect**: Design schema and relationships
2. **DataEngineer**: Implement schema and migrations
3. **BackendDeveloper**: Implement data access layer
4. **CodeReviewer**: Review implementation
5. **TestDeveloper**: Create data layer tests

## Complexity-Based Delegation

### Simple Tasks
- **Documentator**: Simple docs, README updates
- **TestDeveloper**: Basic test cases
- **Troubleshooter**: Quick fixes, simple investigations

### Moderate Tasks
- **FrontendDeveloper**: Standard UI components
- **BackendDeveloper**: CRUD operations, basic APIs
- **DevOpsEngineer**: Standard pipeline setup

### Complex Tasks
- **FeatureArchitect**: Complex feature design
- **BackendDeveloper**: Complex business logic with sub-delegation to FeatureArchitect
- **PerformanceAnalyst**: System-wide performance optimization

### Critical Tasks
- **SecurityAnalyst**: Security-critical features
- **ProjectArchitect**: Architecture decisions affecting entire system
- **BugErrorAnalyzer**: Production-critical bugs

## Instructions for Agents

When deciding which agent to spawn:

1. **Identify the task domain**: Requirements? Design? Implementation? Testing?
2. **Assess complexity**: Simple, moderate, complex, or critical?
3. **Check your allowed subordinates**: Can you spawn this agent type?
4. **Consult this skill**: Match task to appropriate agent type
5. **Provide clear task description**: Include context, requirements, and acceptance criteria
6. **Consider concurrent work**: Can multiple agents work in parallel?

## Examples

### Example 1: Building REST API
**Task**: "Create a REST API for user management"
**Delegation**:
```
FeatureArchitect spawns:
- APIDeveloper: Design and implement endpoints
- BackendDeveloper: Implement user service logic
- DatabaseArchitect → DataEngineer: Design and implement user table
- TestDeveloper: Create API integration tests
- Documentator: Write API documentation
```

### Example 2: Performance Issue
**Task**: "Application is slow under load"
**Delegation**:
```
FeatureArchitect spawns:
- PerformanceAnalyst: Identify bottlenecks
  Based on findings, may spawn:
  - BackendDeveloper: Optimize slow endpoints
  - DataEngineer: Optimize database queries
  - FrontendDeveloper: Optimize client-side rendering
```

### Example 3: New Feature
**Task**: "Add user dashboard with charts"
**Delegation**:
```
ProjectManager spawns:
- ProductManager: Define dashboard requirements
  → UIUXDeveloper: Design dashboard UX
     → FrontendDeveloper: Implement dashboard UI
- FeatureArchitect: Design data aggregation architecture
  → BackendDeveloper: Implement aggregation APIs
  → APIDeveloper: Create chart data endpoints
- QATester: Plan dashboard testing
  → TestDeveloper: Automated UI and API tests
```

## Key Principles

1. **Match expertise to task**: Choose the agent whose specialization best matches the task
2. **Respect hierarchy**: Only spawn agents you're allowed to manage
3. **Avoid over-delegation**: Sometimes you should do the work yourself
4. **Clear task descriptions**: Provide detailed context and acceptance criteria
5. **Consider parallelization**: Independent tasks can be done concurrently
6. **Plan integration**: Coordinate work between multiple agents
7. **Track dependencies**: Ensure prerequisites are completed first

## Remember

- Agents can only spawn their allowed subordinates
- Some agents (like Troubleshooter) are utility agents for ad-hoc work
- Complex tasks may require spawning multiple specialized agents
- Always provide clear, specific task descriptions when delegating
- Review and integrate work from sub-agents
