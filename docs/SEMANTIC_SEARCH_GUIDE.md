# Enhanced Semantic Search Guide

## Overview

The Cognitive Architect now features advanced semantic search capabilities powered by Google's Gemini AI and vector embeddings. This enhancement transforms the knowledge base from simple text matching to intelligent, context-aware search that understands meaning and relationships.

## 🚀 Key Features

### Vector Embeddings
- **AI-Powered**: Uses Google Gemini's text-embedding-004 model
- **High Dimensional**: 768-dimension vectors for rich semantic representation
- **Cached**: Intelligent caching system with 24-hour TTL
- **Automatic**: Embeddings generated automatically when adding entries

### Semantic Search
- **Contextual Understanding**: Finds relevant content based on meaning, not just keywords
- **Similarity Scoring**: Cosine similarity with configurable thresholds
- **Hybrid Search**: Combines semantic and traditional text search
- **Filtered Results**: Support for type, tag, and metadata filtering

### Advanced Analytics
- **Semantic Clustering**: Groups related knowledge entries
- **Similar Entry Detection**: Finds entries related to a given entry
- **Performance Metrics**: Cache statistics and index monitoring
- **Relevance Scoring**: Multi-factor relevance calculation

## 📚 API Reference

### Enhanced Knowledge Base Functions

#### `add_to_knowledge_base(params)`

Adds entries with automatic semantic indexing.

```javascript
const result = await add_to_knowledge_base({
  content: {
    title: "Machine Learning Fundamentals",
    description: "Introduction to supervised learning algorithms",
    concepts: ["neural networks", "decision trees"]
  },
  type: "educational",
  metadata: {
    tags: ["AI", "ML"],
    confidence: 0.9,
    source: "research"
  }
});

// Returns:
// {
//   success: true,
//   entry_id: "uuid-generated-id",
//   semantic_indexing: true,
//   embedding_generated: true
// }
```

#### `query_knowledge_base(params)`

Performs intelligent semantic search with multiple options.

```javascript
const results = await query_knowledge_base({
  query: "artificial intelligence machine learning",
  maxResults: 10,
  minSimilarity: 0.7,
  contextFilters: {
    type: "educational",
    tags: ["AI"]
  },
  includeEmbeddings: false
});

// Returns:
// {
//   results: [...],
//   total_results: 5,
//   search_metadata: {
//     semantic_search_enabled: true,
//     embedding_cache_size: 150,
//     semantic_index_size: 45,
//     total_entries_searched: 200
//   },
//   insights: [...],
//   recommendations: [...]
// }
```

### Core PersistentKnowledgeBase Methods

#### `semanticSearch(query, options)`

Performs vector-based semantic search.

```javascript
const results = await kb.semanticSearch(
  "deep learning neural networks",
  {
    maxResults: 5,
    minSimilarity: 0.6,
    contextFilters: { type: "technical" },
    includeEmbeddings: false
  }
);
```

#### `findSimilarEntries(entryId, threshold, maxResults)`

Finds entries similar to a given entry.

```javascript
const similar = await kb.findSimilarEntries("entry-123", 0.7, 3);
```

#### `getSemanticClusters(numClusters, minSimilarity)`

Groups related entries into semantic clusters.

```javascript
const clusters = await kb.getSemanticClusters(3, 0.6);
```

## 🔧 Configuration

### Environment Variables

```bash
# Required: Google AI API Key
GEMINI_API_KEY=your_gemini_api_key_here

# Optional: Custom embedding model
EMBEDDING_MODEL=text-embedding-004

# Optional: Cache settings
EMBEDDING_CACHE_TTL=86400000  # 24 hours in milliseconds
```

### Knowledge Base Configuration

```javascript
const kb = new PersistentKnowledgeBase('/path/to/knowledge.json', {
  embeddingDimension: 768,
  semanticSimilarityThreshold: 0.7,
  embeddingCacheTTL: 24 * 60 * 60 * 1000  // 24 hours
});
```

## 🎯 Use Cases

### 1. Intelligent Documentation Search

```javascript
// Find documentation about API authentication
const authDocs = await query_knowledge_base({
  query: "API authentication security tokens",
  contextFilters: { type: "documentation" }
});
```

