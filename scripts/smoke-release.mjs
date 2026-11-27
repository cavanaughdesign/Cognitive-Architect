import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const [target, image] = process.argv.slice(2);
assert.ok(
  target && (target !== '--docker' || image),
  'Pass an installed entry point or --docker IMAGE'
);
const cwd = await mkdtemp(join(tmpdir(), 'cognitive-release-smoke-'));
const client = new Client({
  name: 'cognitive-release-smoke',
  version: '1.0.0',
});
try {
  await client.connect(
    new StdioClientTransport({
      cwd,
      command: target === '--docker' ? 'docker' : process.execPath,
      args:
        target === '--docker'
          ? ['run', '--rm', '-i', image, '--stdio']
          : [resolve(target), '--stdio'],
      env: { CA_REQUIRE_MCP_V2: 'true', ENABLE_NETWORK_HUB: 'false' },
    })
  );
  const manifest = await client.readResource({ uri: 'repo://package.json' });
  const { name, version } = JSON.parse(manifest.contents[0].text);
  assert.equal(name, '@modelcontextprotocol/server-cognitive-architect');
  assert.equal(client.getServerVersion()?.version, version);
  const readme = await client.readResource({ uri: 'repo://README.md' });
  assert.match(readme.contents[0].text, /Cognitive Architect/);
  assert.ok(
    (await client.listTools()).tools.some(
      ({ name }) => name === 'architecture_review_job'
    )
  );
  console.log(
    `Cognitive Architect ${version} passed the release stdio smoke test.`
  );
} finally {
  await client.close();
  await rm(cwd, { recursive: true, force: true });
}
