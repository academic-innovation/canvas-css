import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvasContext, findEditor, readContext } from '../isaaclabs/canvas/context.mjs';

function fixture() {
  const listeners = new Map();
  const editor = { getBody: () => ({}), undoManager: { transact: fn => fn() } };
  const scope = { location: { origin: 'https://canvas.example', pathname: '/courses/12/pages/intro/edit', search: '' },
    document: { querySelectorAll: () => [] }, tinymce: { activeEditor: editor },
    setInterval: fn => { scope.tick = fn; return 1; }, clearInterval: () => { scope.cleared = true; },
    addEventListener: (name, fn) => listeners.set(name, fn), removeEventListener: name => listeners.delete(name), listeners };
  return { scope, editor };
}

test('reads page and course context; editor discovery tolerates inaccessible frames', () => {
  const { scope, editor } = fixture();
  assert.equal(readContext(scope).courseId, '12');
  assert.equal(readContext(scope).pageSlug, 'intro');
  scope.tinymce = null;
  scope.document.querySelectorAll = () => [{ get contentWindow() { throw new Error('cross-origin'); } }, { contentWindow: { tinymce: { activeEditor: editor } } }];
  assert.equal(findEditor(scope), editor);
  scope.document.querySelectorAll = () => []; scope.location.pathname = '/dashboard';
  assert.equal(readContext(scope).courseId, null); assert.equal(findEditor(scope), null);
});

test('same-origin API pagination retains Canvas credentials and refuses external next links', async () => {
  const { scope } = fixture(); const calls = [];
  scope.fetch = async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => [calls.length], headers: new Headers(calls.length === 1 ? { Link: '<https://canvas.example/api/v1/files?page=2>; rel="next"' } : {}) };
  };
  const context = createCanvasContext(scope);
  assert.deepEqual(await context.requestJSON('/api/v1/files'), [1, 2]);
  assert.equal(calls[0].options.credentials, 'same-origin');
  await assert.rejects(context.requestJSON('https://other.example/api/v1/files'), /same-origin/);
  scope.fetch = async () => ({ ok: true, json: async () => [], headers: new Headers({ Link: '<https://other.example/api/v1/files>; rel="next"' }) });
  await assert.rejects(context.requestJSON('/api/v1/files'), /same-origin/);
  context.dispose(); assert(scope.cleared); assert.equal(scope.listeners.size, 0);
});

test('navigation aborts in-flight results and rejects mutations against a replaced editor', async () => {
  const { scope, editor } = fixture(); let complete; const changes = [];
  scope.fetch = (url, options) => new Promise(resolve => { complete = () => resolve({ ok: true, json: async () => ['old-course'], headers: new Headers() }); scope.requestSignal = options.signal; });
  const context = createCanvasContext(scope, (next, previous) => changes.push([next, previous]));
  const result = context.requestJSON('/api/v1/files');
  scope.location.pathname = '/courses/99/pages/next/edit'; scope.tick();
  assert(scope.requestSignal.aborted); complete();
  await assert.rejects(result, { name: 'AbortError' });
  assert.equal(changes[0][1].courseId, '12'); assert.equal(changes[0][0].courseId, '99');
  let mutated = false;
  scope.tinymce.activeEditor = { ...editor, getBody: () => ({}) };
  assert.throws(() => context.mutate(editor, () => { mutated = true; }), /editor changed/);
  assert.equal(mutated, false);
  context.dispose();
  assert.throws(() => context.mutate(scope.tinymce.activeEditor, () => {}), /editor changed/);
});

test('page templates never prompt: Modules resolves to the course, other links stay as placeholders', async () => {
  const { prepareTemplate } = await import('../isaaclabs/canvas/templates.mjs');
  const doc = { createElement: () => { const el = { _html: '', set innerHTML(v) { el._html = v; }, get innerHTML() { return el._html; }, querySelectorAll: () => el._links }; return el; } };
  const links = ['modules', 'page:course-support'].map(destination => {
    const attrs = new Map([['href', '#'], ['data-lxd-destination', destination], ['data-api-endpoint', 'x']]);
    return { attrs, dataset: { lxdDestination: destination }, setAttribute: (k, v) => attrs.set(k, v), removeAttribute: k => attrs.delete(k), get attributes() { return [...attrs.keys()].map(name => ({ name })); } };
  });
  const realCreate = doc.createElement; doc.createElement = () => { const el = realCreate(); el._links = links; return el; };
  prepareTemplate('<a></a>', { origin: 'https://canvas.test', courseId: '42' }, doc);
  assert.equal(links[0].attrs.get('href'), 'https://canvas.test/courses/42/modules');
  assert.equal(links[1].attrs.get('href'), '#');
  assert(!links[1].attrs.has('data-lxd-destination') && !links[1].attrs.has('data-api-endpoint'));
});
