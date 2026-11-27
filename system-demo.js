#!/usr/bin/env node

/**
 * 🧠 Cognitive Architect - Semantic Code Intelligence Demo
 * 
 * This demo showcases the advanced AI-powered features that automatically
 * index your codebase with embeddings and provide semantic search capabilities.
 */

import { PrecognitiveAgentSystem } from './agents/precog-system.js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

class SemanticSearchDemo {
  constructor() {
    this.precogSystem = null;
    this.initialized = false;
  }

  async initialize(apiKey = 'demo-api-key') {
    console.log('🔮 Initializing Semantic Code Intelligence System...\n');
    
    this.precogSystem = new PrecognitiveAgentSystem(apiKey);
    
    // Initialize with sample project context
    const currentProject = this.scanCurrentProject();
    const context = {
      session_history: [
        'Created React component for user authentication',
        'Added TypeScript interfaces for API responses',
        'Implemented caching strategy for performance optimization',
        'Refactored authentication middleware to use JWT tokens',
        'Added comprehensive error handling for edge cases'
      ],
      user_patterns: [],
      project_context: currentProject.embeddings,
      recent_actions: ['indexing codebase', 'generating embeddings', 'building semantic search'],
      workspace_state: {
        totalFiles: currentProject.fileCount,
        languages: currentProject.languages,
        technologies: currentProject.technologies
      }
    };

    await this.precogSystem.initializePrecogSystem(context);
    this.initialized = true;
    
    console.log(`✅ System initialized!`);
    console.log(`📊 Indexed ${currentProject.fileCount} files across ${currentProject.languages.length} languages`);
    console.log(`🎯 Technologies detected: ${currentProject.technologies.join(', ')}\n`);
  }

  scanCurrentProject() {
    const projectRoot = __dirname;
    const files = [];
    const embeddings = [];
    const languages = new Set();
    const technologies = new Set();

    function scanDirectory(dir, prefix = '') {
      if (!fs.existsSync(dir)) return;
      
      const items = fs.readdirSync(dir, { withFileTypes: true });
      items.forEach(item => {
        const fullPath = path.join(dir, item.name);
        const relPath = path.join(prefix, item.name);
        
        if (item.isDirectory() && !item.name.startsWith('node_modules') && !item.name.startsWith('.')) {
          scanDirectory(fullPath, relPath);
        } else if (item.isFile() && this.isSourceFile(item.name)) {
          try {
            const content = fs.readFileSync(fullPath, 'utf8');
            const excerpt = content.slice(0, 2000); // First 2000 chars for context
            
            files.push({
              path: relPath,
              content: excerpt,
              size: content.length
            });

            // Generate basic embedding (simplified approach)
            embeddings.push({
              text: `${item.name}: ${this.extractSemanticContent(excerpt)}`,
              vector: this.generateMockVector(),
              metadata: { file: relPath, type: this.getFileType(item.name) }
            });

            languages.add(this.getFileType(item.name));
            
            // Detect technologies/frameworks
            const techDetection = this.detectTechnologies(content);
            techDetection.forEach(tech => technologies.add(tech));
            
          } catch (error) {
            // Skip unreadable files
          }
        }
      });
    }

    scanDirectory(projectRoot);
    
    return {
      files,
      embeddings,
      fileCount: files.length,
      languages: Array.from(languages),
      technologies: Array.from(technologies)
    };
  }

  isSourceFile(filename) {
    const extensions = ['.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.go', '.rs', '.rb', '.php'];
    return extensions.some(ext => filename.endsWith(ext));
  }

  getFileType(filename) {
    const ext = path.extname(filename).toLowerCase();
    const typeMap = {
      '.js': 'JavaScript',
      '.ts': 'TypeScript',
      '.jsx': 'React',
      '.tsx': 'React TypeScript',
      '.py': 'Python',
      '.java': 'Java',
      '.cpp': 'C++',
      '.c': 'C',
      '.go': 'Go',
      '.rs': 'Rust',
      '.rb': 'Ruby',
      '.php': 'PHP'
    };
    return typeMap[ext] || ext.slice(1).toUpperCase();
  }

