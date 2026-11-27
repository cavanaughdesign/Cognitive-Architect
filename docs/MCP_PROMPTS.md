# MCP Prompts: Innovative Capabilities for Cognitive Architect

## Overview

MCP Prompts transform Cognitive Architect's individual tools into **powerful, reusable workflows**. Each prompt is a carefully orchestrated sequence of tool calls that solves complex, end-to-end problems.

## 🎯 What Makes This Innovative

### **1. Composable Workflows**
Instead of calling tools one-by-one, prompts chain multiple tools into complete solutions:
```
Single Tool: search_libraries("react")
Prompt Workflow: research_solution → search_libraries → fetch_library_documentation → cognitive_thinking → write_to_file → add_to_knowledge_base
```

### **2. Multi-Agent Orchestration**
Prompts can coordinate multiple AI agents (Agatha, Arthur, Dash) for consensus-based decisions:
```
precog_consensus → Run 3 agents independently → Synthesize → Generate minority report → Action plan
```

### **3. Context-Aware Intelligence**
Prompts remember and build upon previous work through knowledge base integration:
```
audit_dependencies → Check knowledge base for past upgrades → Apply learned lessons → Update knowledge base
```

## 📚 Available Prompts (22 Total)

### **Architecture & Design**

#### `architect_system`
**Complete system architecture workflow**
- Analyzes requirements using cognitive_thinking
- Researches technologies via Context7
- Generates architecture with cognitive_architect
- Creates documentation and diagrams
- Validates with precog consensus

**Example:**
```json
{
  "name": "architect_system",
  "arguments": {
    "requirements": "Real-time collaborative document editor for 1M users",
    "constraints": "Budget $500K, 6-month timeline",
    "scale": "1M concurrent users, sub-100ms latency"
  }
}
```

**Deliverables:**
- Detailed architecture document
- Technology stack with rationale
- Deployment architecture
- Implementation roadmap
- Cost/timeline estimates
- Minority report validation

#### `refactor_codebase`
**Intelligent refactoring with pattern recognition**
- Analyzes code structure and patterns
- Identifies code smells and anti-patterns
- Suggests modern alternatives
- Generates refactored code with tests

### **Dependency & Security**

#### `audit_dependencies`
**Comprehensive dependency audit and upgrade planning**
```
Flow: analyze_dependencies → check_update_safety → resolve_version_conflicts → install_package → write_to_file
```

**Features:**
- Security vulnerability scanning
- Breaking change analysis
- Automated safe updates
- Risk assessment per package
- Test verification checklist

#### `modernize_stack`
**Technology stack modernization**
- Analyzes current technologies
- Researches modern alternatives
- Plans migration strategy
- Estimates effort and risks

### **Code Quality & Testing**

#### `generate_tests`
**Intelligent test generation**
```
Flow: read_file → analyze_file_context → cognitive_thinking → precise_edit → write_to_file
```

**Capabilities:**
- Identifies test scenarios from code
- Generates unit/integration/e2e tests
- Measures coverage
- Creates test fixtures and mocks

#### `code_review`
**AI-powered code review**
- Multi-dimensional analysis (security, performance, maintainability)
- Pattern/anti-pattern detection
- Specific improvement suggestions
- Before/after code examples

### **Documentation & Knowledge**

#### `generate_documentation`
**Automated documentation generation**
```
Flow: list_files → read_file → analyze_file_context → write_to_file → add_to_knowledge_base
```

**Outputs:**
- API documentation
- Architecture diagrams (Mermaid)
- User guides
- Code examples

#### `explain_codebase`
**Onboarding and codebase explanation**
- Analyzes project structure
- Identifies patterns and conventions
- Generates overview for different audiences
- Creates onboarding guide

### **Research & Discovery**

#### `research_solution`
**Technical solution research and comparison**
```
Flow: cognitive_thinking → search_libraries → fetch_library_documentation → web_fetch → cognitive_architect → write_to_file
```

**Process:**
1. Understand problem requirements
2. Search for candidate libraries
3. Fetch documentation for top candidates
4. Research benchmarks and case studies
5. Generate comparison matrix
6. Recommend top 3 with rationale

#### `benchmark_performance`
**Performance analysis and optimization**
- Profiles code execution
- Identifies bottlenecks
- Suggests optimizations
- Generates benchmark report

### **Migration & Transformation**

#### `migrate_framework`
**Framework migration orchestration**
```
Flow: read_file → analyze_file_context → cognitive_architect → precise_edit → generate_tests → write_to_file
```

**Capabilities:**
- Analyzes current framework usage
- Generates migration plan
- Transforms code incrementally
- Updates dependencies
- Validates with tests

#### `convert_language`
**Cross-language code conversion**
- Preserves logic and patterns
- Maintains type safety
- Adapts to target language idioms

### **Debugging & Troubleshooting**

#### `debug_issue`
**Intelligent debugging workflow**
```
Flow: read_file → query_knowledge_base → cognitive_thinking → fetch_library_documentation → write_to_file
```

**Features:**
- Root cause analysis
- Knowledge base search for similar issues
- Fix suggestions with explanations
- Prevention strategies

