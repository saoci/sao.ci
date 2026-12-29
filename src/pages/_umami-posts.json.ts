import type { APIRoute } from 'astro'
import { getPosts } from '@utils/posts'
import { paths } from '@utils/urls'

// Only publish counts for public posts, even if Umami has recorded other URLs.
export const GET: APIRoute = async () => {
  const posts = await getPosts(false)
  return Response.json(posts.map(post => '/' + paths.post(post)))
}
