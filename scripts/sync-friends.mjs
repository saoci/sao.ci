import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { friendLinks } from '../src/config.ts'
import { friends, siteTools } from '../src/content/friends/index.ts'
import { visibleFriends } from '../src/utils/friends.ts'
import { download } from './friend-fetch.mjs'
import { parseFeed } from './friend-feed.mjs'

const cacheFile = 'src/content/friends/cache.json'
const avatarDir = 'assets/friends/cache'
const today = new Date().toISOString().slice(0, 10)

export async function avatarBytes(input) {
  // Decode bounded raster images only. Never publish downloaded files directly.
  if (!/^(89504e470d0a1a0a|ffd8ff|47494638|52494646........57454250)/.test(input.subarray(0, 12).toString('hex'))) {
    throw new Error('只支持 PNG、JPEG、GIF 和 WebP 图片')
  }
  return sharp(input, { limitInputPixels: 16000000 }).rotate().resize(144, 144).webp({ quality: 85 }).toBuffer()
}

async function cacheAvatar(source) {
  const { data } = await download(source, 'avatar')
  const image = await avatarBytes(data)
  const name = createHash('sha256').update(image).digest('hex').slice(0, 24)
  const file = `${avatarDir}/${name}.webp`
  await mkdir('public/' + avatarDir, { recursive: true })
  if (!existsSync('public/' + file)) await writeFile('public/' + file, image)
  return file
}

async function refresh(site, previous, force) {
  const next = {}
  const tasks = []
  function update(field, source, action) {
    const old = previous?.[field]
    if (old && old.source === source && (field !== 'avatar' || existsSync('public/' + old.file))) {
      next[field] = old
      if (!force && (old.checked ?? old.updated) === today) return
    }
    tasks.push(action().then(data => { next[field] = data }).catch(error => {
      if (field === 'health' && !['NON_PUBLIC_DNS', 'EAI_AGAIN', 'ENETUNREACH'].includes(error.code)) {
        next.health = { checked: today, ok: false }
      }
      const reason = String(error.message).replace(/[\r\n]+/g, ' ').slice(0, 100)
      console.warn(`[友链] ${site.domain} ${field} 更新失败，${reason}`)
    }))
  }
  if (friendLinks.healthCheck.enabled) update('health', undefined, async () => {
    await download(site.url, 'health')
    return { checked: today, ok: true }
  })
  if (friendLinks.showAvatar && friendLinks.cacheAvatars && /^https?:/i.test(site.avatar ?? '')) {
    update('avatar', site.avatar, async () => ({
      source: site.avatar, updated: today, file: await cacheAvatar(site.avatar),
    }))
  }
  if (friendLinks.moments.enabled && site.rss) update('feed', site.rss, async () => {
    const { data, url } = await download(site.rss, 'feed')
    const items = parseFeed(data.toString('utf8'), url)
    if (!items.length) throw new Error('没有有效文章')
    return { source: site.rss, updated: today, items }
  })
  await Promise.all(tasks)
  return { health: next.health, avatar: next.avatar, feed: next.feed }
}

export async function syncFriends(force) {
  const before = await readFile(cacheFile, 'utf8')
  const previous = JSON.parse(before)
  const active = visibleFriends(friends, '')
  const sites = !active.length && friendLinks.showToolsWhenEmpty ? visibleFriends(siteTools, '') : active
  const entries = []
  for (let i = 0; i < sites.length; i += 4) {
    entries.push(...await Promise.all(sites.slice(i, i + 4).map(async site => [
      site.url, await refresh(site, previous[site.url], force),
    ])))
  }
  const cache = Object.fromEntries(entries)
  const after = JSON.stringify(cache, null, 2) + '\n'
  if (before !== after) await writeFile(cacheFile, after)
  console.log(`[友链] ${sites.length} 个站点，${entries.reduce((n, [, s]) => n + (s.feed?.items.length || 0), 0)} 篇动态`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await syncFriends(!process.argv.includes('--build'))
}
