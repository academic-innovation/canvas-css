import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import less from 'less';
import CleanCSS from 'less-plugin-clean-css';
import { build } from 'vite';
import { components, cookbookElements, registryVersion } from '../shared/registry/index.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
const channel = process.argv.includes('--staging') ? 'staging' : 'production';
const publicBase = (process.env.PUBLIC_BASE_URL || 'https://academic-innovation.github.io/canvas-css').replace(/\/$/, '') + (channel === 'staging' ? '/staging' : '');
const digest = createHash('sha256');
async function fingerprint(dir) {
  for (const entry of (await fs.readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    const name = path.join(dir, entry.name);
    if (entry.isDirectory()) await fingerprint(name);
    else { digest.update(path.relative(root, name)); digest.update(await fs.readFile(name)); }
  }
}
for (const dir of ['shared', 'isaaclabs', 'cookbook', 'src', 'scripts']) await fingerprint(path.join(root, dir));
for (const file of ['package.json', 'package-lock.json', 'vite.config.js']) { digest.update(file); digest.update(await fs.readFile(file)); }
digest.update(publicBase);
let sourceRevision = 'unknown';
try { sourceRevision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* archive build */ }
const cssSource = await fs.readFile('src/less/canvas-style.less', 'utf8');
const compiled = await less.render(cssSource, { filename: path.join(root, 'src/less/canvas-style.less'), plugins: [new CleanCSS({ inline: ['none'] })] });
digest.update(sourceRevision);
digest.update(compiled.css);
const id = `${channel}-${digest.digest('hex').slice(0, 16)}`;
const releaseDir = `build/releases/${id}`;
const releaseURL = `${publicBase}/releases/${id}`;
const isLocal = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(publicBase).hostname);
const release = { id, channel, sourceRevision, registryVersion, isLocal,
  cssURL: `${releaseURL}/css/canvas-style.css`, pagesURL: `${releaseURL}/pages.json`, editorURL: `${releaseURL}/pages-editor.html` };

// Remove only generated output; deployment retains previous immutable releases for rollback.
await fs.rm('build', { recursive: true, force: true });
await fs.rm('compatibility', { recursive: true, force: true });
await fs.mkdir(`${releaseDir}/css`, { recursive: true });
await fs.cp('src/assets', `${releaseDir}/assets`, { recursive: true });
// Every CSS alias uses the same immutable assets, irrespective of alias depth.
const css = compiled.css.replace(/url\((['"]?)\.\.\/assets\//g, `url($1${releaseURL}/assets/`);
await fs.writeFile(`${releaseDir}/css/canvas-style.css`, css);
const cssAliases = channel === 'staging' ? ['canvas-style.css', 'css/canvas-style.css'] : ['dist/canvas-style.css', 'dist/css/canvas-style.css'];
for (const alias of cssAliases) { await fs.mkdir(path.dirname(`build/${alias}`), { recursive: true }); await fs.writeFile(`build/${alias}`, css); }
await fs.cp('src/assets', channel === 'staging' ? 'build/assets' : 'build/dist/assets', { recursive: true });

process.env.VITE_LMS_CSS_URL = release.cssURL;
await build({ configFile: path.join(root, 'vite.config.js') });
await build({ configFile: false, root, define: { __ISAACLABS_RELEASE__: JSON.stringify(release) },
  build: { outDir: releaseDir, emptyOutDir: false, target: 'es2020',
    lib: { entry: path.join(root, 'isaaclabs/sidebar/index.js'), name: 'IsaacLabs', formats: ['iife'], fileName: () => 'sidebar.js' } } });

const pages = JSON.parse(await fs.readFile('shared/templates/pages.json', 'utf8'));
await fs.writeFile(`${releaseDir}/pages.json`, JSON.stringify(pages, null, 2) + '\n');
await fs.writeFile(`${releaseDir}/registry.json`, JSON.stringify({ schemaVersion: registryVersion, components }, null, 2) + '\n');
for (const [file, family] of [['elements.json', 'legacy'], ['new-canvas-elements.json', 'new-canvas']]) {
  await fs.writeFile(`build/cookbook/${file}`, JSON.stringify(cookbookElements(family), null, 2) + '\n');
}
for (const name of ['index.html', 'preview.html', 'pages-editor.html']) {
  let html = (await fs.readFile(`isaaclabs/${name}`, 'utf8')).replaceAll('__ISAACLABS_CSS_URL__', release.cssURL);
  if (name === 'index.html' && isLocal) {
    const scriptURL = `${publicBase}/isaaclabs/sidebar.js`;
    const bookmarklet = `javascript:(function(){var s=document.createElement('script');s.src=${JSON.stringify(scriptURL)}+'?v='+Date.now();s.onerror=function(){alert('Could not load the local build. Check that the preview server is running and that your browser allows Canvas to connect to localhost.');};document.head.appendChild(s);})();`;
    const escaped = bookmarklet.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    html = html.replace('<!-- LOCAL_TEST_BOOKMARKLET -->', `<div id="local-test" class="bookmarklet-row"><span class="bookmarklet-label">Local test — this computer</span><a class="bookmarklet-link bookmarklet-link-dev" href="${escaped}" title="Drag to bookmarks bar to test your local changes in Canvas">IsaacLabs Local Test</a></div>`);
  }
  await fs.writeFile(`${releaseDir}/${name}`, html);
}
await fs.mkdir('compatibility', { recursive: true });
await fs.mkdir('build/isaaclabs', { recursive: true });
await fs.cp('isaaclabs/docs', `${releaseDir}/docs`, { recursive: true });
await fs.cp('isaaclabs/docs', 'build/isaaclabs/docs', { recursive: true });
await fs.copyFile('isaaclabs/FACULTY-GUIDE.md', `${releaseDir}/FACULTY-GUIDE.md`);
await fs.copyFile('isaaclabs/FACULTY-GUIDE.md', 'build/isaaclabs/FACULTY-GUIDE.md');
const files = {};
for (const name of ['sidebar.js', 'pages.json', 'index.html', 'preview.html', 'pages-editor.html']) {
  const bytes = await fs.readFile(`${releaseDir}/${name}`);
  files[name] = createHash('sha256').update(bytes).digest('hex');
  await fs.writeFile(`compatibility/${name}`, bytes);
  await fs.writeFile(`build/isaaclabs/${name}`, bytes);
}
const manifest = { ...release, publicBase, files };
await fs.writeFile(`${releaseDir}/manifest.json`, JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile('compatibility/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile('build/isaaclabs/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
await fs.writeFile('build/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(`Built ${id}: Cookbook, sidebar, templates, CSS, and compatibility files.`);
