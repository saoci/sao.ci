import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { umami } from '../src/config.ts'
import { statsWorker } from '../worker/index.ts'

const config = { ...umami, websiteId: ' test-site ', showPostViews: true, showListViews: true, showSiteStats: true }
const worker = statsWorker(config)
const request = new Request('https://example.com/api/stats')
const day = 86_400_000
const today = Date.UTC(2026, 11, 29)

test('the inline bootstrap waits for both load and idle, then tracks the canonical path once', () => {
  const component = readFileSync(new URL('../src/components/misc/Umami.astro', import.meta.url), 'utf8')
  const source = component.match(/<script is:inline[^>]*>([\s\S]+?)<\/script>/)[1]
  const origin = 'https://example.com'
  const path = '/post/one.html'
  const calls = []
  const window = new EventTarget()
  const document = {
    currentScript: { dataset: { id: 'site', tracker: config.scriptUrl, origin, path } },
    createElement: tag => ({ tag, dataset: {} }),
    head: { append: script => calls.push(script) },
    querySelector: () => null,
    querySelectorAll: () => [{}],
  }
  const fetch = async url => { calls.push(url); return new Response(null, { status: 204 }) }
  const idle = []
  window.requestIdleCallback = fn => idle.push(fn)
  window.umami = { track: transform => calls.push(transform({ url: '/post/one?giscus=private#comments' }).url) }
  const run = url => runInNewContext(source, { window, document, fetch, location: new URL(url), AbortSignal })
  run('file:///post/one.html')
  run('https://preview.example.com/post/one')
  run(origin + '/post/one?ref=blog#comments')
  assert.deepEqual(idle, [])
  assert.deepEqual(calls, [])
  window.dispatchEvent(new Event('load'))
  window.dispatchEvent(new Event('load'))
  assert.equal(idle.length, 1)
  assert.deepEqual(calls, [])
  idle[0]()
  const [script, url] = calls
  assert.equal(url, '/api/stats')
  assert.equal(script.tag, 'script')
  assert.equal(script.src, config.scriptUrl)
  assert.equal(script.async, true)
  assert.equal(script.dataset.websiteId, 'site')
  assert.equal(script.dataset.autoTrack, 'false')
  script.onload()
  assert.deepEqual(calls.slice(1), ['/api/stats', path])
})

function environment(paths = ['/post/one.html']) {
  const kv = new Map()
  return {
    UMAMI_API_KEY: 'test-only',
    UMAMI_STATS: {
      get: async key => JSON.parse(kv.get(key) ?? 'null'),
      put: async (key, value) => kv.set(key, value),
    },
    ASSETS: {
      fetch: async req => new URL(req.url).pathname === '/assets/umami-posts.json'
        ? Response.json(paths) : new Response('static'),
    },
  }
}

test('blank website IDs, hidden counters and missing keys never touch storage or Umami', async () => {
  for (const [settings, env] of [
    [{ ...config, websiteId: '  ' }, { UMAMI_API_KEY: 'test-only' }],
    [{ ...config, showPostViews: false, showListViews: false, showSiteStats: false }, { UMAMI_API_KEY: 'test-only' }],
    [config, {}],
  ]) {
    const inactive = statsWorker(settings)
    await inactive.scheduled({ scheduledTime: today }, env)
    assert.equal((await inactive.fetch(request, env)).status, 204)
  }
  const env = environment()
  assert.equal((await worker.fetch(request, env)).status, 204)
  assert.equal((await worker.fetch(new Request(request, { method: 'POST' }), env)).status, 405)
  assert.equal(await (await worker.fetch(new Request('https://example.com/other'), env)).text(), 'static')
})

