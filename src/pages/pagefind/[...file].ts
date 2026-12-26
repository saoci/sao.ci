import type { APIRoute } from 'astro'
import { buildPagefind } from '@utils/pagefind'
import { getPosts } from '@utils/posts'
import { searchText } from '@utils/text'
import { paths } from '@utils/urls'
import { urls } from '@/config'

export async function getStaticPaths() {
  const entries = (await getPosts()).map(post => {
    const { data, rendered } = post
    return {
      url: paths.post(post),
      title: (data.draft ? '草稿 · ' : '') + data.title,
      labels: [data.category, ...data.tags, data.description].filter(Boolean).join(' '),
      text: searchText(rendered?.html ?? ''),
    }
  })
  const files = await buildPagefind(entries)
  // A classic script keeps unzipped file:// pages searchable without fetch().
  if (import.meta.env.PROD) {
    const ending = { html: '', directory: 'index.html', clean: '.html' }[urls.format]
    const offline = entries.map(entry => ({ ...entry, url: entry.url + ending }))
    const json = JSON.stringify(offline).replaceAll('<', '\\u003c')
    files.push({ path: 'offline.js', content: new TextEncoder().encode('window.saociPosts=' + json) })
  }
  return files.map(({ path, content }) => ({ params: { file: path }, props: { content } }))
}

export const GET: APIRoute = ({ params, props }) => {
  const path = params.file!
  const type = path.endsWith('.js') ? 'text/javascript' :
    path.endsWith('.json') ? 'application/json' : 'application/octet-stream'
  return new Response(new Uint8Array(props.content), { headers: { 'Content-Type': type } })
}
