import type { APIRoute } from 'astro'
import rss from '@astrojs/rss'
import { profile, urls } from '@/config'
import { paths } from '@utils/urls'
import { getPosts, description, articleContent } from '@utils/posts'

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPosts(false)
  return rss({
    site: site!,
    title: `${profile.name} 的随笔`,
    description: profile.bio.join(''),
    trailingSlash: urls.format === 'directory',
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData: `<language>zh-CN</language><atom:link href="${new URL('feed.xml', site)}" rel="self" type="application/rss+xml"/>`,
    items: await Promise.all(posts.map(async post => ({
      title: post.data.title,
      link: new URL(paths.post(post), site).href,
      pubDate: post.data.date,
      description: description(post),
      categories: post.data.tags,
      content: (await articleContent(post, site!.href, posts)).html,
    }))),
  })
}
