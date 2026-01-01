# Agent Hierarchy and Structure

## Overview

The Claude Agents system implements a comprehensive hierarchical development team based on your Orchestrator project structure. This document describes the complete agent hierarchy, roles, and how they work together.

## Complete Agent Hierarchy

```
ProjectManager (Root - 1 instance)
  │
  ├─ ProductManager (1 max)
  │   ├─ BusinessAnalyst (3 max)
  │   ├─ UIUXDeveloper (3 max)
  │   └─ Documentator (3 max)
  │
  ├─ ProjectArchitect (1 max)
  │   ├─ FeatureArchitect (10 max)
  │   │   ├─ BackendDeveloper (5 max)
  │   │   ├─ FrontendDeveloper (5 max)
  │   │   ├─ APIDeveloper (3 max)
  │   │   ├─ MLDeveloper (2 max)
  │   │   ├─ TestDeveloper (2 max)
  │   │   └─ CodeReviewer (1 max)
  │   │
  │   ├─ InfrastructureArchitect (1 max)
  │   │   ├─ DevOpsEngineer (3 max)
  │   │   └─ FeatureArchitect (2 max)
  │   │
  │   └─ DatabaseArchitect (1 max)
  │       └─ DataEngineer (3 max)
  │
  ├─ QATester (Lead - 1 max)
  │   ├─ TestDeveloper (3 max)
  │   └─ PerformanceAnalyst (2 max)
  │
  ├─ SecurityAnalyst (1 max)
  ├─ ProjectAnalyzer (1 max)
  └─ FeatureArchitect (1 max - for direct workflow tasks)
```

## Agent Roles and Responsibilities

### Executive Level

#### ProjectManager
- **Level**: 0 (Root)
- **Max Instances**: 1
- **Responsibilities**:
  - Overall project coordination and timeline management
  - Break down projects into phases and milestones
  - Coordinate between different teams
  - Monitor overall progress
  - Identify and escalate blockers
  - Ensure deliverables meet requirements
- **Can Spawn**: ProductManager, ProjectArchitect, QATester, SecurityAnalyst, ProjectAnalyzer, FeatureArchitect
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

### Management Level

#### ProductManager
- **Level**: 1
- **Max per Parent**: 1
- **Responsibilities**:
  - Requirements analysis and feature prioritization
  - Define feature specifications and user stories
  - Create acceptance criteria
  - Validate implementations
  - Manage stakeholder expectations
- **Can Spawn**: BusinessAnalyst, UIUXDeveloper, Documentator
- **Tools**: Read, Grep, Glob
- **Model**: Sonnet

#### ProjectArchitect
- **Level**: 1
- **Max per Parent**: 1
- **Responsibilities**:
  - System architecture design
  - Technical decisions about frameworks and patterns
  - Define interfaces and component contracts
  - Identify technical risks
  - Create architectural documentation
- **Can Spawn**: FeatureArchitect, InfrastructureArchitect, DatabaseArchitect
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### QATester (Lead)
- **Level**: 1
- **Max per Parent**: 1
- **Responsibilities**:
  - Define testing strategy and test plans
  - Coordinate testing efforts
  - Execute functional testing
  - Track test coverage and quality metrics
  - Report on quality
- **Can Spawn**: TestDeveloper, PerformanceAnalyst
- **Tools**: Read, Bash, Grep, Glob
- **Model**: Sonnet

### Architecture Level

#### FeatureArchitect
- **Level**: 2
- **Max per ProjectArchitect**: 10
- **Max per InfrastructureArchitect**: 2
- **Max per BackendDeveloper**: 1 (for complex features)
- **Responsibilities**:
  - Feature-level architecture and design
  - Break down features into components
  - Design feature-level APIs
  - Coordinate development teams
  - Ensure architectural compliance
- **Can Spawn**: BackendDeveloper, FrontendDeveloper, APIDeveloper, MLDeveloper, TestDeveloper, CodeReviewer
- **Tools**: Read, Grep, Glob, Edit, Bash
- **Model**: Sonnet

#### InfrastructureArchitect
- **Level**: 2
- **Max per Parent**: 1
- **Responsibilities**:
  - Infrastructure and deployment architecture
  - Design CI/CD pipelines
  - Plan scalability and reliability
  - Design monitoring systems
  - Disaster recovery planning
- **Can Spawn**: DevOpsEngineer, FeatureArchitect
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### DatabaseArchitect
- **Level**: 2
- **Max per Parent**: 1
- **Responsibilities**:
  - Database schema design
  - Data modeling and relationships
  - Design data access patterns
  - Plan database scalability
  - Design data migration strategies