  extractSemanticContent(content) {
    // Extract important semantic content for embeddings
    return content
      .replace(/\/\*[\s\S]*?\*\//g, '') // Remove block comments
      .replace(/\/\/.*$/gm, '') // Remove line comments
      .replace(/\s+/g, ' ') // Normalize whitespace
      .trim()
      .slice(0, 500); // First 500 meaningful chars
  }

  detectTechnologies(content) {
    const technologies = [];
    const techMap = {
      'React': /(?:React\s*\.\s*[A-Z][a-zA-Z]+(?:\s*\()|import\s+\w+\s+from\s+['"]react['"]|class\s+\w+\s+extends\s+React\.Component)/,
      'TypeScript': /:\s*\w+(\[\])?\s*(=>|{|\))/,
      'Node.js': /require\s*\(\s*['"][a-z-]+['"]\s*\)|import\s+\w+\s+from\s+['"][a-z-]+['"];/,
      'Express': /express\s*\(\s*\)|app\s*\.\s*(get|post|put|delete)\s*\(/,
      'MongoDB': /mongoose|mongodb:\/\/|\.collection\s*\(/,
      'Redis': /redis\s*\.\s*(get|set)|redis\s*\(\s*\{\s*host\s*:/,
      'Docker': /FROM\s+\w+:|docker\s+build\s+/,
      'Jest': /describe\s*\(\s*['"]|test\s*\(\s*['"]|expect\s*\(/,
      'ESLint': /config\.eslint|\/\*\s*eslint|\/\/\s*eslint/
    };

    Object.entries(techMap).forEach(([tech, pattern]) => {
      if (pattern.test(content)) technologies.push(tech);
    });

    return technologies;
  }

  generateMockVector() {
    // Generate a mock vector for demonstration (in real system, this would be from AI)
    return Array.from({ length: 768 }, () => Math.random() * 2 - 1);
  }

  async performSemanticSearch(query, limit = 5) {
    if (!this.initialized) {
      console.log('System not initialized. Please run initialize() first.');
      return;
    }

    console.log(`🔍 Performing semantic search for: "${query}"\n`);

    const results = await this.precogSystem.searchContext(query, limit);

    if (results.length === 0) {
      console.log('No relevant results found.');
      return;
    }

    console.log(`Found ${results.length} relevant results:\n`);
    
    results.forEach((result, index) => {
      console.log(`${index + 1}. **${result.category}** (Similarity: ${(result.similarity * 100).toFixed(1)}%)`);
      console.log(`   ${result.text.slice(0, 150)}${result.text.length > 150 ? '...' : ''}`);
      console.log('');
    });

    return results;
  }

  async generateCodePredictions(context) {
    if (!this.initialized) {
      console.log('System not initialized. Please run initialize() first.');
      return;
    }

    console.log(`🎯 Generating AI predictions for context: "${context}"\n`);

    const predictions = await this.precogSystem.generatePrecogPredictions(context, {
      currentFile: 'main.js',
      framework: 'Node.js',
      taskType: 'refactoring'
    });

    console.log(`Generated ${predictions.length} intelligent predictions:\n`);

    predictions.forEach(pred => {
      console.log(`🔮 **${pred.prediction_type.toUpperCase()}** by ${pred.agent_id.toUpperCase()}`);
      console.log(`   Confidence: ${(pred.confidence * 100).toFixed(1)}%`);
      console.log(`   Horizon: ${pred.time_horizon}`);
      console.log(`   Prediction: ${pred.prediction}`);
      
      if (pred.recommended_actions && pred.recommended_actions.length > 0) {
        console.log(`   Recommended Actions:`);
        pred.recommended_actions.forEach(action => console.log(`     • ${action}`));
      }
      
      if (pred.supporting_evidence && pred.supporting_evidence.length > 0) {
        console.log(`   Supporting Evidence: ${pred.supporting_evidence.slice(0, 2).join(', ')}`);
      }
      
      console.log('');
    });

    return predictions;
  }

  showSystemStatus() {
    if (!this.initialized) {
      console.log('System not initialized.');
      return;
    }

    const status = this.precogSystem.getSystemStatus();
    
    console.log('📊 **Cognitive System Status**\n');
    console.log(`Active Agents: ${status.active_agents}/${status.total_agents}`);
    console.log(`Context Banks: ${status.context_banks.join(', ')}`);
    console.log(`Total Embeddings: ${status.total_embeddings}`);
    console.log(`Recent Predictions: ${status.recent_predictions.length}`);
    console.log(`Prediction History: ${status.prediction_history_size} entries\n`);

    return status;
  }

  async demonstrateCapabilities() {
    console.log('🚀 **Cognitive Architect Semantic Search Demo**\n');
    console.log('=' .repeat(60));
    
    await this.initialize();
    
    console.log('\n📋 **System Status**');
    this.showSystemStatus();
    
    console.log('\n1️⃣ **Automatic Codebase Indexing Demo**');
    console.log('-'.repeat(40));
    await this.performSemanticSearch('authentication middleware');
    
    console.log('\n2️⃣ **AI-Powered Code Understanding Demo**');
    console.log('-'.repeat(40));
    await this.generateCodePredictions('I need to refactor the authentication system');
    
    console.log('\n3️⃣ **Semantic Search Demo**');
    console.log('-'.repeat(40));
    await this.performSemanticSearch('performance optimization', 3);
    
    console.log('\n4️⃣ **Technology Trend Analysis**');
    console.log('-'.repeat(40));
    await this.generateCodePredictions('Should we adopt microservices architecture for our Node.js application?');
    
    console.log('\n✨ **Demo Complete!**');
    console.log('The Cognitive Architect system provides:');
    console.log('  • Automatic codebase indexing with AI embeddings');
    console.log('  • Real-time semantic search across your entire project');
    console.log('  • AI-powered code understanding and refactoring suggestions');
    console.log('  • Precognitive predictions for technology trends');
    console.log('  • Intelligent recommendations based on your codebase patterns');
  }
}

// Run the demo
const demo = new SemanticSearchDemo();
if (process.argv.includes('--demo')) {
  await demo.demonstrateCapabilities();
} else if (process.argv.includes('--search')) {
  const query = process.argv[process.argv.indexOf('--search') + 1] || 'patterns';
  await demo.initialize();
  await demo.performSemanticSearch(query);
}

export { SemanticSearchDemo };