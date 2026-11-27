import { promises as fs } from 'fs';
import * as path from 'path';

/**
 * Context-Aware Precise Editing Tools
 * Provides intelligent code editing with syntax awareness and minimal invasive changes
 */

export interface CodeContext {
  filePath: string;
  language: string;
  indentation: string;
  lineEnding: '\n' | '\r\n';
  totalLines: number;
  imports: string[];
  exports: string[];
  classes: string[];
  functions: string[];
}

export interface EditLocation {
  line: number;
  column?: number;
  endLine?: number;
  endColumn?: number;
}

export interface EditOperation {
  type: 'insert' | 'replace' | 'delete' | 'append' | 'prepend';
  location: EditLocation;
  content: string;
  preserveIndentation?: boolean;
  preserveFormatting?: boolean;
}

/**
 * Analyzes file context for intelligent editing
 */
export async function analyze_file_context(args: {
  filePath: string;
}): Promise<{
  success: boolean;
  context: CodeContext;
  suggestions: string[];
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.filePath);
    const content = await fs.readFile(resolvedPath, 'utf-8');
    const lines = content.split('\n');
    
    // Detect language from extension
    const ext = path.extname(resolvedPath);
    const language = detectLanguage(ext);
    
    // Detect indentation
    const indentation = detectIndentation(content);
    
    // Detect line endings
    const lineEnding = content.includes('\r\n') ? '\r\n' : '\n';
    
    // Parse structure based on language
    const imports = extractImports(content, language);
    const exports = extractExports(content, language);
    const classes = extractClasses(content, language);
    const functions = extractFunctions(content, language);
    
    const context: CodeContext = {
      filePath: resolvedPath,
      language,
      indentation,
      lineEnding,
      totalLines: lines.length,
      imports,
      exports,
      classes,
      functions
    };
    
    const suggestions = generateEditSuggestions(context, content);
    
    return {
      success: true,
      context,
      suggestions
    };
  } catch (error: any) {
    return {
      success: false,
      context: {} as CodeContext,
      suggestions: [],
      error: error.message
    };
  }
}

/**
 * Performs context-aware precise edits with minimal changes
 */
export async function precise_edit(args: {
  filePath: string;
  operations: EditOperation[];
  dryRun?: boolean;
  backup?: boolean;
}): Promise<{
  success: boolean;
  appliedOperations: number;
  failedOperations: number;
  preview?: string;
  backupPath?: string;
  diff: string;
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.filePath);
    const originalContent = await fs.readFile(resolvedPath, 'utf-8');
    
    // Create backup if requested
    let backupPath: string | undefined;
    if (args.backup) {
      backupPath = `${resolvedPath}.backup.${Date.now()}`;
      await fs.writeFile(backupPath, originalContent);
    }
    
    // Apply operations sequentially
    let modifiedContent = originalContent;
    let appliedOperations = 0;
    let failedOperations = 0;
    
    // Sort operations by line number (descending) to avoid line shifts
    const sortedOps = [...args.operations].sort((a, b) => b.location.line - a.location.line);
    
    for (const op of sortedOps) {
      try {
        modifiedContent = applyOperation(modifiedContent, op);
        appliedOperations++;
      } catch (error) {
        failedOperations++;
        console.error(`Failed to apply operation:`, error);
      }
    }
    
    // Generate diff
    const diff = generateDiff(originalContent, modifiedContent);
    
    // Apply changes if not dry run
    if (!args.dryRun) {
      await fs.writeFile(resolvedPath, modifiedContent);
    }
    
    return {
      success: true,
      appliedOperations,
      failedOperations,
      preview: args.dryRun ? modifiedContent : undefined,
      backupPath,
      diff
    };
  } catch (error: any) {
    return {
      success: false,
      appliedOperations: 0,
      failedOperations: args.operations.length,
      diff: '',
      error: error.message
    };
  }
}

/**
 * Finds optimal insertion point for new code
 */
