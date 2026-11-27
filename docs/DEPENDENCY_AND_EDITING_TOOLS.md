# Dependency & Library Management + Context-Aware Precise Editing

This document describes the newly added capabilities for intelligent dependency management and context-aware code editing in the Cognitive Architect system.

---

## 📦 Dependency Management Tools

### Overview
Context-aware package management with version resolution, compatibility analysis, and security vulnerability detection across multiple ecosystems.

**Supported Package Managers:**
- Node.js: npm, yarn, pnpm
- Python: pip, poetry
- Java: Maven, Gradle

### Tools

#### `analyze_dependencies`
Analyzes project dependencies and provides comprehensive insights.

**Parameters:**
```typescript
{
  projectPath: string;           // Absolute path to project root
  depth?: 'direct' | 'all';      // Analysis depth (default: 'direct')
  checkVulnerabilities?: boolean; // Check for security issues
  checkUpdates?: boolean;         // Check for available updates
}
```

**Returns:**
```typescript
{
  success: boolean;
  projectType: 'npm' | 'yarn' | 'pnpm' | 'python-pip' | 'python-poetry' | 'maven' | 'gradle' | 'unknown';
  dependencies: DependencyAnalysis[];
  devDependencies: DependencyAnalysis[];
  totalPackages: number;
  outdatedCount: number;
  vulnerabilityCount: number;
  recommendations: string[];
}
```

**Example:**
```typescript
const analysis = await call_tool('analyze_dependencies', {
  projectPath: '/path/to/project',
  checkVulnerabilities: true,
  checkUpdates: true
});

// Output includes:
// - Current vs. latest versions
// - Security vulnerabilities (critical/high/moderate/low)
// - Breaking change warnings
// - Dependency conflicts
// - Update recommendations
```

#### `install_package`
Installs packages with automatic compatibility checking.

**Parameters:**
```typescript
{
  projectPath: string;
  packages: string | string[];     // Package name(s) with optional @version
  version?: string;                // Specific version to install
  dev?: boolean;                   // Install as devDependency
  exact?: boolean;                 // Use exact version (no ^ or ~)
  checkCompatibility?: boolean;    // Pre-install compatibility check
}
```

**Returns:**
```typescript
{
  success: boolean;
  installed: string[];
  failed: string[];
  compatibilityReport?: {
    compatible: boolean;
    conflicts: Array<{ package: string; requestedVersions: string[]; reason: string }>;
    warnings: string[];
    recommendations: string[];
  };
  output: string;
}
```

**Example:**
```typescript
// Install with compatibility pre-check
await call_tool('install_package', {
  projectPath: '/path/to/project',
  packages: ['react@18.0.0', 'react-dom@18.0.0'],
  checkCompatibility: true
});

// Install dev dependency with exact version
await call_tool('install_package', {
  projectPath: '/path/to/project',
  packages: 'typescript',
  dev: true,
  exact: true
});
```

#### `resolve_version_conflicts`
Identifies and suggests resolutions for version conflicts.

**Parameters:**
```typescript
{
  projectPath: string;
  package: string;
  requestedVersion?: string;
}
```

**Returns:**
```typescript
{
  success: boolean;
  package: string;
  currentVersion?: string;
  requestedVersion?: string;
  resolvedVersion: string;
  conflicts: Array<{ dependent: string; requiredVersion: string }>;
  resolution: 'upgrade' | 'downgrade' | 'compatible' | 'conflict';
  recommendations: string[];
}
```

**Example:**
```typescript
const resolution = await call_tool('resolve_version_conflicts', {
  projectPath: '/path/to/project',
  package: 'lodash',
  requestedVersion: '4.17.21'
});

// Shows which packages depend on lodash
// Identifies breaking changes
// Suggests migration strategies
```

#### `check_update_safety`
Evaluates the safety of updating a package.

**Parameters:**
```typescript
{
  projectPath: string;
  package: string;
  targetVersion?: string;  // 'latest' if not specified
}
```

**Returns:**
```typescript
{
  success: boolean;
  safe: boolean;
  currentVersion: string;
  targetVersion: string;
  breakingChanges: string[];        // Documented breaking changes
  affectedDependents: string[];     // Packages that depend on this
  testingRecommendations: string[]; // What to test after update
}
```

**Example:**
```typescript
const safety = await call_tool('check_update_safety', {
  projectPath: '/path/to/project',
  package: 'express',
  targetVersion: '5.0.0'
});

if (safety.safe) {
  console.log('Safe to update');
} else {
  console.log('Breaking changes:', safety.breakingChanges);
  console.log('Test these areas:', safety.testingRecommendations);
}
```

