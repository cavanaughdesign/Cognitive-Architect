# Dependency Management & Precise Editing Examples

This directory contains practical examples demonstrating the new dependency management and context-aware editing capabilities.

## Quick Start Examples

### Example 1: Comprehensive Dependency Analysis

```typescript
// analyze-and-update.ts
import { call_tool } from '../tools/tool_wrappers.js';

async function auditAndUpdateDependencies(projectPath: string) {
  console.log('🔍 Analyzing dependencies...');
  
  // Step 1: Comprehensive analysis
  const analysis = await call_tool('analyze_dependencies', {
    projectPath,
    depth: 'all',
    checkVulnerabilities: true,
    checkUpdates: true
  });
  
  console.log(`📦 Total packages: ${analysis.totalPackages}`);
  console.log(`⚠️  Vulnerabilities: ${analysis.vulnerabilityCount}`);
  console.log(`📊 Outdated: ${analysis.outdatedCount}`);
  
  // Step 2: Prioritize critical vulnerabilities
  const critical = analysis.dependencies.filter(
    d => d.vulnerabilities?.severity === 'critical'
  );
  
  for (const dep of critical) {
    console.log(`\n🚨 Critical vulnerability in ${dep.package}`);
    
    // Check update safety
    const safety = await call_tool('check_update_safety', {
      projectPath,
      package: dep.package,
      targetVersion: dep.latestVersion
    });
    
    if (safety.safe) {
      console.log(`  ✅ Safe to update to ${safety.targetVersion}`);
      
      // Install update
      await call_tool('install_package', {
        projectPath,
        packages: `${dep.package}@${dep.latestVersion}`,
        checkCompatibility: true
      });
      
      console.log(`  ✨ Updated successfully`);
    } else {
      console.log(`  ⚠️  Breaking changes detected:`);
      safety.breakingChanges.forEach(change => console.log(`    - ${change}`));
      console.log(`  📋 Testing recommendations:`);
      safety.testingRecommendations.forEach(rec => console.log(`    - ${rec}`));
    }
  }
  
  // Step 3: Handle version conflicts
  const conflicts = analysis.dependencies.filter(d => d.conflicts && d.conflicts.length > 0);
  
  for (const dep of conflicts) {
    console.log(`\n⚡ Resolving conflicts for ${dep.package}`);
    
    const resolution = await call_tool('resolve_version_conflicts', {
      projectPath,
      package: dep.package,
      requestedVersion: dep.latestVersion
    });
    
    console.log(`  Resolution strategy: ${resolution.resolution}`);
    console.log(`  Recommendations:`);
    resolution.recommendations.forEach(rec => console.log(`    - ${rec}`));
  }
}

// Run the audit
auditAndUpdateDependencies(process.cwd()).catch(console.error);
```

### Example 2: Smart Code Refactoring Workflow

```typescript
// smart-refactor-workflow.ts
import { call_tool } from '../tools/tool_wrappers.js';

async function refactorLargeFile(filePath: string) {
  console.log(`🔧 Analyzing ${filePath}...`);
  
  // Step 1: Analyze file context
  const context = await call_tool('analyze_file_context', { filePath });
  
  if (context.context.totalLines > 300) {
    console.log(`📝 File is large (${context.context.totalLines} lines) - considering refactor`);
    
    // Step 2: Extract large functions
    const largeFunctions = context.context.functions.filter(f => {
      // In real implementation, would measure function size
      return true;
    });
    
    for (const funcName of largeFunctions.slice(0, 3)) {
      console.log(`\n📤 Extracting function: ${funcName}`);
      
      // Find function boundaries (simplified)
      const startLine = 50; // Would be detected from AST
      const endLine = 80;
      
      // Perform extraction
      const refactor = await call_tool('smart_refactor', {
        filePath,
        refactorType: 'extract-function',
        selection: { startLine, endLine },
        newName: `extracted_${funcName}`
      });
      
      console.log(`  ✅ Extracted to ${refactor.changes[0].file}`);
      console.log(`  📄 Preview:\n${refactor.preview.slice(0, 200)}...`);
    }
  }
  
  // Step 3: Organize imports
  const importPoint = await call_tool('find_insertion_point', {
    filePath,
    insertType: 'import'
  });
  
  console.log(`\n📥 Optimal import location: line ${importPoint.line}`);
  console.log(`  Context: ${importPoint.recommendation}`);
  
  // Step 4: Add missing imports
  await call_tool('precise_edit', {
    filePath,
    operations: [{
      type: 'insert',
      location: { line: importPoint.line },
      content: "import { useCallback, useMemo } from 'react';",
      preserveIndentation: true
    }],
    dryRun: true, // Preview first
    backup: true
  });
}

refactorLargeFile('./src/components/Dashboard.tsx').catch(console.error);
```

