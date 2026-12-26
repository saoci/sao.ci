import type { APIRoute } from 'astro'
import { getPosts } from '@utils/posts'
import { paths } from '@utils/urls'

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts(false)
  const urls = [
    { path: '', date: '' },
    ...paths.pages.map(({ key }) => ({ path: paths.page(key), date: '' })),
    ...posts.map(post => ({
      path: paths.post(post),
      date: (post.data.updated ?? post.data.date).toISOString().slice(0, 10),
    })),
  ]
  const body = urls.map(({ path, date }) => {
    const loc = new URL(path, site).href.replaceAll('&', '&amp;')
    return `<url><loc>${loc}</loc>${date ? '<lastmod>' + date + '</lastmod>' : ''}</url>`
  }).join('\n')
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } })
}
