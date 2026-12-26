import { home, projects, urls } from '@/config'
import { friendList } from './friend-list'
import { linkValues } from './outbound-html'
import { getPosts } from './posts'
import { renderProjectCard } from './project-cards'

// Compiled only for automatic mode. A domain alone cannot authorize a different path or query.
export async function knownLinks() {
  const links = new Set<string>()
  const site = new URL(urls.site)
  function add(value: string) {
    const url = URL.parse(value, site)
    if (url && /^https?:$/.test(url.protocol) && !url.username && !url.password && url.host !== site.host) {
      links.add(url.href)
    }
  }
  const { items, posts } = friendList('')
  for (const item of [...items, ...posts]) add(item.url)
  for (const shortcut of home.shortcuts) {
    if ('url' in shortcut) add(shortcut.url)
  }
  for (const entry of await getPosts()) {
    for (const href of linkValues(entry.rendered?.html ?? '')) add(href)
  }
  for (const project of projects) {
    if (typeof project !== 'string') add(project.url)
    else for (const href of linkValues(await renderProjectCard(project))) add(href)
  }
  return [...links]
}