export async function find_insertion_point(args: {
  filePath: string;
  insertType: 'import' | 'function' | 'class' | 'method' | 'property' | 'statement';
  contextHint?: string;
  after?: string;
  before?: string;
}): Promise<{
  success: boolean;
  line: number;
  column: number;
  indentation: string;
  surroundingContext: string;
  recommendation: string;
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.filePath);
    const content = await fs.readFile(resolvedPath, 'utf-8');
    const lines = content.split('\n');
    
    const language = detectLanguage(path.extname(resolvedPath));
    const indentation = detectIndentation(content);
    
    let targetLine = 0;
    let column = 0;
    let recommendation = '';
    
    switch (args.insertType) {
      case 'import':
        // Find last import statement
        targetLine = findLastImportLine(lines, language);
        recommendation = 'Insert after last import statement';
        break;
        
      case 'function':
        if (args.after) {
          targetLine = findFunctionEnd(lines, args.after, language);
          recommendation = `Insert after function '${args.after}'`;
        } else {
          targetLine = findLastFunctionLine(lines, language);
          recommendation = 'Insert after last function';
        }
        break;
        
      case 'class':
        if (args.after) {
          targetLine = findClassEnd(lines, args.after, language);
          recommendation = `Insert after class '${args.after}'`;
        } else {
          targetLine = lines.length;
          recommendation = 'Insert at end of file';
        }
        break;
        
      case 'method':
        if (args.contextHint) {
          targetLine = findMethodInsertionPoint(lines, args.contextHint, language);
          recommendation = `Insert in class '${args.contextHint}'`;
        }
        break;
        
      default:
        targetLine = lines.length;
        recommendation = 'Insert at end of file';
    }
    
    const surroundingContext = lines.slice(Math.max(0, targetLine - 3), targetLine + 3).join('\n');
    
    return {
      success: true,
      line: targetLine,
      column,
      indentation,
      surroundingContext,
      recommendation
    };
  } catch (error: any) {
    return {
      success: false,
      line: 0,
      column: 0,
      indentation: '',
      surroundingContext: '',
      recommendation: '',
      error: error.message
    };
  }
}

/**
 * Refactors code while preserving functionality
 */
export async function smart_refactor(args: {
  filePath: string;
  refactorType: 'extract-function' | 'extract-variable' | 'rename' | 'inline' | 'move';
  selection: { startLine: number; endLine: number };
  newName?: string;
  targetFile?: string;
}): Promise<{
  success: boolean;
  changes: Array<{ file: string; operations: EditOperation[] }>;
  preview: string;
  affectedFiles: string[];
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.filePath);
    const content = await fs.readFile(resolvedPath, 'utf-8');
    const lines = content.split('\n');
    
    const changes: Array<{ file: string; operations: EditOperation[] }> = [];
    const affectedFiles = [resolvedPath];
    
    switch (args.refactorType) {
      case 'extract-function':
        const extractedCode = lines.slice(args.selection.startLine - 1, args.selection.endLine).join('\n');
        const functionName = args.newName || 'extractedFunction';
        
        // Create new function
        const newFunction = createFunction(functionName, extractedCode, detectLanguage(path.extname(resolvedPath)));
        
        // Replace selection with function call
        changes.push({
          file: resolvedPath,
          operations: [
            {
              type: 'replace',
              location: { line: args.selection.startLine, endLine: args.selection.endLine },
              content: `    ${functionName}();`,
              preserveIndentation: true
            },
            {
              type: 'insert',
              location: { line: args.selection.startLine - 1 },
              content: newFunction,
              preserveIndentation: true
            }
          ]
        });
        break;
        
      case 'rename':
        // Find all occurrences and rename
        // This would require semantic analysis for production
        changes.push({
          file: resolvedPath,
          operations: []
        });
        break;
        
      default:
        throw new Error(`Refactor type '${args.refactorType}' not implemented`);
    }
    
    return {
      success: true,
      changes,
      preview: applyChangesToPreview(content, changes[0]?.operations || []),
      affectedFiles
    };
  } catch (error: any) {
    return {
      success: false,
      changes: [],
      preview: '',
      affectedFiles: [],
      error: error.message
    };
  }
}

// Helper functions