### Example 3: Automated Code Insertion with Context

```typescript
// context-aware-insertion.ts
import { call_tool } from '../tools/tool_wrappers.js';

async function addReactComponent(
  filePath: string,
  componentName: string,
  props: string[]
) {
  console.log(`🎨 Adding React component: ${componentName}`);
  
  // Step 1: Analyze existing file structure
  const context = await call_tool('analyze_file_context', { filePath });
  
  console.log(`  Language: ${context.context.language}`);
  console.log(`  Indentation: ${context.context.indentation === '  ' ? '2 spaces' : '4 spaces'}`);
  console.log(`  Existing imports: ${context.context.imports.length}`);
  
  // Step 2: Find import insertion point
  const importPoint = await call_tool('find_insertion_point', {
    filePath,
    insertType: 'import'
  });
  
  // Step 3: Add React imports if needed
  if (!context.context.imports.some(i => i.includes('react'))) {
    await call_tool('precise_edit', {
      filePath,
      operations: [{
        type: 'insert',
        location: { line: importPoint.line },
        content: "import React from 'react';",
        preserveIndentation: true
      }],
      backup: true
    });
  }
  
  // Step 4: Find component insertion point
  const componentPoint = await call_tool('find_insertion_point', {
    filePath,
    insertType: 'function',
    after: context.context.functions[context.context.functions.length - 1]
  });
  
  // Step 5: Generate component code
  const propTypes = props.map(p => `${p}: any`).join('; ');
  const componentCode = `
interface ${componentName}Props {
  ${propTypes}
}

export const ${componentName}: React.FC<${componentName}Props> = ({
  ${props.join(',\n  ')}
}) => {
  return (
    <div className="${componentName.toLowerCase()}">
      {/* Component implementation */}
    </div>
  );
};
`.trim();
  
  // Step 6: Insert component with proper formatting
  const result = await call_tool('precise_edit', {
    filePath,
    operations: [{
      type: 'insert',
      location: { line: componentPoint.line },
      content: componentCode,
      preserveIndentation: true,
      preserveFormatting: true
    }],
    dryRun: false,
    backup: true
  });
  
  console.log(`\n✨ Component added successfully!`);
  console.log(`  Backup created: ${result.backupPath}`);
  console.log(`  Changes:\n${result.diff}`);
}

// Usage
addReactComponent(
  './src/components/UserCard.tsx',
  'UserCard',
  ['name', 'email', 'avatar', 'onDelete']
).catch(console.error);
```

### Example 4: Version Conflict Resolution

```typescript
// resolve-conflicts.ts
import { call_tool } from '../tools/tool_wrappers.js';

async function resolveAllConflicts(projectPath: string) {
  console.log('🔍 Scanning for version conflicts...');
  
  // Get dependency analysis
  const analysis = await call_tool('analyze_dependencies', {
    projectPath,
    depth: 'all'
  });
  
  // Find packages with conflicts
  const conflicted = [...analysis.dependencies, ...analysis.devDependencies]
    .filter(d => d.dependents && d.dependents.length > 1);
  
  console.log(`\n⚡ Found ${conflicted.length} potential conflicts`);
  
  for (const dep of conflicted) {
    console.log(`\n📦 ${dep.package} (current: ${dep.currentVersion})`);
    console.log(`  Required by: ${dep.dependents.join(', ')}`);
    
    // Attempt resolution
    const resolution = await call_tool('resolve_version_conflicts', {
      projectPath,
      package: dep.package
    });
    
    console.log(`  Strategy: ${resolution.resolution}`);
    
    if (resolution.resolution === 'upgrade') {
      console.log(`  ⬆️  Upgrading to ${resolution.resolvedVersion}`);
      
      await call_tool('install_package', {
        projectPath,
        packages: `${dep.package}@${resolution.resolvedVersion}`,
        checkCompatibility: true
      });
    } else if (resolution.resolution === 'conflict') {
      console.log(`  ⚠️  Manual intervention required`);
      console.log(`  Recommendations:`);
      resolution.recommendations.forEach(rec => console.log(`    - ${rec}`));
    }
  }
}

resolveAllConflicts(process.cwd()).catch(console.error);
```

