# IsaacLabs maintenance

IsaacLabs is now built in this repository from a shared component registry. Start with [the integration guide](../docs/isaaclabs-integration.md) for source locations, local preview, Canvas context behavior, compatibility URLs, release review, and rollback.

Edit component definitions in `shared/registry/components.json`, configurable generators in `shared/renderers/index.mjs`, and templates in `shared/templates/pages.json`. The sidebar source is `isaaclabs/sidebar/index.js`.

Do not edit generated `sidebar.js` or `pages.json` in the distribution repository after cutover. `npm run build` assembles both interfaces and generates `compatibility/`; distribution happens through a separately reviewed PR.
