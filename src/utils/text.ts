// Turn rendered post content into searchable text without indexing embedded markup.
export function plainText(html: string) {
  return html.replace(/<(script|style|svg|annotation)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:span|a|em|strong|del|mark|code|kbd|b|i)\b[^>]*>/gi, '')
    .replace(/<[^>]*>/g, ' ')
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'").replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim()
}

export function searchText(html: string) {
  // Prefer article prose for the excerpt, but still match identifiers in code samples.
  const code: string[] = []
  const body = html.replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, block => {
    code.push(block)
    return ' '
  })
  return plainText([body, ...code].join(' '))
}

export function readingStats(html: string) {
  const text = plainText(html)
  const words = text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{Script=Latin}\p{N}_]+/gu)
  const count = words?.length ?? 0
  return { count, minutes: Math.max(1, Math.ceil(count / 350)) }
}
