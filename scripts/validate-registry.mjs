import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { components, renderComponent, sidebarComponents, sidebarCategory, inSidebar } from '../shared/registry/index.mjs';
import { renderers } from '../shared/renderers/index.mjs';

const stylesheet = fs.readFileSync(fileURLToPath(new URL('../src/less/canvas-style.less', import.meta.url)), 'utf8');
const ids = new Set();
for (const component of components) {
  assert.match(component.id, /^[a-z][a-z0-9-]+$/);
  assert(!ids.has(component.id), `Duplicate ID: ${component.id}`); ids.add(component.id);
  assert(['legacy', 'new-canvas'].includes(component.family), `${component.id}: unknown family`);
  assert(['none', 'new-canvas'].includes(component.wrapper), `${component.id}: unknown wrapper`);
  for (const key of ['title', 'description', 'category']) assert.equal(typeof component[key], 'string', `${component.id}: ${key}`);
  assert(component.version >= 1, `${component.id}: version required`);
  assert(component.snippetHtml, `${component.id}: markup required`);
  assert(!component.baseId, `${component.id}: define colours/styles in the base component's "variants" list instead of a separate entry`);
  const variantIds = new Set();
  for (const variant of component.variants || []) {
    assert(variant.id && variant.label, `${component.id}: variant needs id and label`);
    assert(!variantIds.has(variant.id), `${component.id}: duplicate variant ${variant.id}`); variantIds.add(variant.id);
    if (variant.id !== 'default') {
      const generated = `${component.id}-${variant.id}`;
      assert(!ids.has(generated) && !components.some(item => item.id === generated), `${generated}: variant ID collides with a component`);
    }
  }
  if (component.rendererId) assert.equal(typeof renderers[component.rendererId], 'function');
  const fields = new Set();
  for (const field of component.settings || []) {
    assert(!fields.has(field.id), `${component.id}: duplicate setting`); fields.add(field.id);
    assert(['text', 'number', 'checkbox'].includes(field.type), `${component.id}: unknown field type`);
    if (field.type === 'number') assert(field.default >= field.min && field.default <= field.max);
  }
  // One registry: every New Canvas entry must appear in both the Cookbook and the sidebar.
  if (component.family === 'new-canvas') {
    assert.notEqual(component.sidebar?.enabled, false, `${component.id}: New Canvas components cannot be hidden from the sidebar`);
    assert(sidebarCategory(component), `${component.id}: Cookbook category "${component.category}" has no sidebar category; add it to SIDEBAR_CATEGORY`);
  }
  if (inSidebar(component)) assert(sidebarCategory(component), `${component.id}: sidebar category required`);
  if (component.settings) assert(component.rendererId, `${component.id}: settings need a renderer`);
  const html = renderComponent(component.id);
  assert.equal(typeof html, 'string'); assert(html.length > 0);
  if (component.rendererId) assert(renderComponent(component.id, {}).length > 0);
  for (const variant of component.variants || []) {
    assert(renderComponent(component.id, undefined, variant.id).length > 0);
    if (variant.className) assert(new RegExp(`[.&]\\.?${variant.className.replace(/[-]/g, '\\-')}\\b`).test(stylesheet) || stylesheet.includes(`.${variant.className}`),
      `${component.id}/${variant.id}: class "${variant.className}" is not defined in canvas-style.less`);
  }
}
const pages = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../shared/templates/pages.json', import.meta.url))));
assert.equal(new Set(pages.map(page => page.id)).size, pages.length);
for (const page of pages) {
  assert(page.name && page.html && page.id && page.version);
  assert(!/https?:\/\/[^"\s]+\/courses\/\d+/.test(page.html), `${page.id}: course-bound URL`);
}
console.log(`Validated ${components.length} registry records, ${sidebarComponents().length} sidebar components, and ${pages.length} page templates.`);
