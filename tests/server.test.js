import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test("the built server reports the package version", async () => {
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  await import(`../src/lib/server.js?test=${Date.now()}`);
  const { default: startServer } = await import(`../dist/server.js?test=${Date.now()}`);
  const server = startServer('test-key', 0);
  await new Promise((resolve) => server.once('listening', resolve));

  try {
    const address = server.address();
    assert.equal(typeof address, 'object');
    const response = await fetch(`http://127.0.0.1:${address.port}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok', version: packageJson.version });
  } finally {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
});