function detectLanguage(extension: string): string {
  const langMap: Record<string, string> = {
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.py': 'python',
    '.java': 'java',
    '.cs': 'csharp',
    '.go': 'go',
    '.rs': 'rust',
    '.cpp': 'cpp',
    '.c': 'c',
    '.h': 'c',
    '.hpp': 'cpp',
  };
  
  return langMap[extension] || 'unknown';
}

function detectIndentation(content: string): string {
  const lines = content.split('\n');
  const indentedLines = lines.filter(line => /^(\s+)/.test(line));
  
  if (indentedLines.length === 0) return '  ';
  
  const indents = indentedLines.map(line => {
    const match = line.match(/^(\s+)/);
    return match ? match[1] : '';
  });
  
  const spaces = indents.filter(indent => indent[0] === ' ');
  const tabs = indents.filter(indent => indent[0] === '\t');
  
  if (tabs.length > spaces.length) return '\t';
  
  // Detect space count
  const spaceCounts = spaces.map(s => s.length);
  const avgSpaces = spaceCounts.reduce((a, b) => a + b, 0) / spaceCounts.length;
  
  if (avgSpaces <= 2.5) return '  ';
  if (avgSpaces <= 3.5) return '   ';
  return '    ';
}

function extractImports(content: string, language: string): string[] {
  const imports: string[] = [];
  const lines = content.split('\n');
  
  const importPatterns: Record<string, RegExp> = {
    typescript: /^\s*import\s+/,
    javascript: /^\s*(?:import|require)\s+/,
    python: /^\s*(?:import|from)\s+/,
    java: /^\s*import\s+/,
    go: /^\s*import\s+/,
  };
  
  const pattern = importPatterns[language];
  if (!pattern) return [];
  
  for (const line of lines) {
    if (pattern.test(line)) {
      imports.push(line.trim());
    }
  }
  
  return imports;
}

function extractExports(content: string, language: string): string[] {
  const exports: string[] = [];
  const lines = content.split('\n');
  
  const exportPatterns: Record<string, RegExp> = {
    typescript: /^\s*export\s+/,
    javascript: /^\s*(?:export|module\.exports)\s+/,
    python: /^__all__\s*=/,
  };
  
  const pattern = exportPatterns[language];
  if (!pattern) return [];
  
  for (const line of lines) {
    if (pattern.test(line)) {
      exports.push(line.trim());
    }
  }
  
  return exports;
}

function extractClasses(content: string, language: string): string[] {
  const classes: string[] = [];
  const lines = content.split('\n');
  
  const classPatterns: Record<string, RegExp> = {
    typescript: /^\s*(?:export\s+)?class\s+(\w+)/,
    javascript: /^\s*(?:export\s+)?class\s+(\w+)/,
    python: /^\s*class\s+(\w+)/,
    java: /^\s*(?:public\s+)?class\s+(\w+)/,
    csharp: /^\s*(?:public\s+)?class\s+(\w+)/,
  };
  
  const pattern = classPatterns[language];
  if (!pattern) return [];
  
  for (const line of lines) {
    const match = line.match(pattern);
    if (match) {
      classes.push(match[1]);
    }
  }
  
  return classes;
}

function extractFunctions(content: string, language: string): string[] {
  const functions: string[] = [];
  const lines = content.split('\n');
  
  const functionPatterns: Record<string, RegExp> = {
    typescript: /^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)/,
    javascript: /^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)/,
    python: /^\s*def\s+(\w+)/,
    java: /^\s*(?:public\s+)?(?:static\s+)?(?:\w+\s+)?(\w+)\s*\(/,
    go: /^\s*func\s+(\w+)/,
  };
  
  const pattern = functionPatterns[language];
  if (!pattern) return [];
  
  for (const line of lines) {
    const match = line.match(pattern);
    if (match) {
      functions.push(match[1]);
    }
  }
  
  return functions;
}

