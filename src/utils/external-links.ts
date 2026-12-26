export interface LinkPolicy {
  site: string
  current: string
  redirect: string
  newTab: boolean
  trustedDomains: string[]
}

function internal(url: URL, site: string, current: string) {
  return [site, current].some(origin => url.host === new URL(origin).host)
}

export function outboundHref(value: string, policy: LinkPolicy) {
  const url = URL.parse(value, policy.site)
  if (!url) return /^https?:/i.test(value.trim()) ? policy.redirect : undefined
  if (/^(javascript|data|vbscript|file|blob):$/.test(url.protocol)) return policy.redirect
  if (!/^https?:$/.test(url.protocol)) return
  if (url.username || url.password) return policy.redirect
  if (internal(url, policy.site, policy.current)) return
  if (policy.trustedDomains.some(domain => domain.trim().toLowerCase() === url.hostname)) return url.href
  return policy.redirect + '#' + new URLSearchParams({ url: url.href })
}

export function destination(hash: string, site: string, current: string) {
  const values = new URLSearchParams(hash.slice(1)).getAll('url')
  if (values.length !== 1 || !/^https?:\/\/[^/]/i.test(values[0]) || /[\s\\\u0000-\u001f\u007f]/.test(values[0])) return
  let url: URL
  try { url = new URL(values[0]) } catch { return }
  if (url.username || url.password || internal(url, site, current)) return
  return url
}
