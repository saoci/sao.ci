import type { SatteriProcessorOptions } from '@astrojs/markdown-satteri'
import type { Element } from 'hast'
import katex from 'katex'
import { alertLabels as labels } from '../i18n/languages/zh_CN.ts'

type Plugin = NonNullable<SatteriProcessorOptions['hastPlugins']>[number]

function alertBox(node: Element): Element | undefined {
  const first = node.children.find(c => c.type === 'element')
  if (first?.tagName !== 'p') return
  const marker = first.children[0]
  if (marker?.type !== 'text') return
  const match = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*(?:\n|$)/i.exec(marker.value)
  if (!match) return
  const kind = match[1].toLowerCase() as keyof typeof labels
  const heading: Element = {
    type: 'element', tagName: 'strong', properties: { className: ['callout-title'] },
    children: [{ type: 'text', value: labels[kind] }],
  }
  const rest = marker.value.slice(match[0].length)
  const children = first.children.slice(1)
  if (rest) children.unshift({ type: 'text', value: rest })
  const content = node.children.slice(node.children.indexOf(first) + 1)
  if (children.length) content.unshift({ ...first, children })
  return {
    type: 'element', tagName: 'aside', properties: { className: ['callout', 'callout-' + kind] },
    children: [heading, ...content],
  }
}

export const markdownExtras: Plugin = {
  name: 'saoci-markdown',
  element: {
    filter: ['blockquote', 'code', 'pre', 'img'],
    visit(node, ctx) {
      // Capture the first rendered image before Astro rewrites local asset URLs.
      if (node.tagName === 'img') {
        const meta = ctx.data.astro?.frontmatter
        const src = node.properties.src
        if (meta && typeof src === 'string' && src) meta.firstImage ??= src
        return
      }
      if (node.tagName === 'blockquote') return alertBox(node)
      const display = node.tagName === 'pre'
      const code = display ? node.children[0] : node
      if (code?.type !== 'element' || !code.properties.className?.includes(display ? 'math-display' : 'math-inline')) return
      const formula = katex.renderToString(ctx.textContent(code), {
        output: 'mathml', displayMode: display, throwOnError: false, trust: false,
      })
      return { type: 'raw', value: formula }
    },
  },
}

export function codeOptions(meta: string) {
  const title = /\btitle=(?:"([^"]+)"|'([^']+)')/.exec(meta)
  const ranges = /\{([\d,\s-]+)\}/.exec(meta)?.[1]?.split(',').map(part => {
    const [from, to = from] = part.trim().split('-').map(Number)
    return [from, to]
  }) ?? []
  return {
    title: title?.[1] ?? title?.[2],
    collapse: /(?:^|\s)collapse(?:\s|$)/.test(meta),
    highlight: (line: number) => ranges.some(([from, to]) => line >= from && line <= to),
  }
}
