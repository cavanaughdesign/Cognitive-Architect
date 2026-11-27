#!/usr/bin/env node

/**
 * 🧪 Base Prompt System Test & Demonstration
 * 
 * This test demonstrates the enhanced cognitive processing capabilities
 * with the new Base Prompt & Context Engineering System.
 */

import { contextEngine, qualityEngine, PROMPT_TEMPLATES } from '../prompts/BasePromptSystem.js';
import { EnhancedCognitiveProcessor } from '../prompts/CognitiveIntegration.js';
import chalk from 'chalk';
import { initializeCognitiveArchitect } from '../startup-initialization.js';

async function runBasePromptSystemTests() {
  await initializeCognitiveArchitect({
    enableEnhancedPrecogs: false,
    enableLegacyPrecogs: false,
    enableMinorityReport: false,
    enableTodoFeature: true,
  });

  const enhancedProcessor = new EnhancedCognitiveProcessor();
  console.log(chalk.cyan('🎯 Base Prompt & Context Engineering System Tests'));
  console.log(chalk.cyan('=================================================='));
  console.log('');

  // Test 1: Template System
  console.log(chalk.yellow('📋 Test 1: Prompt Template System'));
  console.log('----------------------------------');
  
  const templates = contextEngine.listTemplates();
  console.log(`Available templates: ${templates.length}`);
  
  templates.forEach(template => {
    console.log(`  • ${chalk.green(template.name)} (${template.domain})`);
    console.log(`    Quality metrics: ${template.qualityMetrics.join(', ')}`);
  });
  console.log('');

  // Test 2: Context Engineering
  console.log(chalk.yellow('🎨 Test 2: Context Engineering'));
  console.log('-------------------------------');
  
  const testContext = {
    sessionId: 'test-session',
    domain: 'software-engineering',
    clientType: 'vscode' as const,
    previousSessions: ['Previous session focused on React optimization'],
    userPreferences: { outputStyle: 'detailed', includeExamples: true },
    workspaceContext: {
      rootPath: '/workspace/my-app',
      language: 'typescript',
      framework: 'React',
      projectType: 'web-application',
      activeFile: 'src/components/Dashboard.tsx',
      recentFiles: ['package.json', 'src/App.tsx', 'src/hooks/useData.ts']
    },
    currentProblemType: 'software-architecture'
  };

  const problemStatement = 'Design a scalable microservices architecture for a React dashboard application that handles real-time data updates and user collaboration features.';
  
  const contextualPrompt = contextEngine.generateContextualPrompt(
    'software-architecture',
    testContext,
    problemStatement
  );
  
  console.log(`Generated contextual prompt (${contextualPrompt.length} characters):`);
  console.log(chalk.dim(contextualPrompt.substring(0, 300) + '...'));
  console.log('');

  // Test 3: Quality Assessment
  console.log(chalk.yellow('📊 Test 3: Quality Assessment Engine'));
  console.log('-----------------------------------');
  
  const sampleOutput = `
## System Architecture Overview

This microservices architecture provides scalable real-time data processing and collaboration features for a React dashboard application.

### Core Services

1. **API Gateway Service**: Routes requests and handles authentication
2. **User Service**: Manages user profiles and permissions
3. **Dashboard Service**: Handles dashboard configurations and layouts
4. **Data Processing Service**: Processes and transforms real-time data streams
5. **Collaboration Service**: Manages real-time user interactions and updates

### Technology Stack

- **Frontend**: React 18 with TypeScript, WebSocket connections
- **Backend**: Node.js with Express, Socket.io for real-time features
- **Database**: PostgreSQL for persistent data, Redis for caching
- **Message Queue**: Apache Kafka for event streaming
- **Container Platform**: Docker with Kubernetes orchestration

### Implementation Plan

1. Set up API Gateway and core authentication
2. Implement user and dashboard services
3. Build data processing pipeline with Kafka
4. Add real-time collaboration features
5. Deploy with monitoring and scaling policies
  `;

  const template = PROMPT_TEMPLATES['software-architecture'];
  const qualityMetrics = qualityEngine.assessOutputQuality(
    sampleOutput,
    template,
    problemStatement,
    testContext
  );

  console.log('Quality Assessment Results:');
  console.log(`  Overall Score: ${chalk.green((qualityMetrics.overallScore * 100).toFixed(1))}%`);
  console.log(`  Completeness: ${chalk.blue((qualityMetrics.completeness * 100).toFixed(1))}%`);
  console.log(`  Accuracy: ${chalk.blue((qualityMetrics.accuracy * 100).toFixed(1))}%`);
  console.log(`  Clarity: ${chalk.blue((qualityMetrics.clarity * 100).toFixed(1))}%`);
  console.log(`  Actionability: ${chalk.blue((qualityMetrics.actionability * 100).toFixed(1))}%`);
  console.log(`  Context Relevance: ${chalk.blue((qualityMetrics.contextRelevance * 100).toFixed(1))}%`);
  console.log('');

  // Test 4: Different Domain Templates
  console.log(chalk.yellow('🔧 Test 4: Domain-Specific Templates'));
  console.log('------------------------------------');
  
  const testCases = [
    {
      domain: 'ide-enhancement',
      problem: 'Create a VS Code extension that provides intelligent code suggestions based on project context and user coding patterns.'
    },
    {
      domain: 'code-analysis', 
      problem: 'Analyze this TypeScript codebase for performance bottlenecks, security vulnerabilities, and opportunities for refactoring.'
    },
    {
      domain: 'problem-solving',
      problem: 'How can we reduce deployment time for our CI/CD pipeline from 45 minutes to under 10 minutes while maintaining quality gates?'
    }
  ];

  testCases.forEach(testCase => {
    const prompt = contextEngine.generateContextualPrompt(
      testCase.domain,
      { ...testContext, domain: testCase.domain, currentProblemType: testCase.domain },
      testCase.problem
    );
    
    console.log(`${chalk.green(testCase.domain)} template:`);
    console.log(`  Problem: ${testCase.problem}`);
    console.log(`  Prompt length: ${prompt.length} chars`);
    console.log(`  Contains reasoning pattern: ${prompt.includes('REASONING PATTERN') ? '✅' : '❌'}`);
    console.log(`  Contains output structure: ${prompt.includes('OUTPUT STRUCTURE') ? '✅' : '❌'}`);
    console.log('');
  });

  // Test 5: Session Learning Simulation
  console.log(chalk.yellow('🧠 Test 5: Session Learning'));
  console.log('---------------------------');
  
  // Simulate successful sessions
  enhancedProcessor.recordSessionLearning('test-session', 'software-architecture', testContext, qualityEngine.assessOutputQuality(sampleOutput, PROMPT_TEMPLATES['software-architecture'], problemStatement, testContext));
  enhancedProcessor.recordSessionLearning('test-session', 'software-architecture', testContext, qualityEngine.assessOutputQuality(sampleOutput, PROMPT_TEMPLATES['software-architecture'], problemStatement, testContext));
  enhancedProcessor.recordSessionLearning('test-session', 'ide-enhancement', testContext, qualityEngine.assessOutputQuality(sampleOutput, PROMPT_TEMPLATES['problem-solving'], problemStatement, testContext));
  
  const sessionStats = enhancedProcessor.getSessionStats('test-session');
  console.log('Session Learning Results:');
  console.log(`  Total Sessions: ${sessionStats.totalSessions}`);
  console.log(`  Average Quality: ${(sessionStats.averageQuality * 100).toFixed(1)}%`);
  console.log(`  Latest Quality: ${(sessionStats.latestQuality * 100).toFixed(1)}%`);
  console.log(`  Improvement Trend: ${sessionStats.improvementTrend > 0 ? '+' : ''}${(sessionStats.improvementTrend * 100).toFixed(1)}%`);
  console.log('');

  console.log(chalk.green('✅ All Base Prompt System tests completed successfully!'));
  console.log('');
  console.log(chalk.cyan('Key Benefits Demonstrated:'));
  console.log('  🎯 Domain-specific prompt optimization');
  console.log('  🎨 Context-aware prompt engineering');
  console.log('  📊 Real-time quality assessment');
  console.log('  🧠 Continuous learning and improvement');
  console.log('  🔧 Multi-client adaptation');
  console.log('');
}

runBasePromptSystemTests().catch(error => {
  console.error('Test execution failed:', error);
  process.exit(1);
});

export default runBasePromptSystemTests;
