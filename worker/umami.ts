type Views = { pageviews: number; posts: Record<string, number> }
type Archive = Views & { start: number; before: number }
export type Snapshot = { updatedAt: number; archive: Archive; stats: Views & { visitors: number } }

const day = 86_400_000
const limit = 500

// Coalesce Cloudflare's clean URLs and the blog's three permalink formats.
function pathKey(path: string) {
  const clean = path.split(/[?#]/, 1)[0].replace(/(?:\/index\.html|\.html|\/)$/, '')
  try { return decodeURI(clean) } catch { return clean }
}

function count(value: unknown) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error('Umami 返回的访问量无效')
  }
  return value
}

export async function collectStats(
  endpoint: string, key: string, paths: string[], now: number, previous?: Archive,
): Promise<Snapshot> {
  const allowed = new Set(paths.map(pathKey))
  async function query(resource: string, params: Record<string, string> = {}) {
    const url = new URL(endpoint + '/' + resource)
    url.search = new URLSearchParams(params).toString()
    const response = await fetch(url, {
      headers: { Authorization: 'Bearer ' + key },
      redirect: 'manual', signal: AbortSignal.timeout(10_000),
    })
    if (!response.ok) throw new Error(`Umami ${resource} 请求失败 (${response.status})`)
    return response.json()
  }

  async function views(from: number, to: number, base?: Views): Promise<Views> {
    const range = { startAt: String(from), endAt: String(to) }
    const stats = await query('stats', range)
    const pageviews = (base?.pageviews ?? 0) + count(stats.pageviews)
    const posts = { ...base?.posts }
    if (allowed.size) {
      for (let offset = 0; ; offset += limit) {
        const rows = await query('metrics', { ...range, type: 'path', limit: String(limit), offset: String(offset) })
        if (!Array.isArray(rows)) throw new Error('Umami 返回的路径统计无效')
        for (const row of rows) {
          if (row.x === null) continue
          const path = pathKey(row.x)
          if (allowed.has(path)) posts[path] = (posts[path] ?? 0) + count(row.y)
        }
        if (rows.length < limit) break
      }
    }
    return { pageviews, posts }
  }

  // Archive complete UTC days once. Re-read yesterday and today to allow for delayed events.
  const before = Math.floor(now / day) * day - day
  let archive = previous
  if (!archive || archive.before !== before) {
    const { startDate } = await query('daterange')
    const start = startDate === null ? before : Math.min(before, Date.parse(startDate))
    if (!Number.isFinite(start)) throw new Error('Umami 返回的统计起始日期无效')
    const from = archive?.before ?? start
    const older = from < before ? await views(from, before - 1, archive) : { pageviews: 0, posts: {} }
    archive = { start, before, ...older }
  }
  // Unique visitors use the full available window and must never be added across days.
  const [total, summary] = await Promise.all([
    views(before, now, archive),
    query('stats', { startAt: String(archive.start), endAt: String(now) }),
  ])
  const posts = Object.fromEntries(paths.map(path => [path, total.posts[pathKey(path)] ?? 0]))
  return { updatedAt: now, archive, stats: { pageviews: total.pageviews, visitors: count(summary.visitors), posts } }
}
