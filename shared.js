// Resolve existing site URLs against the media library. Keep the original on failure.
(async () => {
  const base = new URL('.', document.currentScript.src);
  const response = await fetch(new URL('manifest.json', base));
  if (!response.ok) return;
  const files = await response.json();
  const pending = new WeakMap();

  function update(element) {
    const attr = element.tagName === 'VIDEO' ? 'poster' : 'src';
    const local = element.getAttribute(attr);
    if (!local || pending.get(element) === local) return;
    const url = new URL(local, document.baseURI);
    if (url.origin !== location.origin || url.pathname.startsWith(base.pathname)) return;
    const path = decodeURIComponent(url.pathname);
    const key = path.endsWith('/favicon.svg')
      ? (path.startsWith('/spacelab/') ? 'spacelab/favicon.svg' : 'academic/favicon.svg')
      : path.match(/(?:^|\/)((?:images|posters)\/.+)$/)?.[1];
    if (!key || !files[key]) return;
    const shared = new URL(files[key], base);
    if (shared.origin !== base.origin || !shared.pathname.startsWith(base.pathname)) return;
    pending.set(element, local);
    const probe = new Image();
    probe.onload = () => {
      if (element.getAttribute(attr) === local) element.setAttribute(attr, shared.href);
      pending.delete(element);
    };
    probe.onerror = () => pending.delete(element);
    probe.src = shared.href;
  }

  function scan(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.matches('img,video[poster]')) update(node);
    node.querySelectorAll('img,video[poster]').forEach(update);
  }

  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'attributes') update(record.target);
      else record.addedNodes.forEach(scan);
    }
  }).observe(document.documentElement, {
    subtree: true, childList: true, attributes: true, attributeFilter: ['src', 'poster']
  });
  scan(document.documentElement);
})().catch(error => console.warn('Using bundled lab images', error));
