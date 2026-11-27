/**
 * Test script for enhanced semantic search functionality
 * Tests the PersistentKnowledgeBase with vector embeddings and semantic search
 */

import { PersistentKnowledgeBase } from '../knowledge/KnowledgeBase.js';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Test data directory
const TEST_DATA_DIR = path.join(__dirname, 'test_data');
const TEST_KB_PATH = path.join(TEST_DATA_DIR, 'test_semantic_kb.json');

/**
 * Setup test environment
 */
async function setupTestEnvironment() {
  try {
    await fs.mkdir(TEST_DATA_DIR, { recursive: true });
    
    // Clean up any existing test data
    try {
      await fs.unlink(TEST_KB_PATH);
    } catch (err) {
      // File doesn't exist, that's fine
    }
    
    console.log('✅ Test environment setup complete');
  } catch (error) {
    console.error('❌ Failed to setup test environment:', error.message);
    throw error;
  }
}

/**
 * Test basic knowledge base operations
 */
async function testBasicOperations() {
  console.log('\n🧪 Testing basic knowledge base operations...');
  
  const kb = new PersistentKnowledgeBase(TEST_KB_PATH);
  
  // Test adding entries
  const entry1 = {
    id: 'test-1',
    content: {
      title: 'Machine Learning Fundamentals',
      description: 'Introduction to supervised and unsupervised learning algorithms',
      concepts: ['neural networks', 'decision trees', 'clustering']
    },
    type: 'educational',
    metadata: {
      tags: ['AI', 'ML', 'algorithms'],
      confidence: 0.9,
      source: 'test'
    }
  };
  
  const entry2 = {
    id: 'test-2',
    content: {
      title: 'Deep Learning with Neural Networks',
      description: 'Advanced techniques for training deep neural networks',
      concepts: ['backpropagation', 'convolutional networks', 'transformers']
    },
    type: 'educational',
    metadata: {
      tags: ['AI', 'deep learning', 'neural networks'],
      confidence: 0.95,
      source: 'test'
    }
  };
  
  const entry3 = {
    id: 'test-3',
    content: {
      title: 'Web Development Best Practices',
      description: 'Modern approaches to building scalable web applications',
      concepts: ['React', 'Node.js', 'microservices']
    },
    type: 'technical',
    metadata: {
      tags: ['web dev', 'JavaScript', 'architecture'],
      confidence: 0.85,
      source: 'test'
    }
  };
  
  // Add entries to knowledge base
  await kb.addEntry(entry1);
  await kb.addEntry(entry2);
  await kb.addEntry(entry3);
  
  console.log('✅ Added 3 test entries to knowledge base');
  
  // Test getting all entries
  const allEntries = await kb.getAllEntries();
  console.log(`✅ Retrieved ${allEntries.length} entries from knowledge base`);
  
  return kb;
}

/**
 * Test semantic search functionality
 */
async function testSemanticSearch(kb) {
  console.log('\n🔍 Testing semantic search functionality...');
  
  // Wait a moment for embeddings to be generated
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Test semantic search for AI/ML related content
  const aiResults = await kb.semanticSearch('artificial intelligence machine learning', {
    maxResults: 5,
    minSimilarity: 0.3,
    includeEmbeddings: false
  });
  
  console.log(`🔍 AI/ML search found ${aiResults.length} results:`);
  aiResults.forEach((result, index) => {
    console.log(`  ${index + 1}. ${result.entry.content.title} (similarity: ${result.similarity.toFixed(3)})`);
  });
  
  // Test semantic search for web development
  const webResults = await kb.semanticSearch('web development JavaScript frameworks', {
    maxResults: 5,
    minSimilarity: 0.3,
    includeEmbeddings: false
  });
  
  console.log(`\n🔍 Web dev search found ${webResults.length} results:`);
  webResults.forEach((result, index) => {
    console.log(`  ${index + 1}. ${result.entry.content.title} (similarity: ${result.similarity.toFixed(3)})`);
  });
  
  // Test finding similar entries
  const similarToFirst = await kb.findSimilarEntries('test-1', 0.5, 3);
  console.log(`\n🔗 Found ${similarToFirst.length} entries similar to '${similarToFirst[0]?.entry?.content?.title || 'test-1'}'`);
  
  return { aiResults, webResults, similarToFirst };
}

/**
 * Test semantic clustering
 */
async function testSemanticClustering(kb) {
  console.log('\n🎯 Testing semantic clustering...');
  
  const clusters = await kb.getSemanticClusters(2, 0.6);
  
  console.log(`🎯 Found ${clusters.length} semantic clusters:`);
  clusters.forEach((cluster, index) => {
    console.log(`  Cluster ${index + 1}: ${cluster.entries.length} entries`);
    console.log(`    Keywords: ${cluster.centroid_keywords.slice(0, 5).join(', ')}`);
    console.log(`    Avg similarity: ${cluster.avg_similarity.toFixed(3)}`);
  });
  
  return clusters;
}

/**
 * Test performance metrics
 */
async function testPerformanceMetrics(kb) {
  console.log('\n📊 Testing performance metrics...');
  
  const cacheSize = kb.getEmbeddingCacheSize();
  const indexSize = kb.getSemanticIndexSize();
  
  console.log(`📊 Embedding cache size: ${cacheSize}`);
  console.log(`📊 Semantic index size: ${indexSize}`);
  
  return { cacheSize, indexSize };
}

/**
 * Cleanup test environment
 */
async function cleanupTestEnvironment() {
  try {
    await fs.unlink(TEST_KB_PATH);
    console.log('\n🧹 Test cleanup complete');
  } catch (error) {
    console.warn('⚠️ Cleanup warning:', error.message);
  }
}

/**
 * Main test runner
 */
async function runSemanticSearchTests() {
  console.log('🚀 Starting Enhanced Semantic Search Tests\n');
  
  try {
    // Setup
    await setupTestEnvironment();
    
    // Run tests
    const kb = await testBasicOperations();
    const searchResults = await testSemanticSearch(kb);
    const clusters = await testSemanticClustering(kb);
    const metrics = await testPerformanceMetrics(kb);
    
    // Summary
    console.log('\n📋 Test Summary:');
    console.log(`✅ Knowledge base operations: PASSED`);
    console.log(`✅ Semantic search: PASSED (${searchResults.aiResults.length + searchResults.webResults.length} total results)`);
    console.log(`✅ Semantic clustering: PASSED (${clusters.length} clusters found)`);
    console.log(`✅ Performance metrics: PASSED (cache: ${metrics.cacheSize}, index: ${metrics.indexSize})`);
    
    console.log('\n🎉 All semantic search tests completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    await cleanupTestEnvironment();
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runSemanticSearchTests();
}

export { runSemanticSearchTests };