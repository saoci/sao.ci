import { externalLinks, urls } from '../config.ts'
import type { UrlConfig } from '../types/config'

type Entry = { id: string; data: { date: Date; permalink?: string } }

// Keep route parameters, public links and on-disk names distinct.
function route(value: string) {
  const path = value.replace(/^\//, '').replace(/\/$/, '')
  if (!/^[\p{L}\p{N}_-]+(?:\/[\p{L}\p{N}_-]+)*$/u.test(path)
    || /^(?:index|assets|_astro|pagefind)(?:\/|$)/i.test(path) || /\/index$/i.test(path)) {
    throw new Error(`无效的站内路径「${value}」。请检查 src/config.ts 或文章 permalink，路径无需 .html 后缀。`)
  }
  return path
}

export function createUrls(config: UrlConfig, redirectPath?: string) {
  const suffix = { html: '.html', directory: '/', clean: '' }[config.format]
  if (suffix === undefined) throw new Error('网址格式应为 html、directory 或 clean')
  const site = new URL(config.site)
  if (!/^https?:$/.test(site.protocol) || site.href !== site.origin + '/') {
    throw new Error('urls.site 需填写完整站点根地址，例如 https://sao.ci/')
  }
  const pages = Object.entries(config.pages).map(([key, value]) => ({ key, path: route(value) }))
  const redirect = redirectPath === undefined ? undefined : route(redirectPath)
  const pagePaths = new Map(pages.map(({ key, path }) => [key, path + suffix]))
  function page(key: string) {
    if (key === 'index') return './'
    const path = pagePaths.get(key)
    if (!path) throw new Error(`未配置页面地址：${key}`)
    return path
  }

  function postRoute({ id, data }: Entry) {
    if (data.permalink) return route(data.permalink)
    const [year, month, day] = data.date.toISOString().slice(0, 10).split('-')
    const parts: Record<string, string> = { slug: id, year, month, day }
    return route(config.post.replace(/:(year|month|day|slug)(?![a-z])/g, (_, key) => parts[key]))
  }

  function checkPaths(posts: Entry[]) {
    const used = new Map<string, string>()
    function add(path: string, label: string) {
      const key = path.toLowerCase()
      const previous = used.get(key)
      if (previous) throw new Error(`网址冲突 /${path}${suffix}：${previous} 和 ${label}`)
      used.set(key, label)
    }
    for (const { path, key } of pages) add(path, `页面 ${key}`)
    if (redirect) add(redirect, '外链确认页')
    for (const post of posts) add(postRoute(post), `随笔 ${post.id}`)
  }

  checkPaths([])
  const post = (entry: Entry) => postRoute(entry) + suffix

  // Existing project links and Markdown may still use the original flat filenames.
  function resolveLink(value: string, posts: Entry[]) {
    if (/^(?:[a-z][\w+.-]*:|\/\/|#|\?)/i.test(value)) return value
    const [path] = value.replace(/^\.?\//, '').split(/[?#]/)
    const tail = value.slice(value.search(/[?#]|$/))
    if (!path || path === 'index.html') return page('index') + tail
    if (path.endsWith('.html')) {
      const id = path.slice(0, -5)
      if (pagePaths.has(id)) return page(id) + tail
      const entry = posts.find(p => p.id === id)
      if (entry) return post(entry) + tail
    }
    return path + tail
  }

  return {
    pages, page, post, postRoute, checkPaths, resolveLink,
    redirect: redirect ? { path: redirect, href: redirect + suffix } : undefined,
  }
}

export const paths = createUrls(urls, externalLinks.enabled ? externalLinks.path : undefined)

export function linkPolicy(url: URL) {
  if (!paths.redirect) return
  return {
    site: urls.site, current: url.href, redirect: rootFrom(url) + paths.redirect.href,
    newTab: externalLinks.newTab, trustedDomains: externalLinks.trustedDomains,
  }
}

// Resolve links from nested pages without a <base> tag, which would break #anchors.
export function rootFrom(url: URL) {
  return '../'.repeat(url.pathname.slice(1).split('/').length - 1)
}

export function fromRoot(root: string, path: string) {
  if (/^(?:[a-z][\w+.-]*:|\/\/|#|\?)/i.test(path)) return path
  return root + path.replace(/^\//, '')
}