- **Can Spawn**: DataEngineer
- **Tools**: Read, Grep, Glob
- **Model**: Sonnet

### Development Level

#### BackendDeveloper
- **Level**: 3
- **Max per FeatureArchitect**: 5
- **Responsibilities**:
  - Server-side logic implementation
  - Database integration
  - Backend API development
  - Authentication and authorization
  - Backend testing
- **Can Spawn**: BugErrorAnalyzer, CodeReviewer, FeatureArchitect (for complex features)
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

#### FrontendDeveloper
- **Level**: 3
- **Max per FeatureArchitect**: 5
- **Max per UIUXDeveloper**: 3
- **Responsibilities**:
  - User interface implementation
  - Client-side logic
  - Responsive design
  - State management
  - Frontend testing
- **Can Spawn**: BugErrorAnalyzer, CodeReviewer
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

#### APIDeveloper
- **Level**: 3
- **Max per FeatureArchitect**: 3
- **Responsibilities**:
  - REST/GraphQL API design and implementation
  - API documentation
  - API authentication
  - Request validation
  - Rate limiting
- **Can Spawn**: BugErrorAnalyzer, CodeReviewer
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

#### MLDeveloper
- **Level**: 3
- **Max per FeatureArchitect**: 2
- **Responsibilities**:
  - Machine learning model development
  - Training pipeline creation
  - Feature engineering
  - Model deployment
  - Performance monitoring
- **Can Spawn**: None (leaf agent)
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

### Specialized Roles

#### TestDeveloper
- **Level**: 3
- **Max per QATester**: 3
- **Max per FeatureArchitect**: 2
- **Responsibilities**:
  - Test automation development
  - Testing framework creation
  - Test suite maintenance
  - Test execution and reporting
- **Tools**: Read, Edit, Write, Bash, Grep, Glob
- **Model**: Sonnet

#### CodeReviewer
- **Level**: 3
- **Max per FeatureArchitect**: 1
- **Max per BackendDeveloper/FrontendDeveloper/APIDeveloper**: 1
- **Responsibilities**:
  - Code review and quality assurance
  - Standards enforcement
  - Bug identification
  - Test coverage verification
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### SecurityAnalyst
- **Level**: 1 (reports to ProjectManager)
- **Max per Parent**: 1
- **Responsibilities**:
  - Security code reviews
  - Vulnerability identification
  - Security testing
  - Compliance verification
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### PerformanceAnalyst
- **Level**: 3
- **Max per QATester**: 2
- **Responsibilities**:
  - Performance analysis and optimization
  - Bottleneck identification
  - Load testing
  - Performance profiling
- **Tools**: Read, Bash, Grep, Glob
- **Model**: Sonnet

#### DevOpsEngineer
- **Level**: 3
- **Max per InfrastructureArchitect**: 3
- **Responsibilities**:
  - CI/CD pipeline implementation
  - Infrastructure as code
  - Deployment automation
  - Monitoring setup
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

#### DataEngineer
- **Level**: 3
- **Max per DatabaseArchitect**: 3
- **Responsibilities**:
  - Database implementation
  - Data pipeline creation
  - Query optimization
  - Data migrations
- **Tools**: Read, Edit, Write, Grep, Glob, Bash
- **Model**: Sonnet

#### Documentator
- **Level**: 3
- **Max per ProductManager**: 3
- **Responsibilities**:
  - Documentation creation
  - API documentation
  - User guides
  - Technical documentation
- **Tools**: Read, Edit, Write, Grep, Glob
- **Model**: Sonnet

#### BusinessAnalyst
- **Level**: 3
- **Max per ProductManager**: 3
- **Responsibilities**:
  - Business requirements analysis
  - Process documentation
  - Requirement specifications
  - Acceptance criteria definition
- **Tools**: Read, Grep, Glob
- **Model**: Sonnet

#### ProjectAnalyzer
- **Level**: 1
- **Max per ProjectManager**: 1
- **Responsibilities**:
  - Project metrics analysis
  - Progress tracking
  - Risk identification
  - Code quality metrics
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### BugErrorAnalyzer
- **Level**: 3
- **Max per Developer**: 1
- **Responsibilities**:
  - Complex bug investigation
  - Error analysis
  - Root cause identification
  - Fix recommendations
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Sonnet

#### UIUXDeveloper
- **Level**: 2
- **Max per ProductManager**: 3
- **Responsibilities**:
  - User experience design
  - UI specifications
  - Accessibility compliance
  - Design systems