#### `diagnose_performance`
**Performance degradation diagnosis**
- Analyzes metrics and traces
- Correlates with recent changes
- Identifies root cause
- Recommends optimizations

### **Deployment & DevOps**

#### `setup_cicd`
**CI/CD pipeline setup**
```
Flow: list_files → analyze_file_context → cognitive_architect → write_to_file
```

**Generates:**
- Pipeline configuration (GitHub Actions, GitLab CI, etc.)
- Build/test/deploy stages
- Environment-specific configs
- Deployment documentation

#### `containerize_app`
**Application containerization**
- Analyzes app structure
- Generates optimized Dockerfile
- Creates docker-compose setup
- Optimizes image size

### **Knowledge & Learning**

#### `create_tutorial`
**Tutorial generation**
- Structures learning path
- Generates examples and exercises
- Creates step-by-step guide
- Adapts to skill level

#### `analyze_patterns`
**Design pattern analysis**
- Scans codebase for patterns
- Evaluates appropriateness
- Suggests alternatives
- Generates pattern documentation

### **Multi-Agent Workflows**

#### `precog_consensus`
**Multi-agent consensus analysis**
```
Flow: 
  Agatha (quality) → cognitive_thinking
  Arthur (workflow) → cognitive_thinking  
  Dash (trends) → cognitive_thinking
  → generate_minority_report → cognitive_architect
```

**Output:**
- Three independent perspectives
- Semantic consensus analysis
- Dissenting opinions highlighted
- Actionable recommendations

#### `full_stack_build`
**Complete application builder**
```
Flow: cognitive_architect → write_to_file (backend) → write_to_file (frontend) → setup_cicd → containerize_app
```

**Creates:**
- Full system architecture
- Backend code
- Frontend code
- Database schema
- Deployment configuration

## 🔧 How to Use Prompts

### **Via MCP Client (e.g., Claude Desktop)**

```
User: Use the architect_system prompt with:
  requirements: "E-commerce platform with real-time inventory"
  scale: "100K concurrent users"
```

### **Programmatic Usage**

```typescript
import { generatePrompt } from './src/prompts/PromptExecutor.js';

const { messages } = await generatePrompt('architect_system', {
  requirements: 'Real-time chat application',
  constraints: 'Low latency, high availability',
  scale: '1M users'
});

// messages contains the complete workflow
```

### **Direct Tool Call**

```json
{
  "method": "prompts/get",
  "params": {
    "name": "architect_system",
    "arguments": {
      "requirements": "...",
      "constraints": "...",
      "scale": "..."
    }
  }
}
```

## 🎨 Innovative Capabilities

### **1. Adaptive Workflows**
Prompts adjust their execution based on:
- Project type (detected from files)
- Available tools
- Knowledge base history
- User preferences

### **2. Knowledge Persistence**
Every prompt run updates the knowledge base:
```
Before: No history of similar architectures
Run: architect_system
After: Architecture decisions, trade-offs, and lessons learned persisted
Next Run: Leverages previous learnings
```

### **3. Quality Assurance**
Built-in validation through:
- Multi-agent consensus (Agatha, Arthur, Dash)
- Quality scoring via cognitive_thinking
- Minority reports surfacing risks

### **4. Incremental Execution**
Prompts can be:
- Paused and resumed
- Modified mid-execution
- Rolled back if needed

### **5. Context Awareness**
Prompts understand:
- Your codebase structure
- Past decisions and their outcomes
- Team conventions
- Industry best practices

## 📊 Prompt Composition Patterns

### **Pattern 1: Research → Design → Implement → Validate**
```
research_solution + architect_system + generate_tests + precog_consensus
```

### **Pattern 2: Analyze → Fix → Document → Learn**
```
audit_dependencies + install_package + generate_documentation + add_to_knowledge_base
```

### **Pattern 3: Understand → Refactor → Test → Review**
```
explain_codebase + refactor_codebase + generate_tests + code_review
```

## 🚀 Future Enhancements

### **Custom Prompt Creation**
```typescript
// Coming soon: User-defined prompts
promptRegistry.register({
  name: 'my_custom_workflow',
  description: 'My specialized workflow',
  steps: [
    { tool: 'read_file', args: '...' },
    { tool: 'cognitive_thinking', args: '...' },
    { tool: 'write_to_file', args: '...' }
  ]
});
```

### **Prompt Chaining**
```
// Chain prompts together
architect_system → setup_cicd → containerize_app → deploy
```

### **Conditional Execution**
```
// Skip steps based on conditions
if (has_dockerfile) skip containerize_app
```

## 📚 References

- [MCP Prompts Specification](https://modelcontextprotocol.io/specification/2025-06-18/server/prompts)
- [Cognitive Architect Tool Documentation](./docs/streamlined_tools.md)
- [Prompt Registry Source](../src/prompts/PromptRegistry.ts)
- [Prompt Executor Source](../src/prompts/PromptExecutor.ts)

---

**MCP Prompts** transform Cognitive Architect from a collection of tools into an **intelligent orchestration platform** that solves complete, end-to-end problems through composed, validated workflows. 🚀
