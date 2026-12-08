# Maintaining canvas-css (Cookbook + IsaacLabs sidebar)

This repo is the single source for the Canvas stylesheet, the Cookbook, and the IsaacLabs sidebar. Components are defined once in `shared/registry/components.json`, and both tools are built from it.

## The big picture

Every change follows the same path:

```
feature branch → PR to develop → staging → PR develop→main → production
                                     ↓                           ↓
                      (sidebar) distribute PR → LXD-toolbox develop / main
```

The Cookbook and CSS publish automatically on merge. The sidebar needs one extra manual step: a distribution PR into `LXD-toolbox`, because that repo is what the existing bookmarklets load.

| What | Where it's edited |
| --- | --- |
| Component definitions (markup, Cookbook text, sidebar tile) | `shared/registry/components.json` |
| Configurable component HTML generators | `shared/renderers/index.mjs` |
| Cookbook ↔ sidebar category mapping, registry helpers | `shared/registry/index.mjs` |
| Whole-page templates | `shared/templates/pages.json` |
| Styles and images | `src/less/canvas-style.less`, `src/assets/` |
| Sidebar UI and Canvas integration | `isaaclabs/sidebar/`, `isaaclabs/canvas/` |

## 1. One-time setup

```bash
git clone https://github.com/academic-innovation/canvas-css && cd canvas-css
npm install          # Node 22+
```

## 2. Start a branch

```bash
git switch develop && git pull
git switch -c add-zoom-callout     # one branch per change
```

## 3. Make the change

### A. Edit an existing component's text or markup

Find its record in `shared/registry/components.json` by `id` and edit `snippetHtml` (what authors insert) and/or `previewHtml` (the Cookbook example). Both tools update.

### B. Add a new component

1. If it needs new styles, add them to `src/less/canvas-style.less` (images go in `src/assets/`).
2. Copy the closest existing record in `components.json`, paste it next to its relatives, and change:
   - `id` — unique, lowercase-hyphenated. **Never rename it later**: it is the Cookbook link anchor.
   - `title`, `description`, `keywords`, `previewHtml`, `snippetHtml`
   - `category` — reuse an existing one if possible. A new category must also be added to `SIDEBAR_CATEGORY` in `shared/registry/index.mjs` (validation fails otherwise).
   - `family: "new-canvas"` and `wrapper: "new-canvas"` for New Canvas components.
3. Optional: customize the sidebar tile in the `sidebar` block — `name`, `order` (decimals like `4.3` slot between existing tiles), `color`, `thumbnailHtml`. Omit it and a default tile is generated.

New Canvas components always appear in the sidebar. Legacy components appear only with `"sidebar": { "enabled": true }`.

### C. Add a colour option to a component

Add one entry to that component's `variants` list (`id`, `label`, `className`, `color`, `baseClass`) and define the class in the Less file. A Cookbook card and a sidebar chip are generated automatically. Do not create a separate record.

### D. Make a component configurable (e.g. table rows/columns)

1. Add a `settings` list to the record. Field types: `text`, `number` (with `min`/`max`/`default`), `checkbox`.
2. Write a function in `shared/renderers/index.mjs` that takes those values and returns HTML. Pass user-typed text through `escapeText()`.
3. Register it in the `renderers` map and set `rendererId` on the record to the same key.

### E. Add or change a whole-page template

Build it in `isaaclabs/pages-editor.html` (open it via `npm run preview`), export it, and paste the result into `shared/templates/pages.json`. Templates must not contain course-specific URLs.

### F. Styles only

Edit `src/less/canvas-style.less`. Every course loads this file live, so keep changes backward compatible: don't rename or remove classes courses already use.

## 4. Check it locally

```bash
npm run dev          # Cookbook with live reload at localhost:5173 — check the new card
npm run validate     # IDs, categories, variant classes, templates
npm test
```

Then test the sidebar in real Canvas:

```bash
npm run build:local
npm run preview      # leave running
```

1. Open `http://127.0.0.1:4173/isaaclabs/index.html#local-test`.
2. Drag **IsaacLabs Local Test** to your bookmarks bar (once).
3. In a test course, edit an unpublished page and click the bookmarklet. Insert the component, try its settings and variants, undo, save, and reopen.

After code changes, rebuild, then click the bookmarklet twice (close, then reopen) to load the new build. See [docs/testing-in-canvas.md](docs/testing-in-canvas.md) for the full checklist.

## 5. Ship to staging

```bash
git add -A && git commit -m "Add Zoom callout" && git push -u origin add-zoom-callout
```

1. Open a PR into `develop`. CI runs the tests and builds both channels.
2. Merge. The **Deploy** workflow publishes the staging Cookbook and staging CSS.
3. **Sidebar:** GitHub → Actions → **Prepare IsaacLabs distribution PR**. Enter the Deploy run's ID and choose `staging`. It opens a PR on `LXD-toolbox/develop`.
4. Review and merge that PR. The **Dev** bookmarklet (jsDelivr `@develop`) now serves the new sidebar. Confirm it shows the new release ID.

## 6. Ship to production

1. Open a PR `develop` → `main` and merge. This publishes the production Cookbook and CSS.
2. Run the distribution workflow again with the production Deploy run ID and `production`.
3. Merge the resulting PR on `LXD-toolbox/main`. The production bookmarklet now serves it.

## Ongoing rules

- **Only edit files in canvas-css.** Files in LXD-toolbox are build output and get overwritten.
- **Never change or reuse an `id`.** Old links and anchors depend on them.
- **Keep CSS backward compatible.** Existing courses load the live stylesheet.
- **Don't prune old releases** under `build/releases/` on gh-pages. Distributed sidebars point at them.
- **Rollback:** for the sidebar, rerun the distribution workflow with an older successful Deploy run ID. For CSS or the Cookbook, revert the commit and merge again.

## Prerequisites for the release flow

- The distribution workflow (`.github/workflows/distribute-isaaclabs.yml`) must be on the default branch before it can be run.
- The repo needs an `LXD_DISTRIBUTION_TOKEN` secret that can open PRs on `i-taylor/LXD-toolbox`.
- Before the first production switchover, complete the real-Canvas acceptance checks in [docs/isaaclabs-integration.md](docs/isaaclabs-integration.md).
