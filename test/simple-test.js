import { contextEngine, qualityEngine } from '../prompts/BasePromptSystem.js';

console.log('🎯 Testing Base Prompt System...');
console.log('Available templates:', contextEngine.listTemplates().length);
console.log('Templates:', contextEngine.listTemplates().map(t => t.name));
console.log('✅ Base Prompt System loaded successfully!');
