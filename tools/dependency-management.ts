import { promises as fs } from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Dependency and Library Management Tools
 * Provides context-aware package management, version resolution, and compatibility analysis
 */

export interface PackageInfo {
  name: string;
  version: string;
  description?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  repository?: { type: string; url: string };
  license?: string;
}

export interface DependencyAnalysis {
  package: string;
  currentVersion?: string;
  latestVersion: string;
  wantedVersion?: string;
  isOutdated: boolean;
  updateSeverity: 'major' | 'minor' | 'patch' | 'none';
  vulnerabilities?: {
    severity: 'critical' | 'high' | 'moderate' | 'low';
    count: number;
    details?: any[];
  };
  dependents: string[];
  breaking: boolean;
}

export interface CompatibilityReport {
  compatible: boolean;
  conflicts: Array<{
    package: string;
    requestedVersions: string[];
    reason: string;
  }>;
  warnings: string[];
  recommendations: string[];
}

/**
 * Analyzes package.json dependencies and provides insights
 */
export async function analyze_dependencies(args: {
  projectPath: string;
  depth?: 'direct' | 'all';
  checkVulnerabilities?: boolean;
  checkUpdates?: boolean;
}): Promise<{
  success: boolean;
  projectType: 'npm' | 'yarn' | 'pnpm' | 'python-pip' | 'python-poetry' | 'maven' | 'gradle' | 'unknown';
  dependencies: DependencyAnalysis[];
  devDependencies: DependencyAnalysis[];
  totalPackages: number;
  outdatedCount: number;
  vulnerabilityCount: number;
  recommendations: string[];
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.projectPath);
    
    // Detect project type
    const projectType = await detectProjectType(resolvedPath);
    
    if (projectType === 'unknown') {
      return {
        success: false,
        projectType,
        dependencies: [],
        devDependencies: [],
        totalPackages: 0,
        outdatedCount: 0,
        vulnerabilityCount: 0,
        recommendations: ['No recognized package manager configuration found'],
        error: 'Unable to detect project type'
      };
    }

    // Analyze based on project type
    switch (projectType) {
      case 'npm':
      case 'yarn':
      case 'pnpm':
        return await analyzeNodeDependencies(resolvedPath, args);
      case 'python-pip':
      case 'python-poetry':
        return await analyzePythonDependencies(resolvedPath, args);
      case 'maven':
      case 'gradle':
        return await analyzeJavaDependencies(resolvedPath, args);
      default:
        return {
          success: false,
          projectType,
          dependencies: [],
          devDependencies: [],
          totalPackages: 0,
          outdatedCount: 0,
          vulnerabilityCount: 0,
          recommendations: [],
          error: 'Unsupported project type'
        };
    }
  } catch (error: any) {
    return {
      success: false,
      projectType: 'unknown',
      dependencies: [],
      devDependencies: [],
      totalPackages: 0,
      outdatedCount: 0,
      vulnerabilityCount: 0,
      recommendations: [],
      error: error.message
    };
  }
}

/**
 * Installs or updates packages with version compatibility checks
 */
