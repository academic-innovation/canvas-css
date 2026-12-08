import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { components, renderComponent, canvasHTML, cookbookElements, sidebarComponents, stripWrapper } from '../shared/registry/index.mjs';

test('every migrated sidebar definition uses the same authoring HTML as its Cookbook entry', () => {
  const inventory = JSON.parse(fs.readFileSync(new URL('../docs/component-migration.json', import.meta.url)));
  const sidebar = sidebarComponents();
  for (const entry of inventory.components) {
    const tile = sidebar.find(item => item.id === entry.id);
    assert.equal(tile.name, entry.sidebarName);
    const component = components.find(item => item.id === entry.id);
    const example = cookbookElements(component.family).find(item => item.id === entry.id);
    assert.equal(stripWrapper(tile.html), example.snippetHtml);
  }
});

test('every New Canvas registry entry appears in both the Cookbook and the sidebar', () => {
  const cookbook = cookbookElements('new-canvas');
  const tiles = sidebarComponents();
  for (const item of cookbook) {
    if (item.baseId) {
      const base = tiles.find(tile => tile.id === item.baseId);
      assert(base, `${item.id}: base tile missing`);
      assert(base.variants.some(v => v.html === canvasHTML(item.id)), `${item.id}: not offered as a variant on its base tile`);
    } else assert(tiles.some(tile => tile.id === item.id), `${item.id}: missing from sidebar`);
  }
  for (const item of sidebarComponents()) { assert(item.cat, item.id); assert(item.preview, item.id); }
});

test('stripWrapper preserves legacy markup and removes only the declared outer wrapper', () => {
  const legacy = '<div class="sideBySideCallOutCon"><div>Content</div></div>';
  assert.equal(stripWrapper(legacy), legacy);
  assert.equal(stripWrapper('<div class="new-canvas">\n<section>Text</section>\n</div>'), '<section>Text</section>');
  assert(!canvasHTML('side-by-side-callout-d').startsWith('<div class="new-canvas">'));
});

test('configured text is escaped and numeric settings are finite bounded integers', () => {
  const quote = renderComponent('new-canvas-pull-quote', { quote: '<img onerror="x"> & text', author: '<script>bad</script>' });
  assert(quote.includes('&lt;img onerror=&quot;x&quot;&gt; &amp; text'));
  assert(!quote.includes('<script>'));
  for (const [value, count] of [[999, 12], [-10, 1], [2.8, 2], ['Infinity', 3]]) {
    assert.equal((renderComponent('new-canvas-accordion', { items: value }).match(/<details>/g) || []).length, count);
  }
  const table = renderComponent('new-canvas-table', { cols: 999, rows: -2, header: false });
  assert.equal((table.match(/<td>/g) || []).length, 8);
  assert(!table.includes('<thead>'));
});

test('color variants are defined once and become Cookbook cards and sidebar chips', () => {
  const cards = cookbookElements('new-canvas').map(item => item.id);
  for (const id of ['new-canvas-graphical-highlight', 'new-canvas-graphical-highlight-um-blue', 'new-canvas-graphical-highlight-maize', 'new-canvas-graphical-highlight-cool-blue']) assert(cards.includes(id), id);
  const tile = sidebarComponents().find(item => item.id === 'new-canvas-graphical-highlight');
  assert.deepEqual(tile.variants.map(v => v.label), ['Default', 'UM Blue', 'Maize', 'Cool Blue']);
  assert(!sidebarComponents().some(item => item.id === 'new-canvas-graphical-highlight-maize'));

  assert.equal(renderComponent('new-canvas-graphical-highlight-maize'), renderComponent('new-canvas-graphical-highlight', undefined, 'maize'));
  assert(renderComponent('new-canvas-graphical-highlight-um-blue').includes('graphical-highlight um-blue'));
  assert.throws(() => renderComponent('new-canvas-graphical-highlight', undefined, 'unknown'));
  assert.equal(new Set(components.map(item => item.id)).size, components.length);
});
