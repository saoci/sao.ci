import type { Hit, Pagefind } from '../types/search'

const root = document.documentElement.dataset.root ?? './'

async function candidates(query: string) {
  if (location.protocol === 'file:') return offlinePosts(query)

  const url = new URL(root + 'pagefind/pagefind.js', document.baseURI).href
  const pagefind: Pagefind = await import(/* @vite-ignore */ url)
  const { results } = await pagefind.search(query)
  return results
}

export async function searchPosts(query: string) {
  const matches = await candidates(query)
  const terms = query.toLowerCase().replace(/^"(.+)"$/, '$1').split(/\s+/)
  const limit = matches.length
  let offset = 0

  return async function nextPage() {
    const hits: Hit[] = []
    while (offset < limit && hits.length < 10) {
      const batch = matches.slice(offset, Math.min(limit, offset + 10 - hits.length))
      const loaded = await Promise.all(batch.map(match => match.data()))
      offset += batch.length
      for (const hit of loaded) {
        // Pagefind can omit unknown Chinese words and match only a common particle.
        const text = hit.content.toLowerCase()
        if (terms.every(term => text.includes(term))) hits.push(hit)
      }
    }
    return { hits, hasMore: offset < limit }
  }
}

// Browsers block ES modules and index fetches on unzipped file:// pages.
async function offlinePosts(query: string) {
  if (!window.saociPosts) {
    const script = document.createElement('script')
    script.src = root + 'pagefind/offline.js'
    try {
      await new Promise<void>((resolve, reject) => {
        script.onload = () => resolve()
        script.onerror = reject
        document.head.append(script)
      })
    } finally {
      script.remove()
    }
  }
  if (!window.saociPosts) throw new Error('Missing offline index')
  const first = query.toLowerCase().split(/\s+/)[0]
  return window.saociPosts.map(({ url, title, labels, text }) => ({
    async data(): Promise<Hit> {
      const start = Math.max(0, text.toLowerCase().indexOf(first) - 18)
      const preview = (start ? '…' : '') + text.slice(start, start + 90)
      return { url: root + url, content: [title, text, labels].join(' '), meta: { title, preview } }
    },
  }))
}
