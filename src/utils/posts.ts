import { getCollection, render, type CollectionEntry } from 'astro:content'
import { experimental_AstroContainer as AstroContainer } from 'astro/container'
import { existsSync } from 'node:fs'
import { posix } from 'node:path'
import type { ImageMetadata } from 'astro'
import { getImage } from 'astro:assets'
import { plainText } from './text'
import { fromRoot, paths } from './urls'

export type Post = CollectionEntry<'posts'>

export async function getPosts(includeDrafts = import.meta.env.DEV) {
  const posts = await getCollection('posts', ({ data }) => includeDrafts || !data.draft)
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id))
}

export function pinnedFirst(posts: Post[]) {
  return [...posts].sort((a, b) => Number(b.data.pinned) - Number(a.data.pinned))
}

export async function coverUrl(cover: Post['data']['cover'], small = false) {
  if (!cover) return
  if (typeof cover === 'string') {
    const thumb = `assets/${cover}-small.webp`
    return small && existsSync(`public/${thumb}`) ? thumb : `assets/${cover}.webp`
  }
  const { src } = await getImage({ src: cover, width: Math.min(cover.width, small ? 320 : 1400) })
  return src.replace(/^\//, '')
}

const postImages = import.meta.glob<ImageMetadata>(
  '/src/{content/posts,assets}/**/*.{avif,gif,jpeg,jpg,png,svg,webp}', { import: 'default' },
)

async function firstImageUrl(post: Post) {
  const metadata = post.rendered?.metadata
  const meta = metadata?.frontmatter as { firstImage?: string } | undefined
  // Entries cached before the Markdown plugin ran still have Astro's image list.
  const src = meta?.firstImage ?? metadata?.imagePaths?.[0]
  if (!src || typeof src !== 'string') return
  if (/^(?:https?:)?\//i.test(src)) return src
  if (!post.filePath) return
  const file = posix.join('/', posix.dirname(post.filePath), decodeURI(src.split(/[?#]/)[0]))
  const load = postImages[file]
  if (load) return coverUrl(await load(), true)
}

export async function postThumbnail(post: Post) {
  const { thumbnail, cover } = post.data
  const image = !thumbnail && await firstImageUrl(post)
  if (image) return { src: image, fromBody: true }
  const src = await coverUrl(thumbnail ?? cover, true)
  if (src) return { src, fromBody: false }
}

export function description(post: Post) {
  return post.data.description || plainText(post.rendered?.html ?? post.body ?? '').slice(0, 120)
}

// Use Astro's resolved image URLs for both the article and the RSS entry.
export async function articleContent(post: Post, root: string, posts?: Post[]) {
  const entries = posts ?? await getPosts()
  const { Content, headings } = await render(post)
  const container = await AstroContainer.create()
  const html = await container.renderToString(Content)
  const linked = html.replace(/(<(?:a|img)\b[^>]*?\s(href|src)=)(["'])(.*?)\3/gi,
    (_, prefix, attr, quote, value) => {
      const path = attr === 'href' ? paths.resolveLink(value, entries) : value
      return prefix + quote + fromRoot(root, path) + quote
    })
  return { headings, html: linked }
}