### 2. Code Pattern Discovery

```javascript
// Find similar code patterns
const patterns = await query_knowledge_base({
  query: "React component state management hooks",
  contextFilters: { tags: ["React", "JavaScript"] }
});
```

### 3. Knowledge Clustering

```javascript
// Group related knowledge areas
const clusters = await kb.getSemanticClusters(5, 0.6);
clusters.forEach(cluster => {
  console.log(`Topic: ${cluster.centroid_keywords.join(', ')}`);
  console.log(`Entries: ${cluster.entries.length}`);
});
```

### 4. Research Assistance

```javascript
// Find research papers on specific topics
const research = await query_knowledge_base({
  query: "transformer architecture attention mechanisms",
  contextFilters: { type: "research" },
  minSimilarity: 0.8
});
```

## 📊 Performance Optimization

### Embedding Cache

- **Automatic Caching**: Embeddings cached for 24 hours
- **Hash-Based Keys**: Content hashing prevents duplicate embeddings
- **Memory Efficient**: Only stores necessary embedding data
- **Persistent**: Cache survives application restarts

### Search Optimization

- **Threshold Tuning**: Adjust `minSimilarity` for precision vs recall
- **Result Limiting**: Use `maxResults` to control response size
- **Context Filtering**: Pre-filter by type/tags before semantic search
- **Hybrid Fallback**: Falls back to text search if semantic search fails

### Monitoring

```javascript
// Get performance metrics
const cacheSize = kb.getEmbeddingCacheSize();
const indexSize = kb.getSemanticIndexSize();
const allEntries = await kb.getAllEntries();

console.log(`Cache: ${cacheSize}, Index: ${indexSize}, Total: ${allEntries.length}`);
```

## 🧪 Testing

Run the comprehensive test suite:

```bash
node test/test_semantic_search.js
```

The test suite covers:
- Basic knowledge base operations
- Semantic search functionality
- Clustering algorithms
- Performance metrics
- Error handling

## 🔍 Troubleshooting

### Common Issues

1. **Missing API Key**
   ```
   Error: Google AI API key not found
   Solution: Set GOOGLE_AI_API_KEY environment variable
   ```

2. **Low Similarity Scores**
   ```
   Issue: Search returns no results
   Solution: Lower minSimilarity threshold (try 0.3-0.5)
   ```

3. **Slow Embedding Generation**
   ```
   Issue: First search takes long time
   Solution: Embeddings are generated on first use, subsequent searches are fast
   ```

4. **Cache Issues**
   ```
   Issue: Embeddings regenerated frequently
   Solution: Check file permissions for cache directory
   ```

### Debug Mode

Enable detailed logging:

```javascript
process.env.DEBUG_SEMANTIC_SEARCH = 'true';
```

## 🚀 Migration Guide

### From Legacy Knowledge Base

1. **Backup Existing Data**
   ```bash
   cp knowledge_base.json knowledge_base_backup.json
   ```

2. **Update Tool Calls**
   ```javascript
   // Old way
   const results = await query_knowledge_base({ query: "search term" });
   
   // New way (enhanced)
   const results = await query_knowledge_base({
     query: "search term",
     minSimilarity: 0.7,
     maxResults: 10
   });
   ```

3. **Regenerate Embeddings**
   - Embeddings are generated automatically on first access
   - No manual migration required
   - Cache builds incrementally

## 📈 Future Enhancements

- **Multi-Modal Search**: Support for image and document embeddings
- **Real-Time Learning**: Dynamic embedding updates
- **Federated Search**: Cross-knowledge-base semantic search
- **Advanced Analytics**: Trend detection and knowledge gap analysis
- **Custom Models**: Support for domain-specific embedding models

## 🤝 Contributing

To contribute to the semantic search functionality:

1. **Test Changes**: Run `node test/test_semantic_search.js`
2. **Update Documentation**: Modify this guide for new features
3. **Performance Testing**: Benchmark with large datasets
4. **Error Handling**: Add comprehensive error scenarios

---

*Enhanced Semantic Search - Transforming knowledge discovery through AI-powered understanding*