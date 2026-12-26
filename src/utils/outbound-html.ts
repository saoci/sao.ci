import { parseFragment, serializeOuter, type DefaultTreeAdapterTypes } from 'parse5'
import { outboundHref, type LinkPolicy } from './external-links.ts'

function* anchors(parent: DefaultTreeAdapterTypes.ParentNode): Generator<DefaultTreeAdapterTypes.Element> {
  for (const node of parent.childNodes) {
    if (!('tagName' in node)) continue
    if (node.tagName === 'a') {
      if (!node.attrs.some(a => ['download', 'data-rss', 'data-pswp-width'].includes(a.name))) yield node
    } else yield* anchors(node)
  }
}

export function* linkValues(html: string) {
  for (const node of anchors(parseFragment(html))) {
    const href = node.attrs.find(a => a.name === 'href')
    if (href) yield href.value
  }
}

// Change only opening tags. Leave scripts, code samples and Astro's own markup byte-for-byte intact.
export function routeExternalLinks(html: string, policy: LinkPolicy) {
  if (!/href/i.test(html)) return html
  let result = ''
  let end = 0
  for (const node of anchors(parseFragment(html, { sourceCodeLocationInfo: true }))) {
    const tag = node.sourceCodeLocation?.startTag
    const href = node.attrs.find(a => a.name === 'href')
    if (!tag || !href || tag.startOffset < end) continue
    const next = outboundHref(href.value, policy)
    if (!next) continue
    href.value = next
    const rel = node.attrs.find(a => a.name === 'rel')?.value ?? ''
    const tokens = new Set(rel.split(/\s+/).filter(t => t && t.toLowerCase() !== 'opener'))
    tokens.add('noopener')
    tokens.add('noreferrer')
    node.attrs = node.attrs.filter(a => !['target', 'rel', 'ping'].includes(a.name))
    node.attrs.push({ name: 'rel', value: [...tokens].join(' ') })
    if (policy.newTab) node.attrs.push({ name: 'target', value: '_blank' })
    result += html.slice(end, tag.startOffset) + serializeOuter({ ...node, childNodes: [] }).replace(/<\/a>$/, '')
    end = tag.endOffset
  }
  return result + html.slice(end)
}
