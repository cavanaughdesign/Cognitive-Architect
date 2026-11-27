"use strict";
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
Object.defineProperty(exports, "__esModule", { value: true });
var KnowledgeBase_js_1 = require("../knowledge/KnowledgeBase.js");
// Create a dummy knowledge base instance
var kb = new KnowledgeBase_js_1.PersistentKnowledgeBase('./data/knowledge_test');
// Add some dummy entries to ensure the graphQuery has something to work with
var entry1 = {
    type: 'fact',
    content: { name: 'Entry 1', description: 'This is a test entry.' },
    metadata: {
        timestamp: new Date().toISOString(),
        source: 'test-script',
        confidence: 0.9,
        tags: ['test', 'fact'],
        relationships: [],
    },
};
var entry2 = {
    type: 'solution',
    content: { name: 'Entry 2', description: 'Another test entry.' },
    metadata: {
        timestamp: new Date().toISOString(),
        source: 'test-script',
        confidence: 0.8,
        tags: ['test', 'solution'],
        relationships: [],
    },
};
var id1 = kb.addEntry(entry1);
var id2 = kb.addEntry(entry2);
// Add a relationship between entry1 and entry2
kb.updateEntry(id1, {
    metadata: __assign(__assign({}, entry1.metadata), { relationships: [id2] }),
});
kb.updateEntry(id2, {
    metadata: __assign(__assign({}, entry2.metadata), { relationships: [id1] }),
});
// Test queries
console.log('--- Running graphQuery tests ---');
// Test 1: Simple node match by type
console.log('\nQuery 1: MATCH (n:fact) RETURN n');
var result1 = kb.graphQuery('MATCH (n:fact) RETURN n');
console.log('Result 1 nodes:', result1.nodes.map(function (n) { return n.id; }));
console.log('Result 1 edges:', result1.edges);
console.log('Result 1 results:', result1.results);
// Test 2: Node and relationship match
console.log('\nQuery 2: MATCH (n)-[:RELATED_TO]->(m) WHERE n.type="fact" RETURN n,m');
var result2 = kb.graphQuery('MATCH (n)-[:RELATED_TO]->(m) WHERE n.type="fact" RETURN n,m');
console.log('Result 2 nodes:', result2.nodes.map(function (n) { return n.id; }));
console.log('Result 2 edges:', result2.edges);
console.log('Result 2 results:', result2.results);
console.log('\n--- graphQuery tests complete ---');