---

## ✏️ Context-Aware Precise Editing Tools

### Overview
Intelligent code editing with syntax awareness, minimal invasive changes, and semantic understanding across multiple languages.

**Supported Languages:**
- TypeScript, JavaScript
- Python
- Java, C#
- Go, Rust
- C, C++

### Tools

#### `analyze_file_context`
Analyzes file structure to provide editing context.

**Parameters:**
```typescript
{
  filePath: string;
}
```

**Returns:**
```typescript
{
  success: boolean;
  context: {
    filePath: string;
    language: string;
    indentation: string;      // '  ', '    ', or '\t'
    lineEnding: '\n' | '\r\n';
    totalLines: number;
    imports: string[];        // Detected import statements
    exports: string[];        // Detected export statements
    classes: string[];        // Class names
    functions: string[];      // Function names
  };
  suggestions: string[];      // Editing and refactoring suggestions
}
```

**Example:**
```typescript
const context = await call_tool('analyze_file_context', {
  filePath: '/path/to/file.ts'
});

console.log('Language:', context.context.language);
console.log('Indentation:', context.context.indentation);
console.log('Classes:', context.context.classes);
console.log('Suggestions:', context.suggestions);
```

#### `precise_edit`
Performs surgical code edits with minimal changes.

**Parameters:**
```typescript
{
  filePath: string;
  operations: Array<{
    type: 'insert' | 'replace' | 'delete' | 'append' | 'prepend';
    location: {
      line: number;
      column?: number;
      endLine?: number;
      endColumn?: number;
    };
    content: string;
    preserveIndentation?: boolean;  // Auto-indent to match file
    preserveFormatting?: boolean;   // Maintain code style
  }>;
  dryRun?: boolean;   // Preview changes without applying
  backup?: boolean;   // Create backup before editing
}
```

**Returns:**
```typescript
{
  success: boolean;
  appliedOperations: number;
  failedOperations: number;
  preview?: string;      // Full file content if dryRun=true
  backupPath?: string;   // Path to backup file
  diff: string;          // Unified diff of changes
}
```

**Example:**
```typescript
// Insert a new import at the optimal location
await call_tool('precise_edit', {
  filePath: '/path/to/file.ts',
  operations: [{
    type: 'insert',
    location: { line: 5 },
    content: "import { useState } from 'react';",
    preserveIndentation: true
  }],
  backup: true
});

// Replace a function with minimal changes
await call_tool('precise_edit', {
  filePath: '/path/to/file.ts',
  operations: [{
    type: 'replace',
    location: { line: 10, endLine: 15 },
    content: `function newImplementation() {
  return 'updated';
}`,
    preserveIndentation: true
  }],
  dryRun: true  // Preview first
});
```

#### `find_insertion_point`
Finds the optimal location to insert new code.

**Parameters:**
```typescript
{
  filePath: string;
  insertType: 'import' | 'function' | 'class' | 'method' | 'property' | 'statement';
  contextHint?: string;  // Class name for methods, etc.
  after?: string;        // Insert after this symbol
  before?: string;       // Insert before this symbol
}
```

**Returns:**
```typescript
{
  success: boolean;
  line: number;                // Optimal insertion line
  column: number;
  indentation: string;         // Appropriate indentation level
  surroundingContext: string;  // Code before/after insertion point
  recommendation: string;      // Human-readable explanation
}
```

**Example:**
```typescript
// Find where to add a new import
const importPoint = await call_tool('find_insertion_point', {
  filePath: '/path/to/file.ts',
  insertType: 'import'
});
// Returns: line after last import, recommendation: "Insert after last import statement"

// Find where to add a method to a class
const methodPoint = await call_tool('find_insertion_point', {
  filePath: '/path/to/file.ts',
  insertType: 'method',
  contextHint: 'UserService',
  after: 'constructor'
});
// Returns optimal line within UserService class
```

#### `smart_refactor`
Performs semantic-aware code refactoring.

**Parameters:**
```typescript
{
  filePath: string;
  refactorType: 'extract-function' | 'extract-variable' | 'rename' | 'inline' | 'move';
  selection: { startLine: number; endLine: number };
  newName?: string;      // Required for extract-* and rename
  targetFile?: string;   // Required for move
}
```

**Returns:**
```typescript
{
  success: boolean;
  changes: Array<{
    file: string;
    operations: EditOperation[];
  }>;
  preview: string;           // Preview of primary file changes
  affectedFiles: string[];   // All files that will be modified
}
```

