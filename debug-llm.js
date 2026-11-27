import { config } from 'dotenv';
import { getLLMInterface } from './dist/src/core/llm-interface.js';

// Load environment variables
config();

async function testLLM() {
  try {
    const llm = getLLMInterface();
    
    const prompt = `You are an AI assistant that analyzes problems and returns structured data.

Problem: "Create a simple web application"

You MUST respond with valid JSON that matches this exact structure:
{
  "objectives": ["string array of main goals"],
  "subProblems": ["string array of smaller problems"],
  "entities": ["string array of key components"],
  "constraints": ["string array of limitations"],
  "successMetrics": ["string array of success criteria"]
}

IMPORTANT: Return ONLY the JSON object, no other text, no explanations, no prefixes like "Generated:" or "Here is:". Just the raw JSON.`;

    console.log('Sending prompt to LLM...');
    const response = await llm.generateText(prompt);
    console.log('Raw LLM Response:');
    console.log('---START---');
    console.log(response);
    console.log('---END---');
    
    // Test JSON parsing
    try {
      const parsed = JSON.parse(response);
      console.log('\nSuccessfully parsed JSON:');
      console.log(JSON.stringify(parsed, null, 2));
    } catch (parseError) {
      console.log('\nJSON Parse Error:', parseError.message);
      
      // Try extracting JSON
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        console.log('\nFound JSON pattern:');
        console.log(jsonMatch[0]);
        try {
          const extracted = JSON.parse(jsonMatch[0]);
          console.log('\nSuccessfully extracted and parsed JSON:');
          console.log(JSON.stringify(extracted, null, 2));
        } catch (extractError) {
          console.log('\nExtracted JSON Parse Error:', extractError.message);
        }
      } else {
        console.log('\nNo JSON pattern found in response');
      }
    }
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

testLLM();