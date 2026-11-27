import { fileURLToPath } from 'node:url';

for (const [name, placeholder] of [
  ['GEMINI_API_KEY', 'your_gemini_api_key_here'],
  ['CONTEXT7_API_KEY', 'your_context7_api_key_here'],
  ['OPENROUTER_API_KEY', 'your_openrouter_api_key_here'],
]) {
  if (process.env[name]?.trim() === placeholder) delete process.env[name];
}

const target = process.argv[2];
let entry;

if (target === 'cognitive-architect') {
  process.chdir(fileURLToPath(new URL('../', import.meta.url)));
  entry = new URL('../dist/index.js', import.meta.url);
  process.argv.push('--stdio');
} else if (target === 'postcog-agent') {
  process.chdir(fileURLToPath(new URL('../postcog-agent/', import.meta.url)));
  process.env.POSTCOG_CONFIG_PATH ??= fileURLToPath(
    new URL(
      '../postcog-agent/cognitive_mcp.claude-desktop.json',
      import.meta.url
    )
  );
  entry = new URL('../postcog-agent/dist/postcog-agent.js', import.meta.url);
} else {
  throw new Error(
    'Choose cognitive-architect or postcog-agent as the Claude Desktop server'
  );
}

process.argv.splice(1, 2, fileURLToPath(entry));
await import(entry.href);