export async function install_package(args: {
  projectPath: string;
  packages: string | string[];
  version?: string;
  dev?: boolean;
  exact?: boolean;
  save?: boolean;
  checkCompatibility?: boolean;
}): Promise<{
  success: boolean;
  installed: string[];
  failed: string[];
  compatibilityReport?: CompatibilityReport;
  output: string;
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.projectPath);
    const projectType = await detectProjectType(resolvedPath);
    
    const packages = Array.isArray(args.packages) ? args.packages : [args.packages];
    
    // Pre-install compatibility check
    if (args.checkCompatibility !== false) {
      const compatibilityReport = await checkCompatibility(resolvedPath, packages, projectType);
      
      if (!compatibilityReport.compatible) {
        return {
          success: false,
          installed: [],
          failed: packages,
          compatibilityReport,
          output: '',
          error: `Compatibility issues detected: ${compatibilityReport.conflicts.map(c => c.reason).join(', ')}`
        };
      }
    }

    // Install packages based on project type
    let command = '';
    const packageList = packages.join(' ');
    
    switch (projectType) {
      case 'npm':
        command = `npm install ${packageList} ${args.dev ? '--save-dev' : ''} ${args.exact ? '--save-exact' : ''}`;
        break;
      case 'yarn':
        command = `yarn add ${packageList} ${args.dev ? '--dev' : ''} ${args.exact ? '--exact' : ''}`;
        break;
      case 'pnpm':
        command = `pnpm add ${packageList} ${args.dev ? '--save-dev' : ''} ${args.exact ? '--save-exact' : ''}`;
        break;
      case 'python-pip':
        command = `pip install ${packageList}`;
        break;
      case 'python-poetry':
        command = `poetry add ${packageList} ${args.dev ? '--dev' : ''}`;
        break;
      default:
        return {
          success: false,
          installed: [],
          failed: packages,
          output: '',
          error: `Unsupported project type: ${projectType}`
        };
    }

    const { stdout, stderr } = await execAsync(command, { cwd: resolvedPath });
    
    return {
      success: true,
      installed: packages,
      failed: [],
      output: stdout + stderr
    };
  } catch (error: any) {
    return {
      success: false,
      installed: [],
      failed: Array.isArray(args.packages) ? args.packages : [args.packages],
      output: error.stdout || '',
      error: error.message
    };
  }
}

/**
 * Resolves version conflicts and suggests compatible versions
 */
export async function resolve_version_conflicts(args: {
  projectPath: string;
  package: string;
  requestedVersion?: string;
}): Promise<{
  success: boolean;
  package: string;
  currentVersion?: string;
  requestedVersion?: string;
  resolvedVersion: string;
  conflicts: Array<{ dependent: string; requiredVersion: string }>;
  resolution: 'upgrade' | 'downgrade' | 'compatible' | 'conflict';
  recommendations: string[];
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.projectPath);
    const projectType = await detectProjectType(resolvedPath);
    
    // Read current package.json
    const packageJsonPath = path.join(resolvedPath, 'package.json');
    const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
    
    const currentVersion = packageJson.dependencies?.[args.package] || 
                          packageJson.devDependencies?.[args.package];
    
    // Find all dependents and their version requirements
    const conflicts = await findVersionConflicts(resolvedPath, args.package);
    
    // Determine resolution strategy
    let resolution: 'upgrade' | 'downgrade' | 'compatible' | 'conflict';
    let resolvedVersion = args.requestedVersion || 'latest';
    const recommendations: string[] = [];
    
    if (conflicts.length === 0) {
      resolution = 'compatible';
      recommendations.push(`No conflicts detected. Safe to install ${args.package}@${resolvedVersion}`);
    } else {
      // Analyze conflicts and suggest resolution
      const hasBreaking = conflicts.some(c => isBreakingChange(currentVersion, c.requiredVersion));
      
      if (hasBreaking) {
        resolution = 'conflict';
        recommendations.push(`Breaking changes detected. Consider updating dependents or using peer dependency overrides.`);
        recommendations.push(`Affected packages: ${conflicts.map(c => c.dependent).join(', ')}`);
      } else {
        resolution = args.requestedVersion && semverGt(args.requestedVersion, currentVersion || '0.0.0') 
          ? 'upgrade' 
          : 'downgrade';
        recommendations.push(`Safe to ${resolution} to ${resolvedVersion}`);
      }
    }
    
    return {
      success: true,
      package: args.package,
      currentVersion,
      requestedVersion: args.requestedVersion,
      resolvedVersion,
      conflicts,
      resolution,
      recommendations
    };
  } catch (error: any) {
    return {
      success: false,
      package: args.package,
      resolvedVersion: 'unknown',
      conflicts: [],
      resolution: 'conflict',
      recommendations: [],
      error: error.message
    };
  }
}

