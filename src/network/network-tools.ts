#!/usr/bin/env node

/**
 * Network Management and Orchestration Tools
 * 
 * Provides MCP tools for managing Postcog network:
 * - network_manager: Peer management, health monitoring, discovery
 * - network_orchestrator: Multi-peer task coordination
 */

import { getNetworkHub, PostcogNetworkHub } from './PostcogNetworkHub.js';
import type { EnhancedPostcogNetworkCard, PeerHealthStatus } from './PostcogNetworkHub.js';

// ============================================================================
// Tool Interfaces
// ============================================================================

export interface NetworkManagerArgs {
  action: 'list_peers' | 'get_peer' | 'get_topology' | 'get_health' | 'refresh_discovery' | 'get_clusters' | 'sync_registry';
  peerId?: string;
  filter?: {
    status?: 'online' | 'degraded' | 'offline';
    minTrustScore?: number;
    requiredCapabilities?: string[];
  };
}

export interface NetworkOrchestratorArgs {
  action: 'execute_task' | 'broadcast_message' | 'query_peers' | 'coordinate_workflow';
  task?: {
    description: string;
    requiredCapabilities: string[];
    targetPeerId?: string; // Optional: specific peer
    timeout?: number;
    retryPolicy?: 'none' | 'exponential' | 'linear';
  };
  message?: {
    type: string;
    payload: any;
    targetPeerIds?: string[]; // Empty = broadcast to all
  };
  workflow?: {
    name: string;
    steps: Array<{
      stepId: string;
      peerId?: string; // Auto-select if not provided
      requiredCapabilities: string[];
      action: string;
      dependencies?: string[]; // Other step IDs
    }>;
    coordinationMode: 'sequential' | 'parallel' | 'adaptive';
  };
}

// ============================================================================
// Network Manager Tool
// ============================================================================

export async function network_manager(args: NetworkManagerArgs): Promise<any> {
  const hub = getNetworkHub();

  if (!hub) {
    return {
      success: false,
      error: 'Network hub not initialized. Please ensure the Cognitive Architect server has started properly.',
      action: args.action,
      timestamp: new Date().toISOString(),
    };
  }

  try {
    switch (args.action) {
      case 'list_peers':
        return await listPeers(hub, args.filter);

      case 'get_peer':
        if (!args.peerId) {
          return { success: false, error: 'peerId required for get_peer action' };
        }
        return await getPeerDetails(hub, args.peerId);

      case 'get_topology':
        return await getNetworkTopology(hub);

      case 'get_health':
        if (args.peerId) {
          return await getPeerHealth(hub, args.peerId);
        } else {
          return await getNetworkHealth(hub);
        }

      case 'refresh_discovery':
        return await refreshDiscovery(hub);

      case 'sync_registry':
        return await syncRegistry(hub);

      case 'get_clusters':
        return await getClusters(hub);

      default:
        return {
          success: false,
          error: `Unknown action: ${args.action}`,
          validActions: ['list_peers', 'get_peer', 'get_topology', 'get_health', 'refresh_discovery', 'sync_registry', 'get_clusters'],
        };
    }
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || String(error),
      action: args.action,
      timestamp: new Date().toISOString(),
    };
  }
}

// ============================================================================
// Network Orchestrator Tool
// ============================================================================

export async function network_orchestrator(args: NetworkOrchestratorArgs): Promise<any> {
  const hub = getNetworkHub();

  if (!hub) {
    return {
      success: false,
      error: 'Network hub not initialized',
      action: args.action,
      timestamp: new Date().toISOString(),
    };
  }

  try {
    switch (args.action) {
      case 'execute_task':
        if (!args.task) {
          return { success: false, error: 'task object required for execute_task action' };
        }
        return await executeTaskOnPeer(hub, args.task);

      case 'broadcast_message':
        if (!args.message) {
          return { success: false, error: 'message object required for broadcast_message action' };
        }
        return await broadcastMessage(hub, args.message);

      case 'query_peers':
        return await queryPeers(hub, args.message?.payload || {});

      case 'coordinate_workflow':
        if (!args.workflow) {
          return { success: false, error: 'workflow object required for coordinate_workflow action' };
        }
        return await coordinateWorkflow(hub, args.workflow);

      default:
        return {
          success: false,
          error: `Unknown action: ${args.action}`,
          validActions: ['execute_task', 'broadcast_message', 'query_peers', 'coordinate_workflow'],
        };
    }
  } catch (error: any) {
    return {
      success: false,
      error: error?.message || String(error),
      action: args.action,
      timestamp: new Date().toISOString(),
    };
  }
}

// ============================================================================
// Network Manager Implementation
// ============================================================================

