import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri'
import { githubCards } from '../plugins/github-card'

// The home preview and full project list share a renderer and repository requests.
let renderer: ReturnType<typeof createSatteriMarkdownProcessor> | undefined

export async function renderProjectCard(source: string) {
  renderer ??= createSatteriMarkdownProcessor({
    syntaxHighlight: false,
    hastPlugins: [githubCards(fetch, '.astro/project-cards')],
  })
  const { code } = await (await renderer).render(source)
  return code
}
