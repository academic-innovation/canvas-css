import components from './components.json' with { type: 'json' };
import { renderers } from '../renderers/index.mjs';

export { components };
export const registryVersion = 1;

export function stripWrapper(html) {
  return html.startsWith('<div class="new-canvas">')
    ? html.replace(/^<div class="new-canvas">\n?/, '').replace(/\n?<\/div>$/, '')
    : html;
}

export function normalizeSettings(component, values = {}) {
  return Object.fromEntries((component.settings || []).map(field => {
    let value = values[field.id] ?? field.default;
    if (field.type === 'number') {
      value = Number(value);
      if (!Number.isFinite(value)) value = field.default;
      value = Math.max(field.min ?? 1, Math.min(field.max ?? 99, Math.trunc(value)));
    } else if (field.type === 'checkbox') value = value === true || value === 'true';
    else value = String(value ?? '');
    return [field.id, value];
  }));
}

// A component's colour/style options live only in its `variants` list. Each non-default variant also has a
// stable ID of `${component.id}-${variant.id}` (its Cookbook card/anchor), which resolves back to the base.
export function variantEntryId(component, variant) { return `${component.id}-${variant.id}`; }

export function findComponent(id) {
  const component = components.find(item => item.id === id);
  if (component) return { component, variantId: undefined };
  for (const base of components) {
    const variant = base.variants?.find(v => v.id !== 'default' && variantEntryId(base, v) === id);
    if (variant) return { component: base, variantId: variant.id };
  }
  return null;
}

export function renderComponent(id, values, variantId) {
  const found = findComponent(id);
  if (!found) throw new Error(`Unknown component: ${id}`);
  const { component } = found;
  variantId ??= found.variantId;
  let html = values !== undefined && component.rendererId
    ? stripWrapper(renderers[component.rendererId](normalizeSettings(component, values)))
    : component.snippetHtml;
  if (variantId) {
    const variant = component.variants?.find(item => item.id === variantId);
    if (!variant) throw new Error(`Unknown variant: ${component.id}/${variantId}`);
    if (variant.className) html = html.replace(`class="${variant.baseClass}"`, `class="${variant.baseClass} ${variant.className}"`);
  }
  return html;
}

export function canvasHTML(id, values, variantId) {
  const { component } = findComponent(id) || {};
  const html = renderComponent(id, values, variantId);
  return component.wrapper === 'new-canvas' ? `<div class="new-canvas">\n${html}\n</div>` : html;
}

// Cookbook cards: each component, followed by one generated card per non-default variant.
export function cookbookElements(family) {
  return components.filter(item => item.family === family).flatMap(item => {
    const card = { ...item, snippetHtml: renderComponent(item.id), previewHtml: item.previewHtml || renderComponent(item.id) };
    const variantCards = (item.variants || []).filter(v => v.id !== 'default').map(variant => {
      const snippetHtml = renderComponent(item.id, undefined, variant.id);
      return {
        ...item, id: variantEntryId(item, variant), baseId: item.id, variantId: variant.id,
        title: variant.title || `${item.title.replace(/ \(Default\)$/, '')} (${variant.label})`,
        description: variant.description || item.description,
        keywords: variant.keywords || `${item.keywords || ''} ${variant.label.toLowerCase()}`,
        snippetHtml, previewHtml: variant.previewHtml || snippetHtml, variants: undefined,
      };
    });
    return [card, ...variantCards];
  });
}

// Cookbook categories → sidebar category tiles. A new Cookbook category must be mapped here (validated).
export const SIDEBAR_CATEGORY = {
  'Text Blocks': 'Text', 'Tool Intros': 'Text',
  'Callout Boxes': 'Callouts',
  'Video Blocks': 'Video',
  'Accordions': 'Layout', 'Cards and Panes': 'Layout', 'Side by Side Blocks': 'Layout',
  'Course Intro Display': 'Layout', 'Live Sessions': 'Layout', 'Page Elements': 'Layout',
  'Images with Captions': 'Media',
  'Tables': 'Tables',
  'Footer Blocks': 'Footer',
};
const CATEGORY_COLOR = { Text: '#00274C', Callouts: '#3B82F6', Video: '#EF4444', Layout: '#8B5CF6', Media: '#10B981', Tables: '#F59E0B', Footer: '#6B7280' };

export function sidebarCategory(item) {
  if (item.sidebar?.category) return item.sidebar.category;
  const primary = String(item.category || '').split(',')[0].trim();
  return SIDEBAR_CATEGORY[primary];
}

function defaultThumbnail(color) {
  return `<div style="background:#f3f4f6;border-radius:8px;padding:8px 12px;height:52px;display:flex;flex-direction:column;justify-content:center;gap:5px;border-left:4px solid ${color}"><div style="width:60px;height:8px;background:${color};border-radius:3px;opacity:.8"></div><div style="width:90px;height:6px;background:${color};opacity:.3;border-radius:3px"></div></div>`;
}

// Every New Canvas registry entry is a sidebar component (or a variant choice on one); legacy entries appear only when explicitly enabled.
// Variants are offered as choices on their component's tile, never as separate tiles.
export function inSidebar(item) {
  return item.family === 'new-canvas' || item.sidebar?.enabled === true;
}

export function sidebarComponents() {
  return components.map((item, index) => ({ item, index })).filter(({ item }) => inSidebar(item))
    .sort((a, b) => (a.item.sidebar?.order ?? 1000 + a.index) - (b.item.sidebar?.order ?? 1000 + b.index))
    .map(({ item }) => {
      const cat = sidebarCategory(item);
      const color = item.sidebar?.color || CATEGORY_COLOR[cat] || '#00274C';
      return {
        id: item.id, name: item.sidebar?.name || item.title,
        cat, color,
        type: item.wrapper === 'none' ? 'legacy' : item.sidebar?.type || 'standalone',
        desc: item.sidebar?.description || item.description,
        preview: item.sidebar?.thumbnailHtml || defaultThumbnail(color), settings: item.settings,
        html: canvasHTML(item.id),
        build: item.rendererId ? values => canvasHTML(item.id, values) : undefined,
        variants: item.variants?.map(variant => ({
          label: variant.label, bg: variant.color, html: canvasHTML(item.id, undefined, variant.id),
        })),
      };
    });
}
