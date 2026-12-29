import { defineConfig } from 'astro/config'
import { satteri } from '@astrojs/markdown-satteri'
import { githubCards } from './src/plugins/github-card'
import { codeOptions, markdownExtras } from './src/plugins/markdown'
import { footnotes } from './src/i18n/languages/zh_CN'
import { umami, urls } from './src/config'
import { paths } from './src/utils/urls'


export default defineConfig({
  site: urls.site,
  output: 'static',
  build: { format: urls.format === 'directory' ? 'directory' : 'file', inlineStylesheets: 'always' },

  integrations: [{
    name: 'configured-pages',
    hooks: {
      'astro:config:setup'({ injectRoute, addWatchFile }) {
        addWatchFile(new URL('./src/config.ts', import.meta.url))
        addWatchFile(new URL('./src/utils/urls.ts', import.meta.url))
        for (const { key, path } of paths.pages) {
          injectRoute({ pattern: '/' + path, entrypoint: `./src/pages/_${key}.astro` })
        }
        if (paths.redirect) {
          injectRoute({ pattern: '/' + paths.redirect.path, entrypoint: './src/pages/_go.astro' })
        }
        if (umami.websiteId.trim()) {
          injectRoute({ pattern: '/assets/umami-posts.json', entrypoint: './src/pages/_umami-posts.json.ts' })
        }
      },
    },
  }],

  // Keep the site's small JS entry points usable when opening dist via file://.
  vite: { build: { assetsInlineLimit: file => file.endsWith('.js') ? true : undefined } },

  // Pagefind serves extension-bearing files via a catch-all endpoint, even in directory mode.
  trailingSlash: urls.format === 'directory' ? 'ignore' : 'never',

  markdown: {
    processor: satteri({
      hastPlugins: [githubCards(), markdownExtras],
      features: {
        math: true,
        gfm: { footnotes },
      },
    }),
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark' },
      transformers: [{
        pre(node) {
          const { title, collapse } = codeOptions(this.options.meta?.__raw ?? '')
          if (title) node.properties['data-title'] = title
          if (collapse) node.properties['data-collapse'] = 'true'
        },
        line(node, line) {
          if (codeOptions(this.options.meta?.__raw ?? '').highlight(line)) this.addClassToHast(node, 'highlight')
        },
      }],
    },
  },

  server: { host: '127.0.0.1', port: 4321 },
  devToolbar: { enabled: false },
})
