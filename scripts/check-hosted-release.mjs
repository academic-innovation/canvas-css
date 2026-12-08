import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const manifest = JSON.parse(await fs.readFile('compatibility/manifest.json'));
const root = `${manifest.publicBase}/releases/${manifest.id}`;
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  assert(response.ok, `${url}: HTTP ${response.status}`);
  return response;
}
const hosted = await (await get(`${root}/manifest.json`)).json();
assert.deepEqual(hosted, manifest, 'Hosted release does not match the distribution artifact');
for (const [name, hash] of Object.entries(manifest.files)) {
  const bytes = Buffer.from(await (await get(`${root}/${name}`)).arrayBuffer());
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, `Hosted hash mismatch: ${name}`);
}
await get(manifest.cssURL);
console.log(`Hosted release ${manifest.id} is ready for compatibility distribution.`);
