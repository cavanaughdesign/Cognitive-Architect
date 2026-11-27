/**
 * Mock test for Enhanced Precognitive Agent System
 * Tests system initialization and health monitoring without API calls
 */

import { EnhancedPrecognitiveAgentSystem, createDefaultStartupContext } from '../dist/agents/enhanced-precog-system.js';

// Mock the Gemini API to avoid actual API calls
class MockGeminiEmbeddingEngine {
  constructor(apiKey) {
    this.apiKey = apiKey;
  }

  async generateEmbedding(text) {
    // Return mock embedding vector
    return Array(768).fill(0).map(() => Math.random());
  }

  async generateEmbeddings(texts) {
    return texts.map(() => Array(768).fill(0).map(() => Math.random()));
  }

  async batchGenerateEmbeddings(texts) {
    return texts.map(() => Array(768).fill(0).map(() => Math.random()));
  }
}

// Override the embedding engine in the precog system
class MockEnhancedPrecognitiveAgentSystem extends EnhancedPrecognitiveAgentSystem {
  constructor(geminiApiKey, config) {
    super(geminiApiKey, config);
    // Replace the embedding engine with mock
    this.embeddingEngine = new MockGeminiEmbeddingEngine(geminiApiKey);
  }

  async generatePrecogPredictions(context) {
    // Mock predictions without API calls
    return [
      {
        agent_id: 'agatha',
        prediction_type: 'pattern_analysis',
        content: 'Mock pattern analysis prediction',
        confidence: 0.85,
        reasoning: 'Mock reasoning for pattern analysis',
        timestamp: new Date().toISOString(),
        context_used: context.substring(0, 100)
      },
      {
        agent_id: 'arthur',
        prediction_type: 'workflow_optimization',
        content: 'Mock workflow optimization prediction',
        confidence: 0.78,
        reasoning: 'Mock reasoning for workflow optimization',
        timestamp: new Date().toISOString(),
        context_used: context.substring(0, 100)
      }
    ];
  }
}

async function testEnhancedPrecogSystem() {
  console.log('🧪 Starting Enhanced Precog System Mock Test...');
  
  try {
    // Create mock system
    const system = new MockEnhancedPrecognitiveAgentSystem('mock-api-key', {
      enable_initial_tasks: true,
      context_seeding_enabled: true,
      health_monitoring_enabled: true,
      startup_timeout_ms: 10000
    });

    // Initialize with default context
    const context = createDefaultStartupContext();
    await system.startupInitialization(context);

    // Test system health
    console.log('\n📊 System Health Summary:', system.getSystemHealthSummary());
    
    // Test health metrics
    const healthMetrics = system.getHealthMetrics();
    console.log('\n🔍 Health Metrics:');
    healthMetrics.forEach(metric => {
      console.log(`  Agent ${metric.agent_id}: ${metric.status} (${metric.prediction_count} predictions, avg confidence: ${metric.average_confidence.toFixed(2)})`);
    });

    // Test startup config
    const config = system.getStartupConfig();
    console.log('\n⚙️ Startup Configuration:');
    console.log(`  Initial Tasks: ${config.enable_initial_tasks}`);
    console.log(`  Context Seeding: ${config.context_seeding_enabled}`);
    console.log(`  Health Monitoring: ${config.health_monitoring_enabled}`);
    console.log(`  Timeout: ${config.startup_timeout_ms}ms`);

    // Verify system is initialized
    console.log('\n✅ System Initialized:', system.isSystemInitialized());

    console.log('\n🎉 Enhanced Precog System Mock Test Completed Successfully!');
    return true;

  } catch (error) {
    console.error('❌ Enhanced Precog System Test Failed:', error);
    return false;
  }
}

// Run the test
testEnhancedPrecogSystem()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });

export { testEnhancedPrecogSystem, MockEnhancedPrecognitiveAgentSystem };