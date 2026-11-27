// Fix for the toLowerCase() error in DynamicReasoningEngine.js
// This script will patch the selectOptimalToolsImpl function to handle undefined values

import fs from 'fs';
import path from 'path';

const filePath = 'c:\\Users\\Admin\\Documents\\GitHub\\cognitive-architect\\dist\\src\\core\\DynamicReasoningEngine.js';

// Read the current file
const content = fs.readFileSync(filePath, 'utf8');

// Find and replace the problematic function
const oldFunction = `    async selectOptimalToolsImpl(requirements, context) {
        // Basic implementation: return all tools that match the requirements by name
        // In a more advanced scenario, this would involve semantic matching, cost analysis, etc.
        const selectedTools = [];
        for (const req of requirements) {
            // Check if any available tool name contains the requirement string (case-insensitive)
            const matchingTools = Array.from(this.registeredTools.keys()).filter(toolName => toolName && typeof toolName === 'string' && toolName.toLowerCase().includes(req.toLowerCase()));
            selectedTools.push(...matchingTools);
        }`;

const newFunction = `    async selectOptimalToolsImpl(requirements, context) {
        // Basic implementation: return all tools that match the requirements by name
        // In a more advanced scenario, this would involve semantic matching, cost analysis, etc.
        const selectedTools = [];
        
        // Filter out undefined/null requirements and ensure they are strings
        const validRequirements = (requirements || []).filter(req => req != null && typeof req === 'string');
        
        for (const req of validRequirements) {
            // Check if any available tool name contains the requirement string (case-insensitive)
            const matchingTools = Array.from(this.registeredTools.keys()).filter(toolName => 
                toolName && 
                typeof toolName === 'string' && 
                typeof req === 'string' && 
                toolName.toLowerCase().includes(req.toLowerCase())
            );
            selectedTools.push(...matchingTools);
        }`;

// Replace the function
const updatedContent = content.replace(oldFunction, newFunction);

// Write back to file
fs.writeFileSync(filePath, updatedContent, 'utf8');

console.log('✅ Fixed toLowerCase() error in DynamicReasoningEngine.js');
console.log('🔧 Added defensive checks for undefined requirements');
console.log('📍 Location: selectOptimalToolsImpl function, line ~1246');
console.log('🛡️ Now filtering out null/undefined values before toLowerCase() calls');