test('only published paths are returned, across formats, encoded slugs and paginated results', async t => {
  const env = environment(['/post/one.html', '/日记/风/', '/custom/link', '/empty'])
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(url)
    assert.equal(url.origin, 'https://api.umami.is')
    assert.equal(options.headers.Authorization, 'Bearer test-only')
    assert.equal(options.redirect, 'manual')
    assert.ok(url.pathname.startsWith('/v1/websites/test-site/'))
    if (url.pathname.endsWith('/daterange')) return Response.json({ startDate: '2019-01-30T00:00:00Z' })
    const params = url.searchParams
    const past = Number(params.get('endAt')) < today - day
    if (url.pathname.endsWith('/stats')) return Response.json({ pageviews: past ? 999 : 35, visitors: 84 })
    assert.equal(params.get('type'), 'path')
    if (!past) return Response.json([{ x: '/post/one/', y: 2 }])
    if (params.get('offset') === '0') {
      return Response.json(Array.from({ length: Number(params.get('limit')) }, (_, i) => ({ x: '/other/' + i, y: 1 })))
    }
    return Response.json([
      { x: '/post/one.html?ref=x#heading', y: 7 }, { x: '/post/one', y: 3 },
      { x: encodeURI('/日记/风/index.html'), y: 11 }, { x: '/custom/link.html', y: 1 },
      { x: '/unpublished', y: 2 }, { x: '/%zz', y: 1 }, { x: null, y: 1 },
    ])
  })
  await worker.scheduled({ scheduledTime: today }, env)
  const initialCalls = calls.length
  const result = await worker.fetch(new Request(request.url + '?path=/unpublished'), env)
  assert.equal(result.headers.get('cache-control'), 'public, max-age=60')
  const posts = { '/post/one.html': 12, '/日记/风/': 11, '/custom/link': 1, '/empty': 0 }
  const totals = { pageviews: 1034, visitors: 84 }
  assert.deepEqual(await result.json(), { ...totals, posts })
  const onlySite = statsWorker({ ...config, showListViews: false, showPostViews: false })
  const onlyPosts = statsWorker({ ...config, showSiteStats: false })
  assert.deepEqual(await (await onlySite.fetch(request, env)).json(), totals)
  assert.deepEqual(await (await onlyPosts.fetch(request, env)).json(), { posts })
  assert.equal(calls.length, initialCalls)
})

test('refreshes replace recent counts and archive complete days exactly once, without adding visitors', async t => {
  const env = environment()
  const events = [today - 2 * day, today - day - 1, today - day, today, today + 1, today + day]
  t.mock.method(globalThis, 'fetch', async url => {
    if (url.pathname.endsWith('/daterange')) return Response.json({ startDate: new Date(events[0]).toISOString() })
    const start = Number(url.searchParams.get('startAt'))
    const end = Number(url.searchParams.get('endAt'))
    const n = events.filter(time => start <= time && time <= end).length
    return Response.json(url.pathname.endsWith('/stats')
      ? { pageviews: n, visitors: 1 } : [{ x: '/post/one', y: n }])
  })
  async function refresh(time, expected) {
    await worker.scheduled({ scheduledTime: time }, env)
    assert.deepEqual(await (await worker.fetch(request, env)).json(), {
      pageviews: expected, visitors: 1, posts: { '/post/one.html': expected },
    })
  }
  await refresh(today, 4)
  await refresh(today + 300_000, 5)
  events.splice(0, 2) // Old events are no longer available upstream.
  await refresh(today + day, 6)
  await refresh(today + day, 6)
  await refresh(today + 4 * day, 6)
  await refresh(today, 6)
})

test('bad responses or redirects leave the last successful snapshot intact and isolated per site', async t => {
  const env = environment()
  env.UMAMI_API_URL = 'https://stats.example.com/api/'
  let metrics = () => Response.json([{ x: '/post/one', y: 5 }])
  t.mock.method(globalThis, 'fetch', async url => {
    assert.ok(url.href.startsWith('https://stats.example.com/api/websites/test-site/'))
    if (url.pathname.endsWith('/daterange')) return Response.json({ startDate: '2026-12-27T00:00:00Z' })
    return url.pathname.endsWith('/stats') ? Response.json({ pageviews: 9, visitors: 6 }) : metrics()
  })
  await worker.scheduled({ scheduledTime: today }, env)
  const original = await (await worker.fetch(request, env)).json()
  for (metrics of [
    () => Response.redirect('https://other.example.com'),
    () => new Response('rate limited', { status: 429 }),
    () => Response.json([{ x: '/post/one', y: -1 }]),
    () => Response.json({}),
  ]) {
    await assert.rejects(worker.scheduled({ scheduledTime: today + day }, env), /Umami/)
    assert.deepEqual(await (await worker.fetch(request, env)).json(), original)
  }
  const other = statsWorker({ ...config, websiteId: 'other' })
  assert.equal((await other.fetch(request, env)).status, 204)
})
