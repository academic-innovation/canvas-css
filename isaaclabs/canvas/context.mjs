export function findEditor(scope) {
  const editorIn = target => {
    const tiny = target?.tinymce;
    const editor = tiny?.activeEditor || tiny?.editors?.[0];
    try { return editor && !editor.removed && editor.getBody() ? editor : null; } catch { return null; }
  };
  const direct = editorIn(scope);
  if (direct) return direct;
  for (const frame of scope.document.querySelectorAll('iframe')) {
    try { const editor = editorIn(frame.contentWindow); if (editor) return editor; } catch { /* inaccessible frame */ }
  }
  return null;
}

export function readContext(scope) {
  const { origin, pathname, search } = scope.location;
  const courseId = pathname.match(/\/courses\/(\d+)(?:\/|$)/)?.[1] || null;
  const page = pathname.match(/\/pages\/([^/]+)/)?.[1];
  return { origin, courseId, pageSlug: page && page !== 'new' ? page : null,
    route: pathname + search, editor: findEditor(scope) };
}

export function createCanvasContext(scope, onChange = () => {}) {
  let current = readContext(scope);
  let controller = new AbortController();
  let disposed = false;
  function refresh() {
    if (disposed) return current;
    const next = readContext(scope);
    if (next.origin !== current.origin || next.route !== current.route || next.editor !== current.editor) {
      const previous = current;
      controller.abort(); controller = new AbortController(); current = next;
      onChange(next, previous);
    }
    return current;
  }
  const timer = scope.setInterval(refresh, 750);
  scope.addEventListener('popstate', refresh);
  scope.addEventListener('hashchange', refresh);
  return {
    get: refresh,
    async requestJSON(path) {
      const context = refresh();
      const signal = controller.signal;
      let url = new URL(path, context.origin);
      let result;
      const visited = new Set();
      while (url) {
        if (url.origin !== context.origin || !url.pathname.startsWith('/api/v1/')) throw new Error('Expected same-origin Canvas API');
        if (visited.has(url.href)) throw new Error('Canvas pagination loop');
        visited.add(url.href);
        const response = await scope.fetch(url.href, { credentials: 'same-origin', headers: { Accept: 'application/json' }, signal });
        if (!response.ok) throw new Error(`Canvas request failed (${response.status})`);
        const data = await response.json();
        result = result === undefined ? data : result.concat(data);
        const next = response.headers.get('Link')?.match(/<([^>]+)>;\s*rel="next"/)?.[1];
        url = next && Array.isArray(data) ? new URL(next, url) : null;
      }
      refresh();
      if (disposed || signal.aborted) throw new DOMException('Canvas context changed', 'AbortError');
      return result;
    },
    mutate(editor, action) {
      if (disposed || refresh().editor !== editor) throw new Error('Canvas editor changed; select the current editor again');
      editor.undoManager.transact(action);
    },
    dispose() {
      disposed = true; controller.abort(); scope.clearInterval(timer);
      scope.removeEventListener('popstate', refresh); scope.removeEventListener('hashchange', refresh);
    },
  };
}
