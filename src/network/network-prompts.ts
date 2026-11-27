#!/usr/bin/env node

/**
 * Network Coordination Prompts
 * 
 * MCP prompts for Postcog network coordination, peer communication,
 * and multi-agent workflows.
 */

export const NETWORK_PROMPTS = {
  'network-coordination': {
    name: 'Network Coordination Strategy',
    description: 'Generate a coordination strategy for multi-peer task execution',
    arguments: [
      {
        name: 'task_description',
        description: 'Description of the task to coordinate across peers',
        required: true,
      },
      {
        name: 'available_peers',
        description: 'Number of available peers',
        required: false,
      },
      {
        name: 'coordination_mode',
        description: 'Coordination mode: sequential, parallel, or adaptive',
        required: false,
      },
    ],
    template: `You are coordinating a multi-peer task across the Postcog network.

Task: {{task_description}}
Available Peers: {{available_peers}}
Coordination Mode: {{coordination_mode}}

Generate a coordination strategy that:
1. Breaks down the task into peer-executable subtasks
2. Assigns subtasks to peers based on their capabilities
3. Defines dependencies and execution order
4. Specifies communication protocols between peers
5. Handles failure scenarios and fallback strategies

Provide the strategy in structured format with:
- Subtask definitions
- Peer assignments
- Dependency graph
- Communication protocol
- Error handling approach`,
  },

  'peer-communication': {
    name: 'Peer Communication Template',
    description: 'Generate structured messages for peer-to-peer communication',
    arguments: [
      {
        name: 'message_type',
        description: 'Type of message: request, response, notification, heartbeat',
        required: true,
      },
      {
        name: 'target_peer',
        description: 'Target peer ID or "broadcast" for all peers',
        required: true,
      },
      {
        name: 'content',
        description: 'Message content or payload',
        required: true,
      },
    ],
    template: `Generate a structured peer-to-peer message.

Type: {{message_type}}
Target: {{target_peer}}
Content: {{content}}

Create a message following the Postcog network protocol:
{
  "messageId": "<unique-id>",
  "type": "{{message_type}}",
  "sender": "<hub-id>",
  "recipient": "{{target_peer}}",
  "timestamp": "<iso-timestamp>",
  "payload": {
    // Message content here
  },
  "encryption": {
    "enabled": true,
    "algorithm": "AES-256-CBC"
  },
  "priority": "normal|high|critical",
  "requiresAck": true|false
}`,
  },

  'network-diagnostics': {
    name: 'Network Diagnostics Analysis',
    description: 'Analyze network health and recommend optimizations',
    arguments: [
      {
        name: 'topology_data',
        description: 'Current network topology data',
        required: true,
      },
      {
        name: 'health_metrics',
        description: 'Network health metrics',
        required: false,
      },
    ],
    template: `Analyze the Postcog network health and provide diagnostic insights.

Topology: {{topology_data}}
Health Metrics: {{health_metrics}}

Provide analysis covering:
1. **Network Health Assessment**
   - Overall network status
   - Peer availability and reliability
   - Trust score distribution
   - Response time patterns

2. **Bottleneck Identification**
   - Overloaded peers
   - Communication latency issues
   - Capability gaps

3. **Optimization Recommendations**
   - Load balancing strategies
   - Peer addition/removal suggestions
   - Communication protocol improvements
   - Trust score calibration

4. **Risk Analysis**
   - Single points of failure
   - Security vulnerabilities
   - Capacity constraints`,
  },

  'workflow-orchestration': {
    name: 'Workflow Orchestration Plan',
    description: 'Create an orchestration plan for complex multi-step workflows',
    arguments: [
      {
        name: 'workflow_name',
        description: 'Name of the workflow',
        required: true,
      },
      {
        name: 'workflow_steps',
        description: 'Array of workflow steps with requirements',
        required: true,
      },
      {
        name: 'peer_capabilities',
        description: 'Capabilities of available peers',
        required: false,
      },
    ],
    template: `Create a comprehensive orchestration plan for a multi-peer workflow.

Workflow: {{workflow_name}}
Steps: {{workflow_steps}}
Peer Capabilities: {{peer_capabilities}}

Generate an orchestration plan including:

**1. Step Analysis**
- Parse each step's requirements
- Identify dependencies
- Estimate execution time
- Determine required capabilities

**2. Peer Assignment**
- Match steps to capable peers
- Balance workload across network
- Consider trust scores and reliability
- Handle capability conflicts

**3. Execution Order**
- Create dependency-aware execution graph
- Identify parallelization opportunities
- Define critical path
- Set timeouts and deadlines

**4. Communication Plan**
- Inter-peer message protocols
- Data transfer requirements
- Result aggregation strategy
- Progress monitoring

**5. Error Handling**
- Failure detection mechanisms
- Retry policies
- Rollback procedures
- Alternative execution paths

Output the plan in JSON format with clear step-by-step instructions.`,
  },

  'peer-discovery': {
    name: 'Peer Discovery Strategy',
    description: 'Generate strategies for discovering and evaluating new peers',
    arguments: [
      {
        name: 'discovery_mode',
        description: 'Discovery mode: active, passive, hybrid',
        required: false,
      },
      {
        name: 'required_capabilities',
        description: 'Capabilities to look for in new peers',
        required: false,
      },
    ],
    template: `Generate a peer discovery strategy for the Postcog network.

Discovery Mode: {{discovery_mode}}
Required Capabilities: {{required_capabilities}}

Create a discovery strategy covering:

**1. Discovery Methods**
- mDNS/DNS-SD announcements
- Active network scanning
- Passive listening
- Registry-based discovery

**2. Evaluation Criteria**
- Capability matching
- Platform compatibility
- Security validation
- Performance benchmarks

**3. Trust Establishment**
- Initial trust score calculation
- Cryptographic verification
- Reputation checks
- Probation period

**4. Integration Process**
- Handshake protocol
- Capability exchange
- Network topology update
- Health monitoring setup

**5. Quality Assurance**
- Peer validation tests
- Performance baselines
- Security audits
- Continuous monitoring`,
  },
};

export function getNetworkPrompt(promptName: string, args: Record<string, any> = {}): string {
  const prompt = NETWORK_PROMPTS[promptName as keyof typeof NETWORK_PROMPTS];
  
  if (!prompt) {
    throw new Error(`Network prompt not found: ${promptName}`);
  }

  let template = prompt.template;

  // Replace template variables
  for (const [key, value] of Object.entries(args)) {
    const placeholder = `{{${key}}}`;
    template = template.replace(new RegExp(placeholder, 'g'), String(value));
  }

  // Replace remaining placeholders with defaults
  template = template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return `<${key}>`;
  });

  return template;
}