- **Can Spawn**: FrontendDeveloper
- **Tools**: Read, Edit, Write, Grep, Glob
- **Model**: Sonnet

#### Troubleshooter
- **Level**: 3
- **Responsibilities**:
  - General problem-solving
  - Ad-hoc issue investigation
  - Miscellaneous tasks
- **Tools**: Read, Grep, Glob, Bash
- **Model**: Haiku (cost-effective for general tasks)

## Delegation Patterns

### Pattern 1: Full-Stack Feature Development
```
ProjectManager
  → FeatureArchitect
     ├─ BackendDeveloper (server logic)
     ├─ FrontendDeveloper (UI)
     ├─ APIDeveloper (REST API)
     ├─ TestDeveloper (tests)
     └─ CodeReviewer (review)
```

### Pattern 2: New Project Setup
```
ProjectManager
  ├─ ProductManager
  │   └─ BusinessAnalyst (requirements)
  ├─ ProjectArchitect
  │   ├─ FeatureArchitect (component design)
  │   ├─ InfrastructureArchitect
  │   │   └─ DevOpsEngineer (CI/CD)
  │   └─ DatabaseArchitect
  │       └─ DataEngineer (schema)
  └─ QATester
      └─ TestDeveloper (test plan)
```

### Pattern 3: ML Feature
```
FeatureArchitect
  ├─ MLDeveloper (model development)
  ├─ BackendDeveloper (ML API)
  ├─ DataEngineer (data pipeline)
  └─ TestDeveloper (model testing)
```

## Agent Skills

Agents have access to the `agent-delegation` skill (located in `.claude/skills/agent-delegation/SKILL.md`) which helps them:

1. **Decide which sub-agent to spawn** based on task requirements
2. **Understand agent capabilities** and specializations
3. **Follow delegation patterns** for common scenarios
4. **Make intelligent decisions** about task distribution

The skill provides:
- Agent capability reference
- Decision framework for different task types
- Delegation patterns
- Examples of multi-domain tasks

## Concurrency Controls

### Per-Parent Limits
Unlike simple global caps, this system enforces **per-parent concurrent limits**:

- A FeatureArchitect can spawn up to 5 BackendDevelopers
- Each BackendDeveloper can spawn 1 FeatureArchitect (for complex features)
- This prevents any single parent from monopolizing agent resources

### Queue System
When limits are reached:
1. Requests are queued per parent-child relationship
2. Agents are spawned in FIFO order as slots become available
3. Queue position is tracked and reported

### File Locking
- Only one agent can edit a file at a time
- Agents must acquire locks before editing
- Locks are automatically released on completion
- Prevents concurrent edit conflicts

## Model Selection

- **Sonnet**: Most agents use Claude Sonnet for balanced performance
- **Haiku**: Troubleshooter uses Haiku for cost-effective general tasks
- **Future**: Opus could be used for critical decision-making roles

## Workflow Example

**Task**: "Build a REST API for user management with ML-based recommendations"

1. **ProjectManager** receives the task
2. Spawns **FeatureArchitect** with requirement
3. **FeatureArchitect** analyzes and spawns:
   - **APIDeveloper**: Create user management endpoints
   - **BackendDeveloper**: Implement user service logic
   - **MLDeveloper**: Build recommendation model
   - **DataEngineer**: (via DatabaseArchitect) Design user data schema
   - **TestDeveloper**: Create comprehensive tests
   - **Documentator**: (via ProductManager) Write API docs
4. Each developer works on their piece
5. **CodeReviewer** reviews all code
6. **QATester** validates quality
7. **ProjectManager** receives completion report

## Key Benefits

1. **Specialization**: Each agent has clear expertise and responsibilities
2. **Scalability**: Can handle complex projects by breaking into manageable pieces
3. **Quality**: Built-in review and testing at every level
4. **Coordination**: Hierarchy ensures proper task delegation
5. **Resource Management**: Concurrency controls prevent overload
6. **Flexibility**: Agents can spawn specialized sub-agents as needed

## Comparison to Original Design

**Changes from Initial Proposal:**
- ✅ Based on proven Orchestrator project structure
- ✅ More specialized roles (20 agent types vs. original 16)
- ✅ Per-parent concurrent limits (more flexible than global caps)
- ✅ Agent Skills for intelligent delegation decisions
- ✅ ML-specific agent role added
- ✅ Clear separation between architecture, development, and quality roles

## Next Steps

1. Deploy the tool globally
2. Test with a sample project
3. Monitor agent performance and adjust concurrency limits
4. Consider adding more specialized roles as needed
5. Collect metrics on agent effectiveness
