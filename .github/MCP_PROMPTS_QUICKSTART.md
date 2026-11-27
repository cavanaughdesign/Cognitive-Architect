# Using MCP Prompts with Cognitive Architect

## Quick Start

MCP Prompts transform individual tools into complete, end-to-end workflows. Instead of calling tools one-by-one, use prompts to orchestrate multi-step solutions.

## List Available Prompts

```typescript
// MCP Client
const prompts = await client.listPrompts();
console.log(prompts); // 22 prompts across 10 categories
```

## Use a Prompt

### Example 1: System Architecture

```typescript
const result = await client.getPrompt({
  name: "architect_system",
  arguments: {
    requirements: "Real-time collaborative document editor for 1M users",
    constraints: "Budget $500K, 6-month timeline",
    scale: "1M concurrent users, sub-100ms latency"
  }
});

// Returns structured workflow:
// Phase 1: Requirements Analysis
// Phase 2: Technology Research (Context7)
// Phase 3: Architecture Design
// Phase 4: Documentation Generation
// Phase 5: Multi-Agent Validation
// Phase 6: Risk Analysis
// Phase 7: Implementation Roadmap
```

### Example 2: Dependency Audit

```typescript
const result = await client.getPrompt({
  name: "audit_dependencies",
  arguments: {
    project_path: "./",
    include_dev: true,
    auto_fix_safe: true
  }
});

// Returns workflow:
// Phase 1: Scan for vulnerabilities
// Phase 2: Research safe upgrades
// Phase 3: Resolve conflicts
// Phase 4: Apply updates & verify
```

### Example 3: Code Review

```typescript
const result = await client.getPrompt({
  name: "code_review",
  arguments: {
    files: ["src/api/users.ts", "src/models/user.ts"],
    focus: ["security", "performance", "maintainability"]
  }
});

// Returns workflow:
// Phase 1: Code analysis
// Phase 2: Pattern detection
// Phase 3: Improvement suggestions
// Phase 4: Report generation
```

### Example 4: Multi-Agent Consensus

```typescript
const result = await client.getPrompt({
  name: "precog_consensus",
  arguments: {
    decision: "Should we migrate from REST to GraphQL?",
    context: "E-commerce API with 50+ endpoints, 100K daily requests"
  }
});

// Returns workflow:
// Phase 1: Agatha (quality) analysis
// Phase 2: Arthur (workflow) analysis
// Phase 3: Dash (trends) analysis
// Phase 4: Minority report synthesis
// Phase 5: Actionable recommendations
```

## Available Prompts (22 Total)

### 🏗️ Architecture & Design
- `architect_system` - Complete system architecture workflow
- `refactor_codebase` - Intelligent refactoring with patterns

### 🔒 Dependency & Security
- `audit_dependencies` - Comprehensive dependency audit
- `modernize_stack` - Technology stack modernization

### ✅ Code Quality & Testing
- `generate_tests` - Intelligent test generation
- `code_review` - AI-powered code review

### 📚 Documentation & Knowledge
- `generate_documentation` - Automated documentation
- `explain_codebase` - Onboarding guide generation

### 🔍 Research & Discovery
- `research_solution` - Technical solution research
- `benchmark_performance` - Performance analysis

### 🔄 Migration & Transformation
- `migrate_framework` - Framework migration
- `convert_language` - Cross-language conversion

### 🐛 Debugging & Troubleshooting
- `debug_issue` - Intelligent debugging
- `diagnose_performance` - Performance diagnosis

### 🚀 Deployment & DevOps
- `setup_cicd` - CI/CD pipeline setup
- `containerize_app` - Docker containerization

### 📖 Knowledge & Learning
- `create_tutorial` - Tutorial generation
- `analyze_patterns` - Design pattern analysis

### 🤝 Multi-Agent Workflows
- `precog_consensus` - Multi-agent consensus
- `full_stack_build` - Complete app builder

## Claude Desktop Integration

Add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "cognitive-architect": {
      "command": "node",
      "args": ["c:\\path\\to\\cognitive-architect\\dist\\index.js"]
    }
  }
}
```

Then in Claude Desktop:

```
User: Use the architect_system prompt to design a microservices 
      architecture for a social media platform with 10M users.

Claude: [Executes 8-phase workflow automatically]
  Phase 1: Analyzing requirements...
  Phase 2: Researching technologies via Context7...
  Phase 3: Generating architecture with cognitive_architect...
  Phase 4: Creating documentation...
  Phase 5: Validating with Agatha, Arthur, Dash...
  Phase 6: Synthesizing minority report...
  Phase 7: Generating final recommendations...
  
  [Returns complete architecture document]
```

## Benefits of Using Prompts

### 🎯 Composable Workflows
```
Single Tool: search_libraries("react")

Prompt Workflow: 
  research_solution → search_libraries → fetch_library_documentation 
  → cognitive_thinking → web_fetch → cognitive_architect 
  → write_to_file → add_to_knowledge_base
```

### 🤖 Multi-Agent Intelligence
```
precog_consensus:
  ├─ Agatha (quality focus)
  ├─ Arthur (workflow focus)
  ├─ Dash (trends focus)
  └─ Synthesis with dissent tracking
```

### 🧠 Context-Aware Execution
- Remembers past decisions via knowledge base
- Applies learned lessons to new problems
- Updates organizational memory after each run

### ✨ Quality Assurance
- Multi-agent validation
- Minority report generation
- Risk identification
- Assumption tracking

## See Full Documentation

- [MCP Prompts Feature Guide](../docs/MCP_PROMPTS.md) - Complete reference
- [Implementation Summary](./MCP_PROMPTS_IMPLEMENTATION.md) - Technical details
- [MCP Specification](https://modelcontextprotocol.io/specification/2025-06-18/server/prompts) - Protocol docs

---

**Prompts transform Cognitive Architect from a toolbox into an intelligent orchestration platform.** 🚀
