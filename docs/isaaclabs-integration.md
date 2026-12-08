# Cookbook and IsaacLabs integration

`canvas-css` owns authoring definitions and builds both interfaces. `LXD-toolbox` remains the compatibility distribution destination. Generated files must not be hand-edited there after cutover.

## Source map

| Responsibility | Source |
| --- | --- |
| Component identity, documentation examples, authoring defaults, sidebar metadata, settings, variants | `shared/registry/components.json` |
| Configurable HTML generators | `shared/renderers/index.mjs` |
| Registry adapters used by both interfaces | `shared/registry/index.mjs` |
| Whole-page templates | `shared/templates/pages.json` |
| Sidebar interface and insertion/arrangement behavior | `isaaclabs/sidebar/index.js` |
| Canvas origin, route, course, editor, requests, undo | `isaaclabs/canvas/context.mjs` |
| Template destination resolution | `isaaclabs/canvas/templates.mjs` |
| Canvas production styles and assets | Existing `src/less/` and `src/assets/` |
| Release assembly and compatibility exports | `scripts/build.mjs` |

The registry currently contains 14 legacy and 45 New Canvas records. The original 58 Cookbook IDs/anchors remain; the sidebar-only numbered-series display header adds one record. All 35 existing sidebar tiles remain enabled in their original order. Other existing Cookbook entries remain reference-only until `sidebar.enabled` is set to true. Newly added New Canvas entries appear in the sidebar by default; set `sidebar.enabled: false` to keep an entry reference-only. Legacy entries require explicit enablement and insert without a New Canvas wrapper.

`docs/component-migration.json` maps the original sidebar tiles and flags default-snippet differences. Shared entries now use the previous sidebar's authoring HTML as their common default. Documentation examples are intentionally separate from empty authoring defaults. Course-specific header logo references were replaced with the shared public logo. Previously unpaired Cookbook snippets are preserved. The three graphical-highlight variant IDs resolve through their base component instead of duplicating default markup.

Registry JSON never contains JavaScript. `rendererId` names an imported generator. Numeric settings are bounded finite integers; user-entered quote content is escaped as text. Existing `new-canvas` wrappers, insertion types, variants, template replacement confirmation, and undo behavior remain supported. The legacy callout's closing wrapper is no longer accidentally stripped.

## Local review

Requires Node 22.12+ (or a supported newer Node version) and the existing npm dependencies.

```sh
npm ci
npm test
npm run build:local
npm run preview
```

Open `http://127.0.0.1:4173/cookbook/` or `http://127.0.0.1:4173/isaaclabs/preview.html`. Rebuild and reload after changing sidebar source. `npm run dev` still provides Cookbook live reload. Local preview is a TinyMCE mock; it cannot establish compatibility with real Canvas editing or save behavior. External stylesheets, including Google Fonts, remain browser-loaded CSS imports instead of build-time downloads.

`npm run build` produces production resources. `npm run build:staging` produces staging resources. Do not reuse `build:local` output for deployment: its resource URLs intentionally point to localhost.

See [Testing in Canvas](testing-in-canvas.md) for installing the separate local-test bookmarklet and checking a real course.

## Context and templates

The sidebar runs in the Canvas document, without relocating the editor into a remote app. Its adapter derives the course and page route from the current URL and discovers the active TinyMCE editor, including accessible iframe editors. Inaccessible frames are ignored. Canvas requests use the active origin and existing same-origin session; registry and template hosting never receives Canvas credentials.

Route/editor changes invalidate pending Canvas requests and selected images. Mutations check the current editor and use its undo manager. API pagination is followed only on the active Canvas origin. Closing via either the close button or a repeated bookmarklet launch uses one disposer, restoring the original body margin and removing document listeners, temporary placeholders, outlines, and editor serialization hooks.

Each template has a Preview action that opens a large, scrollable, sandboxed full-page preview without an editor or link-resolution prompts. Previewing leaves Canvas content unchanged; insertion/copy from that preview uses the normal page-template path.

Templates declare `data-lxd-destination` on links. Modules navigation resolves from the current course automatically. Other page/module destinations ask the author for a current-course URL, reusing the answer for repeated destinations within that insertion. Cancellation leaves the editor untouched. The template replacement confirmation is retained. Arbitrary Canvas object IDs and API attributes are never transplanted from a sample course. Copying a template with unresolved destinations also requires current-course resolution.

The template editor exports registry-style `id` and `version` fields. Its output must be reviewed, passed through registry validation, and committed to `shared/templates/pages.json`; it does not write to GitHub or Canvas automatically.

Recognition and configuration of components already on a page remain a later feature. Existing page HTML is not rewritten by this migration.

## Release layout and URL compatibility

A single build writes:

- `build/cookbook/`: Cookbook and the legacy catalog JSON URLs, generated from the shared registry.
- `build/releases/<release-id>/`: sidebar, preview/editor/install pages, templates, registry export, CSS, assets, and manifest.
- `build/isaaclabs/`: convenient current-release entry points.
- `compatibility/`: exactly the files to distribute to the existing `LXD-toolbox` endpoints.

The release ID includes channel, relevant source content, compiled CSS, public base URL, and source revision. The manifest records source revision, registry schema version, resource URLs, and SHA-256 hashes for every compatibility file. The sidebar embeds its channel and release URLs; channel detection no longer depends on the script host. Templates and preview CSS are pinned to the matching immutable release, including the development bundle.

These bookmarklet targets stay unchanged:

- Production: `https://i-taylor.github.io/LXD-toolbox/sidebar.js`
- Development: `https://cdn.jsdelivr.net/gh/i-taylor/LXD-toolbox@develop/sidebar.js`