function generateEditSuggestions(context: CodeContext, content: string): string[] {
  const suggestions: string[] = [];
  
  // Check for unused imports
  if (context.imports.length > 0) {
    suggestions.push('Consider removing unused imports to reduce bundle size');
  }
  
  // Check file length
  if (context.totalLines > 500) {
    suggestions.push('File is long - consider splitting into smaller modules');
  }
  
  // Check for inconsistent indentation
  const hasSpaces = /^ +/.test(content);
  const hasTabs = /^\t+/m.test(content);
  if (hasSpaces && hasTabs) {
    suggestions.push('Inconsistent indentation detected - standardize to spaces or tabs');
  }
  
  return suggestions;
}

function applyOperation(content: string, operation: EditOperation): string {
  const lines = content.split('\n');
  
  switch (operation.type) {
    case 'insert':
      const insertContent = operation.preserveIndentation 
        ? preserveIndent(operation.content, detectIndentation(content))
        : operation.content;
      lines.splice(operation.location.line - 1, 0, insertContent);
      break;
      
    case 'replace':
      const endLine = operation.location.endLine || operation.location.line;
      const replaceContent = operation.preserveIndentation
        ? preserveIndent(operation.content, detectIndentation(content))
        : operation.content;
      lines.splice(operation.location.line - 1, endLine - operation.location.line + 1, replaceContent);
      break;
      
    case 'delete':
      const deleteLine = operation.location.endLine || operation.location.line;
      lines.splice(operation.location.line - 1, deleteLine - operation.location.line + 1);
      break;
      
    case 'append':
      lines.push(operation.content);
      break;
      
    case 'prepend':
      lines.unshift(operation.content);
      break;
  }
  
  return lines.join('\n');
}

function preserveIndent(content: string, baseIndent: string): string {
  const lines = content.split('\n');
  return lines.map((line, i) => {
    if (i === 0 || line.trim() === '') return line;
    return baseIndent + line;
  }).join('\n');
}

function generateDiff(original: string, modified: string): string {
  const originalLines = original.split('\n');
  const modifiedLines = modified.split('\n');
  
  let diff = '';
  const maxLines = Math.max(originalLines.length, modifiedLines.length);
  
  for (let i = 0; i < maxLines; i++) {
    if (originalLines[i] !== modifiedLines[i]) {
      if (originalLines[i]) {
        diff += `- ${originalLines[i]}\n`;
      }
      if (modifiedLines[i]) {
        diff += `+ ${modifiedLines[i]}\n`;
      }
    }
  }
  
  return diff || 'No changes';
}

function findLastImportLine(lines: string[], language: string): number {
  const importPattern = /^\s*import\s+/;
  let lastImportLine = 0;
  
  for (let i = 0; i < lines.length; i++) {
    if (importPattern.test(lines[i])) {
      lastImportLine = i + 1;
    }
  }
  
  return lastImportLine;
}

function findLastFunctionLine(lines: string[], language: string): number {
  const functionPattern = /^\s*(?:export\s+)?(?:async\s+)?function\s+/;
  let lastFunctionLine = 0;
  
  for (let i = 0; i < lines.length; i++) {
    if (functionPattern.test(lines[i])) {
      lastFunctionLine = i + 1;
    }
  }
  
  return lastFunctionLine;
}

function findFunctionEnd(lines: string[], functionName: string, language: string): number {
  // Simplified - would need proper AST parsing for production
  return lines.length;
}

function findClassEnd(lines: string[], className: string, language: string): number {
  // Simplified - would need proper AST parsing for production
  return lines.length;
}

function findMethodInsertionPoint(lines: string[], className: string, language: string): number {
  // Simplified - would need proper AST parsing for production
  return lines.length;
}

function createFunction(name: string, body: string, language: string): string {
  switch (language) {
    case 'typescript':
    case 'javascript':
      return `\nfunction ${name}() {\n${body}\n}\n`;
    case 'python':
      return `\ndef ${name}():\n${body}\n`;
    default:
      return `\n${name}() {\n${body}\n}\n`;
  }
}

function applyChangesToPreview(content: string, operations: EditOperation[]): string {
  let result = content;
  for (const op of operations) {
    result = applyOperation(result, op);
  }
  return result;
}