async function listPeers(hub: PostcogNetworkHub, filter?: NetworkManagerArgs['filter']): Promise<any> {
  let peers = hub.getAllPeers();

  // Apply filters
  if (filter) {
    if (filter.status) {
      peers = peers.filter((peer) => {
        const health = hub.getPeerHealth(peer.id);
        return health && health.status === filter.status;
      });
    }

    if (filter.minTrustScore !== undefined) {
      peers = peers.filter((peer) => {
        const health = hub.getPeerHealth(peer.id);
        return health && health.trustScore >= filter.minTrustScore!;
      });
    }

    if (filter.requiredCapabilities && filter.requiredCapabilities.length > 0) {
      peers = peers.filter((peer) =>
        filter.requiredCapabilities!.every((cap) => peer.capabilities.tools.includes(cap))
      );
    }
  }

  return {
    success: true,
    totalPeers: peers.length,
    peers: peers.map((peer) => ({
      id: peer.id,
      name: peer.name,
      identity: peer.identity || null,
      version: peer.version,
      capabilities: peer.capabilities,
      platformDetection: peer.platformDetection,
      precogAgents: peer.precogAgents,
      ollamaModels: peer.ollamaModels,
      health: hub.getPeerHealth(peer.id),
      lastSeen: peer.metadata.lastSeen,
    })),
    filter: filter || null,
    timestamp: new Date().toISOString(),
  };
}

async function getPeerDetails(hub: PostcogNetworkHub, peerId: string): Promise<any> {
  const peer = hub.getPeerById(peerId);

  if (!peer) {
    return {
      success: false,
      error: `Peer not found: ${peerId}`,
      peerId,
      timestamp: new Date().toISOString(),
    };
  }

  const health = hub.getPeerHealth(peerId);

  return {
    success: true,
    peer: {
      ...peer,
      identity: peer.identity || null,
      health,
    },
    timestamp: new Date().toISOString(),
  };
}

async function getNetworkTopology(hub: PostcogNetworkHub): Promise<any> {
  const topology = hub.getTopology();

  return {
    success: true,
    topology: {
      hubId: topology.hubId,
      totalPeers: topology.totalPeers,
      activePeers: topology.activePeers,
      dormantPeers: topology.dormantPeers,
      connections: topology.connections,
      clusters: topology.clusters,
    },
    timestamp: topology.timestamp,
  };
}

