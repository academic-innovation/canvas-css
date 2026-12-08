import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPreviewDocument } from '../isaaclabs/sidebar/preview.mjs';

test('full-page preview preserves complete template markup without nesting another wrapper', () => {
  const html = '<div class="new-canvas"><section>First</section><section>Last</section></div>';
  const result = buildPreviewDocument(html, 'https://example.test/releases/staging-123/css/canvas-style.css');
  assert(result.includes('<body>' + html + '</body>'));
  assert.equal((result.match(/class="new-canvas"/g) || []).length, 1);
  assert(result.includes('name="viewport"'));
});

test('component previews wrap New Canvas content only when requested', () => {
  const html = '<section class="text-block"><p>Content</p></section>';
  assert(buildPreviewDocument(html, '/css/styles.css', { wrap: true }).includes('<div class="new-canvas">' + html + '</div>'));
  assert(!buildPreviewDocument(html, '/css/styles.css').includes('class="new-canvas"'));
});

test('preview styles use the pinned release URL with safe HTML attribute encoding', () => {
  const result = buildPreviewDocument('<section>Content</section>', 'https://example.test/css?v=1&label="test"');
  assert(result.includes('href="https://example.test/css?v=1&amp;label=&quot;test&quot;"'));
});

test('preview includes Canvas base typography and editor base sheets before the build stylesheet', () => {
  const result = buildPreviewDocument('<p>x</p>', 'https://example.test/css/canvas-style.css', { baseCSS: ['https://canvas.test/bundles/fonts.css'] });
  assert(result.includes('Lato'));
  assert(result.indexOf('https://canvas.test/bundles/fonts.css') < result.indexOf('https://example.test/css/canvas-style.css'));
});

test('preview inlines fetched stylesheet text instead of linking when available', () => {
  const result = buildPreviewDocument('<p>x</p>', 'http://127.0.0.1:4173/css/canvas-style.css', { cssText: '.new-canvas{color:red}</style><script>' });
  assert(result.includes('.new-canvas{color:red}'));
  assert(!result.includes('<link rel="stylesheet" href="http://127.0.0.1'));
  assert(!result.includes('</style><script>'));
});
