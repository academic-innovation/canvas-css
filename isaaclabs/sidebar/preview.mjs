function attribute(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Fallback for Canvas's base content typography, used when the editor's own base sheets are unavailable.
const CANVAS_BASE_STYLE = 'body{font-family:"Lato Extended",Lato,"Helvetica Neue",Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#2d3b45;}';

// Collect Canvas's base stylesheets from the editor document, excluding the course theme (canvas-style.css),
// so previews show Canvas typography with this build's stylesheet layered on top.
export function canvasBaseStyles(editorDocument) {
  if (!editorDocument) return [];
  return [...editorDocument.querySelectorAll('link[rel="stylesheet"][href]')]
    .map(link => link.href)
    .filter(href => /^https:/.test(href) && !/canvas-style\.css/i.test(href.split('?')[0]));
}

// The preview iframe is sandboxed (opaque origin), so browsers may refuse to load the release stylesheet
// directly (e.g. Chrome's local-network rules). Inline the stylesheet text when the sidebar could fetch it.
function styleText(css) { return String(css).replace(/<\/style/gi, '<\\/style'); }

export function buildPreviewDocument(html, cssURL, { wrap = false, baseCSS = [], cssText = null } = {}) {
  const content = wrap ? `<div class="new-canvas">${html}</div>` : html;
  const base = baseCSS.map(href => `<link rel="stylesheet" href="${attribute(href)}">`).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${CANVAS_BASE_STYLE}</style>
${base}
${cssText != null ? `<style data-source="${attribute(cssURL)}">${styleText(cssText)}</style>` : `<link rel="stylesheet" href="${attribute(cssURL)}">`}
<style>body{margin:0;padding:20px;background:#fff;}img{max-width:100%;}a[aria-disabled]{cursor:default;}</style>
</head><body>${content}</body></html>`;
}
