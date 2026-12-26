import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri'
import type { Element, Properties } from 'hast'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

type Plugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number]
type Repository = {
  description?: string
  language?: string
  stars?: number
  forks?: number
}

const githubPages = /^(apps|collections|enterprise|features|login|marketplace|orgs|search|settings|sponsors|topics|users)$/i
const count = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

function repositoryPath(href: string) {
  const match = /^https?:\/\/(?:www\.)?github\.com\/([a-z0-9][a-z0-9-]{0,38})\/([\w.-]+)\/?(?:[?#].*)?$/i.exec(href)
  if (!match) return
  const owner = match[1]
  const repo = match[2].replace(/\.git$/i, '')
  if (githubPages.test(owner)) return
  if (!repo || repo.length > 100 || repo === '.' || repo === '..') return
  return { owner, repo }
}

async function getRepository(path: string, request: typeof fetch, cacheDir?: string): Promise<Repository> {
  const file = cacheDir && join(cacheDir, encodeURIComponent(path.toLowerCase()) + '.json')
  try {
    const response = await request(`https://api.github.com/repos/${path}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'saoci-home' },
      redirect: 'error',
      signal: AbortSignal.timeout(2500),
    })
    if (response.status === 404) return {}
    if (!response.ok) throw new Error(response.statusText)
    const data = await response.json()
    const repo: Repository = {
      description: typeof data.description === 'string' ? data.description.trim() : undefined,
      language: typeof data.language === 'string' ? data.language : undefined,
      stars: Number.isSafeInteger(data.stargazers_count) ? data.stargazers_count : undefined,
      forks: Number.isSafeInteger(data.forks_count) ? data.forks_count : undefined,
    }
    if (cacheDir && file) {
      try {
        await mkdir(cacheDir, { recursive: true })
        await writeFile(file, JSON.stringify(repo))
      } catch { /* Read-only builds can still use the response. */ }
    }
    return repo
  } catch {
    if (file) {
      try { return JSON.parse(await readFile(file, 'utf8')) ?? {} } catch { /* No snapshot yet. */ }
    }
    return {}
  }
}

// Keep author and API text as text nodes, including in the RSS version.
function tag(tagName: string, properties: Properties, ...children: (string | Element)[]): Element {
  return {
    type: 'element', tagName, properties,
    children: children.map(child => typeof child === 'string' ? { type: 'text', value: child } : child),
  }
}

const paths = {
  repo: 'M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12v-4M9 3v7l2.5-1.5L14 10V3',
  arrow: 'M5 19 19 5M8 5h11v11',
  star: 'm12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1Z',
  fork: 'M5 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm14 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM5 8v2q0 2 2 2h10q2 0 2-2V8m-7 4v4m0 5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
}

function icon(name: keyof typeof paths) {
  return tag('svg', {
    viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  }, tag('path', { d: paths[name] }))
}

function card(href: string, owner: string, repo: string, label: string, data: Repository) {
  const title = tag('span', { className: ['github-title'] }, icon('repo'),
    tag('span', {}, owner, ' / ', tag('strong', {}, repo)), icon('arrow'))
  const meta = tag('span', { className: ['github-meta'] })
  if (data.language) meta.children.push(tag('span', { className: ['github-language'], 'data-language': data.language }, data.language))
  for (const [name, value] of [['star', data.stars], ['fork', data.forks]] as const) {
    if (value === undefined) continue
    const stat = `${value} ${name}${value === 1 ? '' : 's'}`
    meta.children.push(tag('span', { title: stat, 'aria-label': stat }, ' ', icon(name), ' ', count.format(value)))
  }
  meta.children.push(tag('span', { className: ['github-source'] }, ' GitHub'))
  const description = label || data.description
  const body = description ? [tag('span', { className: ['github-description'] }, description), ' '] : []
  return tag('a', { className: ['github-card'], href }, title, ' ', ...body, meta)
}

export function githubCards(request = fetch, cacheDir?: string): Plugin {
  const cache = new Map<string, Promise<Repository>>()
  return {
    name: 'explicit-github-cards',
    element: {
      filter: ['p'],
      async visit(node, ctx) {
        if (ctx.parent(node).type !== 'root' || node.children.length !== 2) return
        const [prefix, link] = node.children
        if (prefix.type !== 'text' || !/^:github=[ \t]*$/.test(prefix.value)) return
        if (link.type !== 'element' || link.tagName !== 'a' || typeof link.properties.href !== 'string') return
        if (link.children.some(child => child.type !== 'text')) return
        const href = link.properties.href
        const parsed = repositoryPath(href)
        if (!parsed) return
        const { owner, repo } = parsed
        const path = `${owner}/${repo}`
        const key = path.toLowerCase()
        const metadata = cache.get(key) ?? getRepository(path, request, cacheDir)
        cache.set(key, metadata)
        const label = ctx.textContent(link).trim()
        return card(href, owner, repo, label === href ? '' : label, await metadata)
      },
    },
  }
}
