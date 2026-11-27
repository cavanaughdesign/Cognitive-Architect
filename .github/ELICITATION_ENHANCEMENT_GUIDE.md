# MCP Elicitation Enhancement Guide

## Overview

Elicitation is a powerful MCP client feature that allows servers to request structured information from users during interactions. This guide explains the current implementation and suggests enhancements for better integration with the Cognitive Architect system.

---

## Current Implementation

### What is Elicitation?

From the [MCP Specification](https://modelcontextprotocol.io/specification/2025-06-18/server/utilities/elicitation):

> **Elicitation** allows servers to request additional information from users through the client during interactions. Servers request structured data from users with JSON schemas to validate responses.

### How It Works Currently

1. **Server detects need for user input** (e.g., missing required parameter)
2. **Server throws error with special format:**
   ```typescript
   throw new Error(`ELICITATION_REQUIRED:${JSON.stringify(elicitationRequest)}`);
   ```

3. **Error handler catches and transforms to elicitation request:**
   ```javascript
   if (error.message.startsWith("ELICITATION_REQUIRED:")) {
     const elicitationRequest = JSON.parse(error.message.substring("ELICITATION_REQUIRED:".length));
     return {
       jsonrpc: "2.0",
       id: elicitationRequest.id,
       method: "elicitation/create",
       params: elicitationRequest.params
     };
   }
   ```

4. **Client presents UI to user** (dialog, form, etc.)
5. **User responds** with one of three actions:
   - `accept` - Submitted with data
   - `decline` - Explicitly rejected
   - `cancel` - Dismissed without choice

### Supported Schema Types

Elicitation uses a **simplified subset of JSON Schema** with only primitive types:

#### 1. String Schema
```json
{
  "type": "string",
  "title": "GitHub Username",
  "description": "Your GitHub username",
  "minLength": 3,
  "maxLength": 50,
  "format": "email"  // Supported: email, uri, date, date-time
}
```

#### 2. Number Schema
```json
{
  "type": "number",  // or "integer"
  "title": "Budget",
  "description": "Project budget in USD",
  "minimum": 1000,
  "maximum": 1000000
}
```

#### 3. Boolean Schema
```json
{
  "type": "boolean",
  "title": "HIPAA Compliance Required",
  "description": "Whether the solution must be HIPAA compliant",
  "default": false
}
```

#### 4. Enum Schema
```json
{
  "type": "string",
  "title": "Cloud Provider",
  "description": "Preferred cloud infrastructure provider",
  "enum": ["aws", "azure", "gcp", "multi-cloud"],
  "enumNames": ["AWS", "Azure", "Google Cloud", "Multi-Cloud"]
}
```

**Note:** Complex nested structures, arrays of objects, and advanced JSON Schema features are **NOT supported** to simplify client implementation.

---

## Enhancement Opportunities

### 1. **Integrate Elicitation with Prompts**

Currently, prompts assume all arguments are provided. We can enhance this:

```typescript
// In PromptExecutor.ts
async function generatePrompt(name: string, args: Record<string, any>): Promise<PromptResult> {
  const metadata = promptRegistry.get(name);
  if (!metadata) throw new Error(`Unknown prompt: ${name}`);
  
  // Check for missing required arguments
  const missingArgs = metadata.arguments.filter(arg => 
    arg.required && !args[arg.name]
  );
  
  if (missingArgs.length > 0) {
    // Use elicitation to gather missing arguments
    const elicitationRequest = {
      id: Date.now(),
      params: {
        message: `Please provide required information for '${metadata.name}'`,
        requestedSchema: {
          type: "object",
          properties: Object.fromEntries(
            missingArgs.map(arg => [arg.name, {
              type: inferTypeFromDescription(arg.description),
              title: arg.name,
              description: arg.description
            }])
          ),
          required: missingArgs.map(arg => arg.name)
        }
      }
    };
    
    throw new Error(`ELICITATION_REQUIRED:${JSON.stringify(elicitationRequest)}`);
  }
  
  // Continue with normal prompt generation...
}
```

### 2. **Smart Schema Generation from Context**

Use knowledge base and precog agents to suggest better default values:

```typescript
async function generateElicitationSchema(
  promptName: string,
  argumentName: string,
  knowledgeBase: PersistentKnowledgeBase
): Promise<any> {
  // Query knowledge base for past successful values
  const historicalValues = await knowledgeBase.semanticSearch({
    query: `${promptName} ${argumentName} successful values`,
    topK: 10,
    threshold: 0.7
  });
  
  // Extract enum options from historical data
  const enumOptions = extractUniqueValues(historicalValues, argumentName);
  
  return {
    type: "string",
    enum: enumOptions,
    enumNames: enumOptions.map(opt => formatDisplayName(opt)),
    title: formatTitle(argumentName),
    description: `Common successful values for ${argumentName}`
  };
}
```

### 3. **Progressive Disclosure**

Start with simple elicitation, then request more detail if needed:

```typescript
// Phase 1: Basic requirements
{
  "message": "Let's start with basic requirements",
  "requestedSchema": {
    "type": "object",
    "properties": {
      "scale": {
        "type": "string",
        "enum": ["small", "medium", "large", "enterprise"],
        "enumNames": ["Small (<10K users)", "Medium (10K-100K)", "Large (100K-1M)", "Enterprise (1M+)"]
      }
    }
  }
}

// Phase 2: Detailed constraints (if "enterprise" selected)
{
  "message": "For enterprise scale, we need additional details",
  "requestedSchema": {
    "type": "object",
    "properties": {
      "uptime_sla": {
        "type": "string",
        "enum": ["99.9%", "99.99%", "99.999%"]
      },
      "peak_load": {
        "type": "number",
        "minimum": 100000,
        "title": "Peak Concurrent Users"
      },
      "data_residency": {
        "type": "string",
        "enum": ["us", "eu", "apac", "multi-region"],
        "enumNames": ["US Only", "EU Only", "Asia-Pacific", "Multi-Region"]
      }
    }
  }
}
```

### 4. **Validation with Precog Agents**

After user provides input, validate using precog insights:

```typescript
async function validateElicitationResponse(
  response: any,
  promptName: string,
  enhancedPrecogSystem: EnhancedPrecognitiveAgentSystem
): Promise<{ valid: boolean; warnings: string[]; suggestions: string[] }> {
  const warnings: string[] = [];
  const suggestions: string[] = [];
  
  // Agatha checks for pattern violations
  if (response.scale === 'enterprise' && !response.uptime_sla) {
    warnings.push('Enterprise scale typically requires explicit uptime SLA');
    suggestions.push('Consider adding 99.99% uptime requirement');
  }
  
  // Arthur checks for workflow efficiency
  if (response.timeline === '3 months' && response.team_size === '2-5') {
    warnings.push('3-month timeline with small team may be aggressive');
    suggestions.push('Consider 6-month timeline or larger team');
  }
  
  // Dash checks for modern best practices
  if (response.cloud_provider === 'single-cloud' && response.scale === 'enterprise') {
    warnings.push('Single-cloud may limit disaster recovery options at enterprise scale');
    suggestions.push('Consider multi-cloud or multi-region strategy');
  }
  
  return {
    valid: warnings.length === 0,
    warnings,
    suggestions
  };
}
```

### 5. **Contextual Help with Completions**

Combine elicitation with completions for better UX:

```typescript
// Client shows autocomplete while user types in elicitation form
{
  "message": "Describe your technical problem",
  "requestedSchema": {
    "type": "object",
    "properties": {
      "problem": {
        "type": "string",
        "title": "Technical Challenge",
        "description": "Describe the technical problem you need to solve",
        // Client can call completion/complete for suggestions as user types
        "_completion_ref": {
          "type": "ref/prompt",
          "name": "research_solution",
          "argumentName": "problem"
        }
      }
    }
  }
}
```

### 6. **Multi-Step Wizards**

Chain multiple elicitations for complex workflows:

```typescript
class ElicitationWizard {
  private steps: ElicitationStep[] = [];
  private responses: Record<string, any> = {};
  
  async runWizard(promptName: string): Promise<Record<string, any>> {
    for (const step of this.steps) {
      const response = await this.elicitStep(step);
      
      if (response.action === 'cancel') {
        throw new Error('Wizard cancelled by user');
      }
      
      if (response.action === 'accept') {
        this.responses = { ...this.responses, ...response.content };
        
        // Use responses to customize next step
        this.steps = this.steps.map(s => 
          this.customizeStep(s, this.responses)
        );
      }
    }
    
    return this.responses;
  }
  
  private customizeStep(step: ElicitationStep, previousResponses: any): ElicitationStep {
    // Adjust questions based on previous answers
    if (previousResponses.scale === 'enterprise') {
      step.schema.properties.compliance = {
        type: "string",
        enum: ["HIPAA", "GDPR", "SOC2", "All"],
        title: "Compliance Requirements"
      };
    }
    return step;
  }
}
```

---

## Security Considerations

From the MCP spec:

1. ✅ **Servers MUST NOT request sensitive information** (passwords, API keys, credentials)
2. ✅ **Clients SHOULD implement user approval controls** (clear indication of what's requested)
3. ✅ **Both parties SHOULD validate against provided schema**
4. ✅ **Clients SHOULD allow users to decline at any time**
5. ✅ **Clients SHOULD implement rate limiting** (prevent elicitation spam)

### Additional Security for Cognitive Architect:

- **Log all elicitation requests** to knowledge base for audit trail
- **Track elicitation patterns** to detect potential abuse
- **Validate that elicited data is actually used** in subsequent processing
- **Sanitize user input** before using in prompts or commands
- **Never store sensitive data** received through elicitation

---

## Implementation Roadmap

### Phase 1: Basic Integration ✅
- [x] Elicitation error handling in place
- [x] Schema types supported
- [x] Response action handling (accept/decline/cancel)

### Phase 2: Prompt Integration (Recommended Next)
- [ ] Auto-detect missing required prompt arguments
- [ ] Generate elicitation schemas from prompt metadata
- [ ] Handle elicitation responses in prompt execution flow

### Phase 3: Intelligent Schemas
- [ ] Query knowledge base for historical successful values
- [ ] Use Precog agents to suggest defaults
- [ ] Progressive disclosure based on user selections
- [ ] Contextual validation with warnings/suggestions

### Phase 4: Advanced Features
- [ ] Multi-step wizard support
- [ ] Integration with completions for autocomplete in forms
- [ ] Elicitation analytics (track what users commonly provide)
- [ ] Saved templates for common elicitation patterns

---

## Example Use Cases

### 1. **Architecture Design Wizard**
```typescript
// Step 1: Basic requirements
elicit({ scale, type, timeline })

// Step 2: Technical constraints (based on scale)
if (scale === 'enterprise') {
  elicit({ uptime_sla, data_residency, compliance })
}

// Step 3: Team and budget
elicit({ team_size, budget, existing_infrastructure })

// Result: Complete architectural requirements
```

### 2. **Code Review Setup**
```typescript
// Elicit review preferences
elicit({
  focus: ["security", "performance", "maintainability"],  // multi-select
  severity_threshold: "medium",  // enum
  auto_fix: true  // boolean
})
```

### 3. **Dependency Audit Configuration**
```typescript
// Progressive elicitation
elicit({ audit_type: "security" | "updates" | "license" })

// If "security" selected
elicit({
  severity_filter: "critical" | "high" | "medium" | "all",
  include_devDependencies: boolean,
  auto_update_patch: boolean
})
```

---

## Best Practices

### DO:
✅ Use clear, concise titles and descriptions  
✅ Provide enum options when choices are limited  
✅ Set sensible defaults when possible  
✅ Validate user input thoroughly  
✅ Use elicitation for truly interactive flows  
✅ Cache elicitation responses for session continuity

### DON'T:
❌ Request sensitive information (passwords, keys)  
❌ Use elicitation for data that can be inferred  
❌ Create overly complex schemas (keep it flat!)  
❌ Elicit repeatedly for the same information  
❌ Ignore user decline/cancel responses  
❌ Skip validation of elicited data

---

## References

- [MCP Elicitation Specification](https://modelcontextprotocol.io/specification/2025-06-18/server/utilities/elicitation)
- [JSON Schema Documentation](https://json-schema.org/)
- Implementation: `index.ts` lines 24-43 (ElicitationRequestSchema)
- Error handling: `index.ts` lines 3568-3579, 3607-3625