async function getPeerHealth(hub: PostcogNetworkHub, peerId: string): Promise<any> {
  const health = hub.getPeerHealth(peerId);

  if (!health) {
    return {
      success: false,
      error: `Health data not found for peer: ${peerId}`,
      peerId,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    success: true,
    peerId,
    health,
    timestamp: new Date().toISOString(),
  };
}

async function getNetworkHealth(hub: PostcogNetworkHub): Promise<any> {
  const topology = hub.getTopology();
  const allPeers = hub.getAllPeers();

  const healthSummary = {
    totalPeers: topology.totalPeers,
    onlinePeers: topology.activePeers,
    degradedPeers: 0,
    offlinePeers: topology.dormantPeers,
    averageTrustScore: 0,
    averageResponseTime: 0,
    totalErrors: 0,
  };

  let trustSum = 0;
  let responseTimeSum = 0;
  let peerCount = 0;

  for (const peer of allPeers) {
    const health = hub.getPeerHealth(peer.id);
    if (health) {
      if (health.status === 'degraded') healthSummary.degradedPeers++;
      trustSum += health.trustScore;
      responseTimeSum += health.responseTimeMs;
      healthSummary.totalErrors += health.errorCount;
      peerCount++;
    }
  }

  if (peerCount > 0) {
    healthSummary.averageTrustScore = trustSum / peerCount;
    healthSummary.averageResponseTime = responseTimeSum / peerCount;
  }

  return {
    success: true,
    healthSummary,
    timestamp: new Date().toISOString(),
  };
}

async function refreshDiscovery(hub: PostcogNetworkHub): Promise<any> {
  // Trigger a new discovery announcement
  (hub as any).announcePresence();

  return {
    success: true,
    message: 'Discovery announcement sent to network',
    currentPeers: hub.getAllPeers().length,
    timestamp: new Date().toISOString(),
  };
}

async function syncRegistry(hub: PostcogNetworkHub): Promise<any> {
  // Manually trigger registry synchronization
  const result = await hub.manualSyncRegistry();

  return {
    success: true,
    message: 'Registry synchronized successfully',
    peersFound: result.synced,
    errors: result.errors,
    currentPeers: hub.getAllPeers().length,
    timestamp: new Date().toISOString(),
  };
}

async function getClusters(hub: PostcogNetworkHub): Promise<any> {
  const topology = hub.getTopology();

  return {
    success: true,
    totalClusters: topology.clusters.length,
    clusters: topology.clusters.map((cluster) => ({
      id: cluster.id,
      memberCount: cluster.members.length,
      members: cluster.members,
      capabilities: cluster.capabilities,
    })),
    timestamp: new Date().toISOString(),
  };
}

// ============================================================================
// Network Orchestrator Implementation
// ============================================================================

async function executeTaskOnPeer(
  hub: PostcogNetworkHub,
  task: NonNullable<NetworkOrchestratorArgs['task']>
): Promise<any> {
  const startTime = Date.now();
  let selectedPeerId = task.targetPeerId;

  // Auto-select peer if not specified
  if (!selectedPeerId) {
    const optimalPeer = await hub.selectOptimalPeerForTask(
      task.description,
      task.requiredCapabilities
    );

    if (!optimalPeer) {
      return {
        success: false,
        error: `No suitable peer found for task. Required capabilities: ${task.requiredCapabilities.join(', ')}`,
        task: {
          description: task.description,
          requiredCapabilities: task.requiredCapabilities,
        },
        availablePeers: hub.getActivePeers().length,
        timestamp: new Date().toISOString(),
      };
    }
    
    selectedPeerId = optimalPeer;
  }

  const peer = hub.getPeerById(selectedPeerId);
  if (!peer) {
    return {
      success: false,
      error: `Selected peer not found: ${selectedPeerId}`,
      timestamp: new Date().toISOString(),
    };
  }

  // Simulate task execution (in production, would delegate via WebSocket/HTTP)
  console.log(`🔧 Executing task on peer ${selectedPeerId}: ${task.description}`);

  return {
    success: true,
    taskId: `task-${Date.now()}`,
    selectedPeer: {
      id: peer.id,
      name: peer.name,
      capabilities: peer.capabilities.tools,
    },
    task: {
      description: task.description,
      requiredCapabilities: task.requiredCapabilities,
    },
    executionTimeMs: Date.now() - startTime,
    status: 'delegated',
    message: 'Task delegated to peer (actual execution requires channel communication)',
    timestamp: new Date().toISOString(),
  };
}

async function broadcastMessage(
  hub: PostcogNetworkHub,
  message: NonNullable<NetworkOrchestratorArgs['message']>
): Promise<any> {
  const targetPeers = message.targetPeerIds && message.targetPeerIds.length > 0
    ? message.targetPeerIds
    : hub.getActivePeers().map((p) => p.id);

  console.log(`📢 Broadcasting message to ${targetPeers.length} peers`);

  return {
    success: true,
    messageId: `msg-${Date.now()}`,
    type: message.type,
    recipientCount: targetPeers.length,
    recipients: targetPeers,
    status: 'broadcasted',
    message: 'Message broadcasted (actual delivery requires channel communication)',
    timestamp: new Date().toISOString(),
  };
}

async function queryPeers(hub: PostcogNetworkHub, query: any): Promise<any> {
  const activePeers = hub.getActivePeers();

  console.log(`🔍 Querying ${activePeers.length} active peers`);

  return {
    success: true,
    queryId: `query-${Date.now()}`,
    peerCount: activePeers.length,
    peers: activePeers.map((peer) => ({
      id: peer.id,
      name: peer.name,
      capabilities: peer.capabilities,
      health: hub.getPeerHealth(peer.id),
    })),
    message: 'Peer query completed',
    timestamp: new Date().toISOString(),
  };
}

async function coordinateWorkflow(
  hub: PostcogNetworkHub,
  workflow: NonNullable<NetworkOrchestratorArgs['workflow']>
): Promise<any> {
  const startTime = Date.now();
  const executionPlan: Array<{
    stepId: string;
    peerId: string;
    peerName: string;
    status: 'pending' | 'assigned' | 'completed' | 'failed';
  }> = [];

  // Assign peers to steps
  for (const step of workflow.steps) {
    let peerId = step.peerId;

    if (!peerId) {
      // Auto-select peer for this step
      const optimalPeer = await hub.selectOptimalPeerForTask(
        `${workflow.name} - ${step.stepId}`,
        step.requiredCapabilities
      );
      peerId = optimalPeer || undefined;
    }

    if (!peerId) {
      executionPlan.push({
        stepId: step.stepId,
        peerId: 'unassigned',
        peerName: 'N/A',
        status: 'failed',
      });
      continue;
    }

    const peer = hub.getPeerById(peerId);
    executionPlan.push({
      stepId: step.stepId,
      peerId,
      peerName: peer?.name || 'unknown',
      status: 'assigned',
    });
  }

  console.log(`🎯 Coordinated workflow "${workflow.name}" with ${workflow.steps.length} steps`);

  return {
    success: true,
    workflowId: `workflow-${Date.now()}`,
    workflowName: workflow.name,
    coordinationMode: workflow.coordinationMode,
    totalSteps: workflow.steps.length,
    assignedSteps: executionPlan.filter((s) => s.status === 'assigned').length,
    failedSteps: executionPlan.filter((s) => s.status === 'failed').length,
    executionPlan,
    planningTimeMs: Date.now() - startTime,
    status: 'planned',
    message: 'Workflow planned and peers assigned (actual execution requires orchestration implementation)',
    timestamp: new Date().toISOString(),
  };
}