/**
 * Checks if a package is safe to update
 */
export async function check_update_safety(args: {
  projectPath: string;
  package: string;
  targetVersion?: string;
}): Promise<{
  success: boolean;
  safe: boolean;
  currentVersion: string;
  targetVersion: string;
  breakingChanges: string[];
  affectedDependents: string[];
  testingRecommendations: string[];
  error?: string;
}> {
  try {
    const resolvedPath = path.resolve(args.projectPath);
    
    // Get current version from package.json
    const packageJsonPath = path.join(resolvedPath, 'package.json');
    const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
    
    const currentVersion = packageJson.dependencies?.[args.package] || 
                          packageJson.devDependencies?.[args.package] || '0.0.0';
    const targetVersion = args.targetVersion || 'latest';
    
    // Fetch changelog and breaking changes
    const breakingChanges = await fetchBreakingChanges(args.package, currentVersion, targetVersion);
    
    // Find affected dependents
    const affectedDependents = await findAffectedDependents(resolvedPath, args.package);
    
    // Determine safety
    const safe = breakingChanges.length === 0 && affectedDependents.length === 0;
    
    const testingRecommendations = [
      'Run full test suite after update',
      'Check integration points with affected dependents',
      'Review changelog for migration notes',
      'Test in staging environment before production',
      'Create a rollback plan'
    ];
    
    if (breakingChanges.length > 0) {
      testingRecommendations.unshift(`Address ${breakingChanges.length} breaking changes before deploying`);
    }
    
    return {
      success: true,
      safe,
      currentVersion,
      targetVersion,
      breakingChanges,
      affectedDependents,
      testingRecommendations
    };
  } catch (error: any) {
    return {
      success: false,
      safe: false,
      currentVersion: '0.0.0',
      targetVersion: args.targetVersion || 'latest',
      breakingChanges: [],
      affectedDependents: [],
      testingRecommendations: [],
      error: error.message
    };
  }
}

// Helper functions

async function detectProjectType(projectPath: string): Promise<'npm' | 'yarn' | 'pnpm' | 'python-pip' | 'python-poetry' | 'maven' | 'gradle' | 'unknown'> {
  const checks: Array<{ file: string; type: 'npm' | 'yarn' | 'pnpm' | 'python-pip' | 'python-poetry' | 'maven' | 'gradle' }> = [
    { file: 'package.json', type: 'npm' },
    { file: 'yarn.lock', type: 'yarn' },
    { file: 'pnpm-lock.yaml', type: 'pnpm' },
    { file: 'requirements.txt', type: 'python-pip' },
    { file: 'pyproject.toml', type: 'python-poetry' },
    { file: 'pom.xml', type: 'maven' },
    { file: 'build.gradle', type: 'gradle' },
  ];

  for (const { file, type } of checks) {
    try {
      await fs.access(path.join(projectPath, file));
      return type;
    } catch {
      continue;
    }
  }

  return 'unknown';
}

async function analyzeNodeDependencies(projectPath: string, args: any): Promise<any> {
  const packageJsonPath = path.join(projectPath, 'package.json');
  const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf-8'));
  
  const dependencies: DependencyAnalysis[] = [];
  const devDependencies: DependencyAnalysis[] = [];
  
  // Analyze production dependencies
  if (packageJson.dependencies) {
    for (const [name, version] of Object.entries(packageJson.dependencies)) {
      const analysis = await analyzeSingleDependency(projectPath, name, version as string, args);
      dependencies.push(analysis);
    }
  }
  
  // Analyze dev dependencies
  if (packageJson.devDependencies) {
    for (const [name, version] of Object.entries(packageJson.devDependencies)) {
      const analysis = await analyzeSingleDependency(projectPath, name, version as string, args);
      devDependencies.push(analysis);
    }
  }
  
  const outdatedCount = [...dependencies, ...devDependencies].filter(d => d.isOutdated).length;
  const vulnerabilityCount = [...dependencies, ...devDependencies]
    .reduce((sum, d) => sum + (d.vulnerabilities?.count || 0), 0);
  
  const recommendations = generateRecommendations(dependencies, devDependencies);
  
  return {
    success: true,
    projectType: 'npm',
    dependencies,
    devDependencies,
    totalPackages: dependencies.length + devDependencies.length,
    outdatedCount,
    vulnerabilityCount,
    recommendations
  };
}