**Example:**
```typescript
// Extract selected code into a new function
const refactor = await call_tool('smart_refactor', {
  filePath: '/path/to/file.ts',
  refactorType: 'extract-function',
  selection: { startLine: 20, endLine: 25 },
  newName: 'calculateTotal'
});

// Preview shows:
// 1. New function definition
// 2. Original lines replaced with function call
// 3. Proper indentation and formatting preserved
```

---

## 🎯 Use Cases

### 1. Safe Dependency Updates
```typescript
// Step 1: Analyze current state
const analysis = await call_tool('analyze_dependencies', {
  projectPath: '/project',
  checkVulnerabilities: true,
  checkUpdates: true
});

// Step 2: Check safety of critical updates
for (const dep of analysis.dependencies.filter(d => d.isOutdated)) {
  const safety = await call_tool('check_update_safety', {
    projectPath: '/project',
    package: dep.package,
    targetVersion: dep.latestVersion
  });
  
  if (safety.safe) {
    // Step 3: Install with compatibility check
    await call_tool('install_package', {
      projectPath: '/project',
      packages: `${dep.package}@${dep.latestVersion}`,
      checkCompatibility: true
    });
  }
}
```

### 2. Context-Aware Code Insertion
```typescript
// Step 1: Analyze file structure
const context = await call_tool('analyze_file_context', {
  filePath: '/src/components/Button.tsx'
});

// Step 2: Find optimal insertion point
const insertPoint = await call_tool('find_insertion_point', {
  filePath: '/src/components/Button.tsx',
  insertType: 'import'
});

// Step 3: Insert new import with correct formatting
await call_tool('precise_edit', {
  filePath: '/src/components/Button.tsx',
  operations: [{
    type: 'insert',
    location: { line: insertPoint.line },
    content: "import { Icon } from './Icon';",
    preserveIndentation: true
  }]
});
```

### 3. Automated Refactoring
```typescript
// Step 1: Identify code to refactor
const context = await call_tool('analyze_file_context', {
  filePath: '/src/utils.ts'
});

// Step 2: Extract repeated code into function
const refactor = await call_tool('smart_refactor', {
  filePath: '/src/utils.ts',
  refactorType: 'extract-function',
  selection: { startLine: 15, endLine: 25 },
  newName: 'validateUserInput'
});

// Step 3: Preview and apply
console.log('Changes:', refactor.preview);
// Apply changes automatically if satisfied
```

---

## 🔧 Integration with Cognitive Architect

These tools seamlessly integrate with the existing cognitive workflows:

### In `cognitive_architect`
```typescript
// Dependency analysis as part of solution decomposition
const analysis = await call_tool('analyze_dependencies', {
  projectPath: context.workspacePath
});

// Use analysis to inform architecture decisions
if (analysis.vulnerabilityCount > 0) {
  recommendations.push('Address security vulnerabilities before deployment');
}
```

### In `cognitive_thinking`
```typescript
// Context-aware code modification as part of implementation
const fileContext = await call_tool('analyze_file_context', {
  filePath: targetFile
});

// Generate implementation with proper formatting
const insertPoint = await call_tool('find_insertion_point', {
  filePath: targetFile,
  insertType: 'function',
  after: 'constructor'
});

await call_tool('precise_edit', {
  filePath: targetFile,
  operations: [{
    type: 'insert',
    location: { line: insertPoint.line },
    content: generatedCode,
    preserveIndentation: true
  }]
});
```

---

## 📊 Performance Optimizations

Both tool suites include:
- **Caching**: Results cached for frequently accessed files/packages
- **Parallel Analysis**: Multiple dependencies analyzed concurrently
- **Incremental Updates**: Only re-analyze changed portions
- **Smart Fallbacks**: Graceful degradation when external APIs are unavailable

---

## 🔒 Safety Features

### Dependency Management
- Pre-install compatibility checks
- Breaking change detection
- Security vulnerability warnings
- Automated backup of package manifests

### Precise Editing
- Dry-run mode for previewing changes
- Automatic backup creation
- Diff generation for review
- Rollback support via backup files
- Indentation and formatting preservation

---

## 🚀 Future Enhancements

Planned additions:
1. **Dependency Management**
   - Automated security patch application
   - License compatibility checking
   - Dependency graph visualization
   - Cost analysis for cloud dependencies

2. **Precise Editing**
   - AST-based refactoring (full semantic analysis)
   - Multi-file refactoring support
   - Intelligent merge conflict resolution
   - Code style auto-correction

---

## 📝 Examples Repository

See `examples/dependency-management/` and `examples/precise-editing/` for comprehensive examples.
