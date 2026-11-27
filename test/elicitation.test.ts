import { EnhancedCognitiveProcessor, type EnhancedCognitiveInput, type ElicitationRequest } from '../prompts/CognitiveIntegration.js';
import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

describe('EnhancedCognitiveProcessor Elicitation', () => {
    let processor: EnhancedCognitiveProcessor;
    let mockOriginalProcessor: (input: any) => Promise<any>;

    beforeEach(() => {
        processor = new EnhancedCognitiveProcessor();
        mockOriginalProcessor = async (input: any) => ({
            solution_summary: "Mock solution",
            cognitive_trace: [],
            tools_used_internally: [],
            final_confidence_score: 1.0,
            processing_time_ms: 10,
            quality_metrics: {
                overallScore: 1.0,
                completeness: 1.0,
                clarity: 1.0,
                actionability: 1.0,
                contextRelevance: 1.0,
                accuracy: 1.0,
            },
            context_used: {
                sessionId: "test",
                domain: "test",
                clientType: "test",
                previousSessions: [],
                userPreferences: {},
                workspaceContext: {},
                currentProblemType: "test"
            },
            base_prompt_applied: "test",
            template_id: "test",
        });
    });

    it('should return an ElicitationRequest if problem_statement is missing', async () => {
        const input: EnhancedCognitiveInput = {
            problem_statement: ""
        };

        try {
            await processor.processEnhancedCognitive(input, mockOriginalProcessor);
            assert.fail("processEnhancedCognitive should have thrown an ELICITATION_REQUIRED error");
        } catch (error: any) {
            assert.match(error.message, /ELICITATION_REQUIRED:/);
            const elicitationRequest: ElicitationRequest = JSON.parse(error.message.replace("ELICITATION_REQUIRED:", ""));
            assert.equal(elicitationRequest.method, "elicitation/create");
            assert.equal(elicitationRequest.params.requestedSchema.required?.includes("problem_statement"), true);
        }
    });

    it('should return an ElicitationRequest if focus_areas is missing', async () => {
        const input: EnhancedCognitiveInput = {
            problem_statement: "Design a microservice architecture"
        };

        try {
            await processor.processEnhancedCognitive(input, mockOriginalProcessor);
            assert.fail("processEnhancedCognitive should have thrown an ELICITATION_REQUIRED error");
        } catch (error: any) {
            assert.match(error.message, /ELICITATION_REQUIRED:/);
            const elicitationRequest: ElicitationRequest = JSON.parse(error.message.replace("ELICITATION_REQUIRED:", ""));
            assert.equal(elicitationRequest.method, "elicitation/create");
            assert.match(elicitationRequest.params.requestedSchema.properties.focus_areas.description, /What specific areas should I focus on\?/);
        }
    });

    it('should return an ElicitationRequest for cloud_provider if microservices and no preference', async () => {
        const input: EnhancedCognitiveInput = {
            problem_statement: "Design a microservice architecture",
            focus_areas: ["scalability"],
            session_context: { user_preferences: {} }
        };

        try {
            await processor.processEnhancedCognitive(input, mockOriginalProcessor);
            assert.fail("processEnhancedCognitive should have thrown an ELICITATION_REQUIRED error");
        } catch (error: any) {
            assert.match(error.message, /ELICITATION_REQUIRED:/);
            const elicitationRequest: ElicitationRequest = JSON.parse(error.message.replace("ELICITATION_REQUIRED:", ""));
            assert.equal(elicitationRequest.method, "elicitation/create");
            assert.ok(elicitationRequest.params.requestedSchema.properties.cloud_provider);
            assert.deepEqual(elicitationRequest.params.requestedSchema.properties.cloud_provider.enum, ["aws", "azure", "gcp", "on-premise"]);
        }
    });

    it('should proceed with processing if no elicitation is needed', async () => {
        const input: EnhancedCognitiveInput = {
            problem_statement: "Design a simple web application",
            focus_areas: ["frontend"],
            session_context: { user_preferences: { cloud_provider: "aws" } } // Even if not directly used, satisfies the check
        };

        const result = await processor.processEnhancedCognitive(input, mockOriginalProcessor);
        assert.ok('solution_summary' in result);
        assert.equal(result.solution_summary, "Mock solution");
    });
});