async function analyzeSingleDependency(projectPath: string, name: string, version: string, args: any): Promise<DependencyAnalysis> {
  // Simplified analysis - in production, this would use npm registry API
  return {
    package: name,
    currentVersion: version.replace(/^[\^~]/, ''),
    latestVersion: version.replace(/^[\^~]/, ''), // Would fetch from registry
    isOutdated: false,
    updateSeverity: 'none',
    dependents: [],
    breaking: false
  };
}

async function analyzePythonDependencies(projectPath: string, args: any): Promise<any> {
  // Implement Python-specific analysis
  return {
    success: true,
    projectType: 'python-pip',
    dependencies: [],
    devDependencies: [],
    totalPackages: 0,
    outdatedCount: 0,
    vulnerabilityCount: 0,
    recommendations: ['Python dependency analysis not fully implemented']
  };
}

async function analyzeJavaDependencies(projectPath: string, args: any): Promise<any> {
  // Implement Java-specific analysis
  return {
    success: true,
    projectType: 'maven',
    dependencies: [],
    devDependencies: [],
    totalPackages: 0,
    outdatedCount: 0,
    vulnerabilityCount: 0,
    recommendations: ['Java dependency analysis not fully implemented']
  };
}

async function checkCompatibility(projectPath: string, packages: string[], projectType: string): Promise<CompatibilityReport> {
  // Simplified compatibility check
  return {
    compatible: true,
    conflicts: [],
    warnings: [],
    recommendations: []
  };
}

async function findVersionConflicts(projectPath: string, packageName: string): Promise<Array<{ dependent: string; requiredVersion: string }>> {
  // Simplified conflict detection
  return [];
}

async function fetchBreakingChanges(packageName: string, fromVersion: string, toVersion: string): Promise<string[]> {
  // Would fetch from changelog/registry in production
  return [];
}

async function findAffectedDependents(projectPath: string, packageName: string): Promise<string[]> {
  // Would analyze dependency tree in production
  return [];
}

function generateRecommendations(dependencies: DependencyAnalysis[], devDependencies: DependencyAnalysis[]): string[] {
  const recommendations: string[] = [];
  
  const criticalVulns = [...dependencies, ...devDependencies]
    .filter(d => d.vulnerabilities?.severity === 'critical');
  
  if (criticalVulns.length > 0) {
    recommendations.push(`⚠️ ${criticalVulns.length} packages have critical vulnerabilities - update immediately`);
  }
  
  const majorUpdates = [...dependencies, ...devDependencies]
    .filter(d => d.updateSeverity === 'major' && d.isOutdated);
  
  if (majorUpdates.length > 0) {
    recommendations.push(`📦 ${majorUpdates.length} packages have major updates available - review breaking changes`);
  }
  
  return recommendations;
}

function isBreakingChange(currentVersion: string | undefined, newVersion: string): boolean {
  if (!currentVersion) return false;
  
  const current = currentVersion.replace(/^[\^~]/, '').split('.');
  const target = newVersion.replace(/^[\^~]/, '').split('.');
  
  return parseInt(current[0]) < parseInt(target[0]);
}

function semverGt(v1: string, v2: string): boolean {
  const parts1 = v1.replace(/^[\^~]/, '').split('.').map(Number);
  const parts2 = v2.replace(/^[\^~]/, '').split('.').map(Number);
  
  for (let i = 0; i < 3; i++) {
    if (parts1[i] > parts2[i]) return true;
    if (parts1[i] < parts2[i]) return false;
  }
  
  return false;
}
