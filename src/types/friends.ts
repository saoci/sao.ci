export interface Friend {
  name: string
  url: string
  avatar?: string
  description: string
  category?: string
  rss?: string
  pinned?: boolean
  enabled?: boolean
}

export type FeedItem = { title: string; url: string; date: string }
export type FriendCache = Record<string, {
  health?: { ok: boolean; checked: string }
  avatar?: { source: string; file: string; updated: string }
  feed?: { source: string; items: FeedItem[]; updated: string }
}>
