// Comprehensive test to trace the exact toLowerCase error
const fs = require('fs');
const path = require('path');

console.log('🔍 Tracing toLowerCase error in cognitive-architect...');
console.log('=' .repeat(60));

// Test 1: Check if the compiled JavaScript files exist
const distPath = path.join(__dirname, 'dist');
const srcPath = path.join(__dirname, 'src');

console.log('\n📁 Checking file structure:');
console.log('dist exists:', fs.existsSync(distPath));
console.log('src exists:', fs.existsSync(srcPath));

// Test 2: Try to load the DynamicReasoningEngine
try {
  console.log('\n🔧 Attempting to load DynamicReasoningEngine...');
  const enginePath = path.join(distPath, 'src', 'core', 'DynamicReasoningEngine.js');
  console.log('Engine path:', enginePath);
  console.log('Engine file exists:', fs.existsSync(enginePath));
  
  if (fs.existsSync(enginePath)) {
    console.log('\n📄 Reading engine file content (first 500 chars):');
    const content = fs.readFileSync(enginePath, 'utf8');
    console.log(content.substring(0, 500) + '...');
    
    // Try to require it
    console.log('\n⚡ Attempting to require the engine...');
    const { DynamicReasoningEngine } = require(enginePath);
    console.log('✅ Engine loaded successfully');
    
    // Test 3: Try to instantiate and call methods that use toLowerCase
    console.log('\n🧪 Testing toLowerCase methods...');
    const engine = new DynamicReasoningEngine();
    
    // Test rankResultsByRelevance with problematic data
    console.log('\n🎯 Testing rankResultsByRelevance with null/undefined data...');
    const testDecomposition = {
      objectives: [null, undefined, '', 'valid objective'],
      entities: [null, undefined, '', 'valid entity']
    };
    
    try {
      // This should trigger the toLowerCase error if not fixed
      const result = engine.rankResultsByRelevance([], testDecomposition);
      console.log('✅ rankResultsByRelevance passed with null/undefined data');
    } catch (error) {
      console.log('❌ rankResultsByRelevance failed:', error.message);
      console.log('Stack trace:', error.stack);
    }
    
    // Test calculateAlignmentScore with null problem
    console.log('\n🎯 Testing calculateAlignmentScore with null problem...');
    try {
      const score = engine.calculateAlignmentScore(null, 'test objective');
      console.log('✅ calculateAlignmentScore passed with null problem');
    } catch (error) {
      console.log('❌ calculateAlignmentScore failed:', error.message);
      console.log('Stack trace:', error.stack);
    }
    
  } else {
    console.log('❌ Engine file does not exist at expected path');
  }
  
} catch (error) {
  console.log('❌ Failed to load DynamicReasoningEngine:', error.message);
  console.log('Stack trace:', error.stack);
}

// Test 4: Search for toLowerCase usage in compiled files
console.log('\n🔍 Searching for toLowerCase usage in dist files...');
function searchToLowerCase(dir) {
  const files = fs.readdirSync(dir);
  
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat.isDirectory()) {
      searchToLowerCase(filePath);
    } else if (file.endsWith('.js')) {
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n');
      
      lines.forEach((line, index) => {
        if (line.includes('toLowerCase()') && !line.includes('//')) {
          console.log(`📍 Found toLowerCase in ${filePath}:${index + 1}`);
          console.log(`   ${line.trim()}`);
        }
      });
    }
  });
}

if (fs.existsSync(distPath)) {
  searchToLowerCase(distPath);
}

console.log('\n' + '=' .repeat(60));
console.log('🏁 Trace complete. Check output above for toLowerCase errors.');