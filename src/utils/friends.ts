import type { Friend, FriendCache } from '../types/friends'
import { fromRoot } from './urls.ts'
import { publicUrl } from './friend-form.ts'
export { friendText } from './friend-form.ts'

export function visibleFriends(entries: Friend[], root: string, cache: FriendCache = {}, localAvatars = false) {
  return entries.filter(item => item.enabled !== false).map(item => {
    const name = item.name.trim()
    const url = publicUrl(item.url.trim())
    if (!name || !url) throw new Error(`请检查友链的名称和网址「${item.name}」`)
    const avatar = item.avatar?.trim()
    const remote = avatar && /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(avatar)
    if (remote && !publicUrl(avatar)) throw new Error(`请检查友链「${name}」的头像地址`)
    const rss = item.rss?.trim()
    if (rss && !publicUrl(rss)) throw new Error(`请检查友链「${name}」的 RSS 地址`)
    const saved = cache[url.href]
    const image = localAvatars && remote
      ? (saved?.avatar?.source === avatar ? saved.avatar.file : undefined)
      : avatar
    return {
      name, url: url.href, description: item.description.trim(),
      domain: url.hostname, pinned: !!item.pinned, category: item.category?.trim() || '朋友',
      initial: Array.from(name)[0].toUpperCase(),
      avatar: image ? fromRoot(root, image) : undefined,
      rss, health: saved?.health,
      posts: rss && saved?.feed?.source === rss ? saved.feed.items : [],
    }
  }).sort((a, b) => Number(b.pinned) - Number(a.pinned))
}

export function latestPosts(sites: ReturnType<typeof visibleFriends>) {
  const seen = new Set<string>()
  return sites.flatMap(site => site.posts.map(post => ({ ...post, site })))
    .filter(post => publicUrl(post.url) && Number.isFinite(Date.parse(post.date)))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
    .filter(post => {
      if (seen.has(post.url)) return false
      seen.add(post.url)
      return true
    })
}
