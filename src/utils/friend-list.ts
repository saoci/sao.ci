import { friendLinks } from '@/config'
import { friends, siteTools } from '@/content/friends'
import cache from '@/content/friends/cache.json'
import { latestPosts, visibleFriends } from './friends'

export function friendList(root: string) {
  const entries = visibleFriends(friends, root, cache, friendLinks.cacheAvatars)
  const showTools = !entries.length && friendLinks.showToolsWhenEmpty
  const items = showTools ? visibleFriends(siteTools, root, cache) : entries
  const posts = friendLinks.moments.enabled ? latestPosts(items) : []
  return { items, posts, showTools }
}