The generated install page retains both bookmarklet strings. Distribution also preserves `index.html`, `preview.html`, `pages-editor.html`, and `pages.json`. Full bundles are served at the old script URLs, avoiding another script-loader origin or a bookmark reinstall.

Stylesheet aliases are emitted at both historical path variants:

- Production: `/canvas-css/dist/canvas-style.css` and `/canvas-css/dist/css/canvas-style.css`.
- Staging: `/canvas-css/staging/canvas-style.css` and `/canvas-css/staging/css/canvas-style.css`.

CSS asset references resolve to the matching immutable release so aliases at different depths do not break images or masks. Existing asset directories remain available. Stable CSS aliases can affect existing courses; changes must remain backward compatible.

## Review and deployment

1. Feature PRs run tests and build/verify both channels. Review artifacts are available from CI.
2. Merging to `develop` publishes staging; merging to `main` publishes production. Both use the same assembly process and save a compatibility artifact for that successful deployment. Existing releases are retained. Deployments are serialized to avoid conflicting updates to the Pages branch.
3. Wait until the immutable release is live. Run **Prepare IsaacLabs distribution PR** with that successful Deploy run ID and the matching channel. This workflow downloads the already-built artifact, checks its source revision and hashes, verifies the hosted resources, and opens a PR against `LXD-toolbox/develop` or `LXD-toolbox/main`. It does not merge the PR.
4. Review and merge that distribution PR normally. The existing LXD development workflow purges jsDelivr when `sidebar.js` changes. Verify that CDN and production responses expose the expected release ID; timestamp query strings alone do not guarantee a CDN refresh.

The distribution workflow requires a repository secret named `LXD_DISTRIBUTION_TOKEN` with narrowly scoped contents and pull-request write access to `i-taylor/LXD-toolbox` (for example, an appropriately scoped GitHub App token). Credentials are setup work for a repository maintainer; none are created, read, or changed by the local integration. The workflow must be present on the default branch before it can be manually dispatched. Nothing publishes from `rethinking-IsaacLabs`.

The two repositories cannot switch atomically. Publishing immutable dependencies first and distributing their pinned bundle second avoids mixed versions. To roll back the sidebar, open a new distribution PR from a previous successful Deploy artifact while its immutable resources are retained. Stable CSS/Cookbook rollback requires reverting the source change and redeploying; rolling back a bookmarklet alone does not roll back those aliases. Do not prune retained releases until no distributed sidebar depends on them.

## Required real-Canvas acceptance before production cutover

- Existing saved production and development bookmarklets open, toggle closed, and reopen without reinstalling.
- Test two courses on each supported Canvas instance; navigate while open, including editor replacement and view/edit transitions.
- Text components merge only into eligible text blocks; video and standalone components remain separate; settings and all variants render correctly.
- Arrangement, deletion, image insertion/swap, placeholder cleanup, undo, and redo work in the real editor.
- Image selection and API results do not carry over after course/page navigation; folders with more than 100 entries paginate correctly.
- Whole-page replacement cancellation preserves content. Template destinations belong to the active course. Save/reopen preserves authoring HTML and excludes temporary helpers.
- Both CSS aliases and all referenced release assets load. Verify development uses staging templates and CSS, and inspect blocked-resource errors under the supported Canvas security policies.
- Confirm keyboard operation, visible focus, resizing, and narrow-screen behavior.

Automated tests and the preview harness cover extraction parity, wrappers, escaped settings, bounds, variants, context discovery, API credentials/pagination, stale requests, and editor replacement. They do not replace the acceptance checks above.

## Adding a New Canvas component

`shared/registry/components.json` is the single source for both tools. Add one record with `"family": "new-canvas"` and rebuild; it appears in the Cookbook's New Canvas page and in the sidebar automatically.

- The sidebar tile category comes from the Cookbook `category` (see `SIDEBAR_CATEGORY` in `shared/registry/index.mjs`). A new Cookbook category must be mapped there; validation fails otherwise.
- The optional `sidebar` block only customizes the tile (name, order, colour, thumbnail, description). New Canvas components cannot be hidden from the sidebar (`"enabled": false` fails validation).
- Legacy components appear in the sidebar only with `"sidebar": { "enabled": true, ... }`.

## Variants (e.g. Graphical Highlight colours)

A component's colour/style options are defined **once**, in its `variants` list. Each variant adds a CSS class to the component's root element (validation checks the class exists in `canvas-style.less`).

- **Sidebar:** one tile, with a chip per variant.
- **Cookbook:** the component's card, plus one generated card per non-default variant with the ID/anchor `<component-id>-<variant-id>` (e.g. `#new-canvas-graphical-highlight-maize`). A variant may carry its own `title`, `description`, `keywords` and `previewHtml` for its card.
- **To add a colour:** add one entry to `variants`. Separate `baseId` entries are no longer allowed.

```mermaid
flowchart LR
  subgraph REG["shared/registry/components.json — one entry"]
    B["Graphical Highlight<br/>snippetHtml: &lt;section class=&quot;graphical-highlight&quot;&gt;"]
    V1["Default"]
    V2["UM Blue → class um-blue"]
    V3["Maize → class maize"]
    V4["Cool Blue → class cool-blue"]
    B --- V1 & V2 & V3 & V4
  end
  REG -- "build: cookbookElements()" --> CB
  REG -- "build: sidebarComponents()" --> SB
  subgraph CB["Cookbook (New Canvas page)"]
    C1["#new-canvas-graphical-highlight"]
    C2["#…-um-blue"]
    C3["#…-maize"]
    C4["#…-cool-blue"]
  end
  subgraph SB["IsaacLabs sidebar (Text)"]
    T["Graphical Highlight tile<br/>chips: ● Default ● UM Blue ● Maize ● Cool Blue"]
  end
```
