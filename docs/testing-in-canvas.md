# Testing IsaacLabs in Canvas

## Use your current local branch

1. From the `canvas-css` folder on `rethinking-IsaacLabs`, run `npm run build:local`. Run `npm run preview` in a terminal and leave it running. Rebuild after source changes; click the bookmarklet again to close an open sidebar, then again to load the new build. A currently running preview server must be restarted after changes to `scripts/preview.mjs`.
2. In the same browser you use for Canvas, open `http://127.0.0.1:4173/isaaclabs/index.html#local-test`.
3. Find **Local test — this computer** in the Canvas Sidebar card. Drag **IsaacLabs Local Test** to your bookmarks bar. This is separate from your existing production and development bookmarks, which continue to load the published versions.
4. Open a test course and edit a new unpublished page. Click **IsaacLabs Local Test** while on that Canvas page. The sidebar should show its Dev badge.
5. If your browser requests permission for Canvas to reach this computer's local preview server, this request is expected for the local test. Browser/Canvas policies may still block localhost. Do not disable browser protections to work around a block; report the error so a separately hosted test release can be prepared instead.

The preview server shares only the generated public build files and does not receive your Canvas login session or course contents. Course-file requests still go directly from the sidebar to the current Canvas origin.

## What to check

- **Pages → Preview** opens a large, scrollable preview of the complete template without changing the Canvas editor. Preview links are inactive. Closing the preview leaves the editor as it was. You can also inspect templates when no editor/course is open.
- **Use this page** still asks before replacing existing page content. Canceling keeps both the editor and the preview available. It never asks for course links: Modules links to the current course, and every other template link is left as a `#` placeholder to set afterward with the Canvas link tool. Test on a disposable page, then verify Canvas undo.
- Insert a text block, callout, accordion, table, and color variant. Check configuration values and undo/redo.
- Arrange sections, insert/swap an image from the current course, and toggle block outlines.
- Navigate to another page/course while the sidebar is open. Images and editor operations must use the new context.
- Close/reopen the sidebar and save/reopen the test page. Temporary outlines and placeholder sections must not appear in the saved page.

The sidebar's previews use the new build's matching CSS. The main Canvas editor and saved page still use the course's installed theme stylesheet. This local bookmarklet does not change course/account theme settings. If those styles differ, compare the preview with the editor and test the staging stylesheet through your normal Canvas test-theme process before publishing.

## Hosted testing later

If localhost is blocked, use a dedicated hosted test release with matching templates/CSS. No hosted branch release has been published by these local changes. The existing jsDelivr `@develop` bookmarklet will not test this branch until a reviewed compatibility release has actually been distributed.
