#!/usr/bin/env node

// Test script for Context7 integration
import { searchLibraries, fetchLibraryDocumentation } from './dist/tools/context7-client.js';

async function testContext7Integration() {
  console.log('🔍 Testing Context7 Library Search Integration');
  console.log('=' .repeat(50));
  
  try {
    // Test 1: Search for React libraries
    console.log('\n📚 Test 1: Searching for React libraries...');
    const reactResults = await searchLibraries('react hooks');
    console.log(`Found ${reactResults.results.length} results for "react hooks"`);
    if (reactResults.error) {
      console.log(`❌ Error: ${reactResults.error}`);
    } else {
      console.log('✅ Search successful');
      if (reactResults.results.length > 0) {
        console.log('Sample result:', reactResults.results[0]);
      }
    }
    
    // Test 2: Search for Python libraries
    console.log('\n🐍 Test 2: Searching for Python libraries...');
    const pythonResults = await searchLibraries('python machine learning');
    console.log(`Found ${pythonResults.results.length} results for "python machine learning"`);
    if (pythonResults.error) {
      console.log(`❌ Error: ${pythonResults.error}`);
    } else {
      console.log('✅ Search successful');
    }
    
    // Test 3: Try to fetch documentation for a common library
    console.log('\n📖 Test 3: Fetching React documentation...');
    const reactDocs = await fetchLibraryDocumentation('react', { tokens: 500 });
    if (reactDocs === null) {
      console.log('❌ No documentation available');
    } else if (reactDocs.includes('Error')) {
      console.log(`❌ Error: ${reactDocs}`);
    } else {
      console.log('✅ Documentation fetched successfully');
      console.log(`Content length: ${reactDocs.length} characters`);
      console.log('Sample content:', reactDocs.substring(0, 200) + '...');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
  
  console.log('\n' + '=' .repeat(50));
  console.log('🎯 Context7 integration test completed!');
}

// Run the test
testContext7Integration().catch(console.error);
