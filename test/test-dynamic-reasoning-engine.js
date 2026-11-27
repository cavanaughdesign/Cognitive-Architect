import 'dotenv/config';
import { initializeCognitiveArchitect } from '../dist/startup-initialization.js';
import DynamicReasoningEngine from '../dist/src/core/DynamicReasoningEngine.js';
import { PersistentKnowledgeBase } from '../dist/knowledge/KnowledgeBase.js';
import { EnhancedPrecognitiveAgentSystem } from '../dist/agents/enhanced-precog-system.js';

async function main() {
  console.log('🧪 Starting Dynamic Reasoning Engine test...');

  try {
    const startupConfig = {
      enableEnhancedPrecogs: true,
      enableLegacyPrecogs: false,
      enableMinorityReport: false,
      enableTodoFeature: true,
      geminiApiKey: process.env.GEMINI_API_KEY,
    };

    const { enhancedPrecogSystem, knowledgeBase } = await initializeCognitiveArchitect(startupConfig);

    if (!enhancedPrecogSystem || !knowledgeBase) {
      throw new Error('Failed to initialize cognitive architect components.');
    }

    const llmInterface = {
        generateText: async (prompt) => {
            console.log('Mock LLM prompt:', prompt);
            if (prompt.includes('Decompose the following problem')) {
                return JSON.stringify({
                    objectives: ["Test the dynamic reasoning engine"],
                    subProblems: ["Setup test environment", "Execute test cases", "Validate results"],
                    entities: ["DynamicReasoningEngine", "Test Case", "Validation"],
                    constraints: ["Must run in CI", "Should not require external services"],
                    successMetrics: ["All test cases pass", "Code coverage > 80%"],
                });
            }
            return JSON.stringify({
                objectives: ["Mocked objective for research"],
                subProblems: [],
                entities: [],
                constraints: [],
                successMetrics: [],
            });
        }
    };

    console.log('🧠 Instantiating DynamicReasoningEngine...');
    const reasoningEngine = new DynamicReasoningEngine(enhancedPrecogSystem, knowledgeBase, llmInterface);
    console.log('✅ DynamicReasoningEngine instantiated.');

    const problemStatement = "Test and demonstrate the enhanced cognitive architecture capabilities of the DynamicReasoningEngine.";

    console.log('\n🚀 Testing Problem Decomposition...');
    const decomposition = await reasoningEngine.decomposeProblem(problemStatement);
    console.log('✅ Decomposition Result:', decomposition);

    console.log('\n🚀 Testing Research Performance...');
    const researchResult = await reasoningEngine.performResearch(decomposition);
    console.log('✅ Research Result:', researchResult);

    console.log('\n🚀 Testing Solution Generation...');
    const solution = await reasoningEngine.generateSolution(decomposition, researchResult);
    console.log('✅ Solution Proposal:', solution);

    console.log('\n🚀 Testing Solution Validation...');
    const validation = await reasoningEngine.validateSolution(solution, decomposition, researchResult);
    console.log('✅ Validation Report:', validation);

    console.log('\n🚀 Testing Insight Synthesis...');
    const synthesis = await reasoningEngine.synthesizeInsights(decomposition, researchResult, solution, validation);
    console.log('✅ Synthesis Result:', synthesis);

    console.log('\n\n✅ All Dynamic Reasoning Engine tests passed!');

  } catch (error) {
    console.error('❌ An error occurred during the test:', error);
    process.exit(1);
  }
}

main();