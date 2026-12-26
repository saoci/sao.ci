// file:// has no web server to resolve a directory index or a clean URL.
export function localPage(href: string) {
  if (location.protocol !== 'file:' || href.startsWith('#') || href.startsWith('?')) return href
  const url = new URL(href, document.baseURI)
  if (url.protocol !== 'file:') return href
  if (url.pathname.endsWith('/')) url.pathname += 'index.html'
  else if (document.documentElement.dataset.urlFormat === 'clean' && !/\.[^/]+$/.test(url.pathname)) {
    url.pathname += '.html'
  }
  return url.href
}
