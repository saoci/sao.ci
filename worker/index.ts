import { umami, urls } from '../src/config.ts'
import type { UmamiConfig } from '../src/types/config.ts'
import { collectStats, type Snapshot } from './umami.ts'

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  UMAMI_STATS: {
    get<T>(key: string, type: 'json'): Promise<T | null>
    put(key: string, value: string): Promise<void>
  }
  UMAMI_API_KEY?: string
  UMAMI_API_URL?: string
}

export function statsWorker(config: UmamiConfig) {
  const id = config.websiteId.trim()
  const showPosts = config.showListViews || config.showPostViews
  const enabled = id && (showPosts || config.showSiteStats)
  const endpoint = (env: Env) => (env.UMAMI_API_URL || 'https://api.umami.is/v1').replace(/\/$/, '')
    + '/websites/' + encodeURIComponent(id)
  const cacheKey = (env: Env) => 'umami:v1:' + endpoint(env)

  return {
    async scheduled({ scheduledTime }: { scheduledTime: number }, env: Env) {
      if (!enabled || !env.UMAMI_API_KEY) return
      const key = cacheKey(env)
      const previous = await env.UMAMI_STATS.get<Snapshot>(key, 'json')
      if (previous && previous.updatedAt >= scheduledTime) return
      const manifest = await env.ASSETS.fetch(new Request(new URL('/assets/umami-posts.json', urls.site)))
      if (!manifest.ok) throw new Error('无法读取已发布的文章路径，请先构建站点')
      const paths: string[] = await manifest.json()
      const snapshot = await collectStats(endpoint(env), env.UMAMI_API_KEY, paths, scheduledTime, previous?.archive)
      // Only replace the last successful snapshot after all pages have been fetched.
      await env.UMAMI_STATS.put(key, JSON.stringify(snapshot))
    },

    async fetch(request: Request, env: Env) {
      if (new URL(request.url).pathname !== '/api/stats') return env.ASSETS.fetch(request)
      if (request.method !== 'GET') return new Response(null, { status: 405, headers: { Allow: 'GET' } })
      if (!enabled || !env.UMAMI_API_KEY) return new Response(null, { status: 204 })
      const snapshot = await env.UMAMI_STATS.get<Snapshot>(cacheKey(env), 'json')
      if (!snapshot) return new Response(null, { status: 204 })
      const { pageviews, visitors, posts } = snapshot.stats
      return Response.json({
        ...(config.showSiteStats && { pageviews, visitors }),
        ...(showPosts && { posts }),
      }, { headers: { 'Cache-Control': 'public, max-age=60' } })
    },
  }
}

export default statsWorker(umami)
