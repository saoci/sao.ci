import { XMLParser } from 'fast-xml-parser'
import { publicUrl } from '../src/utils/friend-form.ts'

const parser = new XMLParser({
  ignoreAttributes: false, removeNSPrefix: true, parseTagValue: false, trimValues: true,
  maxNestedTags: 64, processEntities: { enabled: true, maxTotalExpansions: 10000 },
})
const list = value => value == null ? [] : Array.isArray(value) ? value : [value]
const text = value => typeof value === 'string' ? value : typeof value?.['#text'] === 'string' ? value['#text'] : ''

export function parseFeed(xml, url, now = Date.now()) {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('不支持 DTD 或自定义实体')
  const doc = parser.parse(xml, true)
  const feed = doc.rss?.channel ?? doc.feed ?? doc.RDF
  if (!feed) throw new Error('无法识别 RSS 或 Atom')
  const base = new URL(feed['@_base'] || url, url)
  const items = new Map()
  for (const entry of list(feed.item ?? feed.entry)) {
    if (!entry) continue
    const link = list(entry.link).find(link => !link?.['@_rel'] || link['@_rel'] === 'alternate')
    const href = link?.['@_href'] || text(link) || text(entry.guid)
    const title = text(entry.title).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 180)
    const date = Date.parse(text(entry.pubDate ?? entry.published ?? entry.updated ?? entry.date))
    if (!href || !title || !Number.isFinite(date) || date > now) continue
    const article = URL.parse(href, URL.parse(entry['@_base'] || base, base) ?? base)
    if (!article || !publicUrl(article.href) || article.href.length > 2048) continue
    const previous = items.get(article.href)
    if (!previous || Date.parse(previous.date) < date) {
      items.set(article.href, { title, url: article.href, date: new Date(date).toISOString() })
    }
  }
  return [...items.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12)
}
