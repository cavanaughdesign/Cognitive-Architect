// Test script to verify knowledge base functionality is working
import { add_knowledge, query_knowledge } from '../tools/tool_wrappers.js';

async function testKnowledgeBase() {
    console.log('Testing knowledge base functionality...');
    
    // Test 1: Add a knowledge entry
    console.log('\n1. Adding test knowledge entry...');
    try {
        const entryId = await add_knowledge(
            'Cognitive Architect is a system for enhanced AI reasoning and problem-solving',
            'fact',
            ['cognitive', 'ai', 'reasoning'],
            { confidence: 0.9, source: 'test' }
        );
        console.log(`✓ Added entry with ID: ${entryId}`);
    } catch (error) {
        console.error('✗ Failed to add knowledge:', error);
        return false;
    }
    
    // Test 2: Query for the added entry
    console.log('\n2. Querying for the test entry...');
    try {
        const results = await query_knowledge('cognitive architect');
        console.log(`✓ Query returned ${results.totalMatches} matches`);
        if (results.totalMatches > 0) {
            console.log('✓ Found matching entries:');
            results.entries.forEach((entry, index) => {
                console.log(`  ${index + 1}. ${entry.content} (confidence: ${entry.metadata.confidence})`);
            });
        } else {
            console.log('✗ No entries found - knowledge base inconsistency detected');
            return false;
        }
    } catch (error) {
        console.error('✗ Failed to query knowledge:', error);
        return false;
    }
    
    // Test 3: Query with specific tags
    console.log('\n3. Querying with specific tags...');
    try {
        const tagResults = await query_knowledge({ tags: ['cognitive'] });
        console.log(`✓ Tag query returned ${tagResults.totalMatches} matches`);
        return true;
    } catch (error) {
        console.error('✗ Failed to query by tags:', error);
        return false;
    }
}

// Run the test
testKnowledgeBase()
    .then(success => {
        if (success) {
            console.log('\n🎉 Knowledge base functionality test PASSED!');
            console.log('The global instance fix is working correctly.');
        } else {
            console.log('\n❌ Knowledge base functionality test FAILED!');
            console.log('There may still be issues with the global instance implementation.');
        }
    })
    .catch(error => {
        console.error('Test execution error:', error);
    });