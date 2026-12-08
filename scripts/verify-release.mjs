import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import path from 'node:path';
const dir = process.argv[2] || 'compatibility';
const manifest = JSON.parse(await fs.readFile(path.join(dir, 'manifest.json')));
if (process.argv[3]) assert.equal(manifest.channel, process.argv[3], 'Unexpected release channel');
const expected = ['sidebar.js', 'pages.json', 'index.html', 'preview.html', 'pages-editor.html'];
assert.deepEqual(Object.keys(manifest.files).sort(), expected.sort());
for (const name of expected) {
  const bytes = await fs.readFile(path.join(dir, name));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), manifest.files[name], `Hash mismatch: ${name}`);
}
assert.match(manifest.id, /^(production|staging)-[a-f0-9]{16}$/);
assert.equal(manifest.id.split('-')[0], manifest.channel);
console.log(`Verified ${manifest.id}`);