### Example 5: Integrated Workflow - New Feature Addition

```typescript
// add-feature-workflow.ts
import { call_tool } from '../tools/tool_wrappers.js';

async function addAuthenticationFeature(projectPath: string) {
  console.log('🚀 Adding authentication feature...\n');
  
  // Step 1: Install required dependencies
  console.log('📦 Installing dependencies...');
  const packages = ['jsonwebtoken', 'bcrypt', '@types/jsonwebtoken', '@types/bcrypt'];
  
  for (const pkg of packages) {
    const isDev = pkg.startsWith('@types/');
    
    // Check safety first
    const safety = await call_tool('check_update_safety', {
      projectPath,
      package: pkg
    });
    
    // Install
    await call_tool('install_package', {
      projectPath,
      packages: pkg,
      dev: isDev,
      checkCompatibility: true
    });
    
    console.log(`  ✅ Installed ${pkg}`);
  }
  
  // Step 2: Create authentication service file
  const authServicePath = `${projectPath}/src/services/AuthService.ts`;
  const authServiceCode = `
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

export class AuthService {
  private static readonly SECRET_KEY = process.env.JWT_SECRET || 'default-secret';
  private static readonly SALT_ROUNDS = 10;

  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateToken(userId: string): string {
    return jwt.sign({ userId }, this.SECRET_KEY, { expiresIn: '24h' });
  }

  static verifyToken(token: string): { userId: string } | null {
    try {
      return jwt.verify(token, this.SECRET_KEY) as { userId: string };
    } catch {
      return null;
    }
  }
}
`.trim();
  
  // Write the file using precise_edit (create new file)
  await call_tool('precise_edit', {
    filePath: authServicePath,
    operations: [{
      type: 'insert',
      location: { line: 1 },
      content: authServiceCode,
      preserveIndentation: true
    }],
    backup: false
  });
  
  console.log(`\n📄 Created ${authServicePath}`);
  
  // Step 3: Update main app file to use authentication
  const appPath = `${projectPath}/src/App.ts`;
  
  // Analyze app file
  const appContext = await call_tool('analyze_file_context', {
    filePath: appPath
  });
  
  // Find import insertion point
  const importPoint = await call_tool('find_insertion_point', {
    filePath: appPath,
    insertType: 'import'
  });
  
  // Add import
  await call_tool('precise_edit', {
    filePath: appPath,
    operations: [{
      type: 'insert',
      location: { line: importPoint.line },
      content: "import { AuthService } from './services/AuthService';",
      preserveIndentation: true
    }],
    backup: true
  });
  
  console.log(`✅ Updated ${appPath} with AuthService import`);
  
  // Step 4: Verify all changes
  console.log('\n✨ Authentication feature added successfully!');
  console.log('  Files modified:');
  console.log(`    - ${authServicePath} (new)`);
  console.log(`    - ${appPath} (updated)`);
  console.log(`  Dependencies installed: ${packages.length}`);
}

addAuthenticationFeature(process.cwd()).catch(console.error);
```

## Running the Examples

```bash
# Compile TypeScript
npm run build

# Run individual examples
node dist/examples/analyze-and-update.js
node dist/examples/smart-refactor-workflow.js
node dist/examples/context-aware-insertion.js
node dist/examples/resolve-conflicts.js
node dist/examples/add-feature-workflow.js
```

## Key Patterns

1. **Always analyze before editing**: Use `analyze_file_context` to understand the file structure
2. **Find optimal insertion points**: Use `find_insertion_point` for proper code placement
3. **Check compatibility**: Use `check_update_safety` before package updates
4. **Preserve formatting**: Always set `preserveIndentation: true` in edit operations
5. **Create backups**: Set `backup: true` for important changes
6. **Preview first**: Use `dryRun: true` to preview changes before applying

## Best Practices

- **Dependency Management**: Always check for breaking changes before major updates
- **Precise Editing**: Use small, focused operations instead of large replacements
- **Context Awareness**: Leverage file analysis to maintain code style
- **Safety First**: Use backup and dry-run features for critical operations
- **Incremental Changes**: Apply changes one at a time for better error recovery
