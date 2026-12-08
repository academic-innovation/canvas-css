// Configurable authoring HTML shared by Cookbook and IsaacLabs.
function buildTable(cls, s) {
    const cols = Math.max(1, Math.min(8,  +s.cols || 3));
    const rows = Math.max(1, Math.min(15, +s.rows || 3));
    const cls_ = cls ? ` class="${cls}"` : '';
    const th    = Array(cols).fill('<th>Header</th>').join('');
    const td    = Array(cols).fill('<td>Cell</td>').join('');
    const thead = s.header ? `<thead>\n        <tr>${th}</tr>\n      </thead>\n      ` : '';
    const tbody = Array(rows).fill(`<tr>${td}</tr>`).join('\n        ');
    return `<div class="new-canvas">\n<section class="text-block">\n  <div class="table-container">\n    <table${cls_}>\n      ${thead}<tbody>\n        ${tbody}\n      </tbody>\n    </table>\n  </div>\n</section>\n</div>`;
  }

const renderer8 = function(s) {
        const q = escapeText(s.quote || 'Put quote text here');
        const a = escapeText(s.author || 'Put author name here');
        return `<div class="new-canvas">\n<section class="text-block">\n  <blockquote>\n    <p>${q}</p>\n    <p>${a}</p>\n  </blockquote>\n</section>\n</div>`;
      };

const renderer13 = function(s) {
        const t = (s.title || 'Course Title').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<div class="new-canvas">\n<section class="display-header">\n  <div class="heading">\n    <div>\n      <h2>Welcome to <strong>${t}</strong></h2>\n      <img class="um-logo" role="presentation" src="https://shared-files.online.umich.edu/michigan-online/course-images/current/umichlogo.png" alt="" width="71" height="75">\n    </div>\n    <div class="collage">\n      <div>&nbsp;</div>\n      <div><img src="PASTE_IMAGE_URL" alt="Describe the image"></div>\n    </div>\n  </div>\n  <div class="nav-links">\n    <ul>\n      <li><p><a href="PASTE_LINK_URL">Start Here</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">See Syllabus</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">See Modules</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">Get Course Support</a></p></li>\n    </ul>\n  </div>\n</section>\n</div>`;
      };

const renderer14 = function(s) {
        const num   = Math.max(1, +s.num   || 1);
        const total = Math.max(2, +s.total || 3);
        const t     = (s.title || 'Course Title').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<div class="new-canvas">\n<section class="display-header">\n  <div class="heading">\n    <div>\n      <p class="tag">Course ${num} of ${total}</p>\n      <h2>Welcome to <strong>${t}</strong></h2>\n      <img class="um-logo" role="presentation" src="https://shared-files.online.umich.edu/michigan-online/course-images/current/umichlogo.png" alt="" width="71" height="75">\n    </div>\n    <div class="collage">\n      <div>&nbsp;</div>\n      <div><img src="PASTE_IMAGE_URL" alt="Describe the image"></div>\n    </div>\n  </div>\n  <div class="nav-links">\n    <ul>\n      <li><p><a href="PASTE_LINK_URL">Start Here</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">See Syllabus</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">See Modules</a></p></li>\n      <li><p><a href="PASTE_LINK_URL">Get Course Support</a></p></li>\n    </ul>\n  </div>\n</section>\n</div>`;
      };

const renderer16 = function(s) {
        const n = Math.max(1, Math.min(12, +s.items || 3));
        const details = Array.from({ length: n }, (_, i) =>
          `    <details>\n      <summary>Accordion Item Title ${i + 1}</summary>\n      <div>\n        <p>Content for accordion item ${i + 1}.</p>\n      </div>\n    </details>`
        ).join('\n');
        return `<div class="new-canvas">\n<section>\n  <section class="accordion">\n    <h2>Frequently Asked Questions</h2>\n${details}\n  </section>\n</section>\n</div>`;
      };

const renderer30 = function(s) { return buildTable('', s); };

const renderer31 = function(s) { return buildTable('alternate-rows', s); };

const renderer32 = function(s) { return buildTable('alternate-columns', s); };

export function escapeText(value) { return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }

export const renderers = {
  'new-canvas-pull-quote': renderer8,
  'new-canvas-course-display-header': renderer13,
  'isaaclabs-course-display-header-series': renderer14,
  'new-canvas-accordion': renderer16,
  'new-canvas-table': renderer30,
  'new-canvas-table-alternate-rows': renderer31,
  'new-canvas-table-alternate-columns': renderer32,
};
