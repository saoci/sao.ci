import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri'
import { markdownExtras, codeOptions } from '../src/plugins/markdown.ts'
import { readingStats, searchText } from '../src/utils/text.ts'

test('article commands create a local draft and never overwrite existing posts', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'saoci-new-post-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const folder = join(cwd, 'src/content/posts')
  mkdirSync(folder, { recursive: true })
  const script = fileURLToPath(new URL('../scripts/new-post.mjs', import.meta.url))
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd })
  assert.equal(run('a-walk', '山坡 #1').status, 0)
  const path = join(folder, 'a-walk/index.md')
  const article = readFileSync(path, 'utf8')
  assert.match(article, /title: "山坡 #1"/)
  assert.match(article, /date: \d{4}-\d{2}-\d{2}/)
  assert.match(article, /draft: true/)
  writeFileSync(join(folder, 'old.md'), 'old')
  for (const slug of ['a-walk', 'old', 'index', 'notes', 'projects', 'friends', '../outside']) assert.notEqual(run(slug).status, 0)
  assert.equal(readFileSync(path, 'utf8'), article)
})

test('render five kinds of alerts, nested markup and MathML while preserving quotes and fenced examples', async () => {
  const md = await createSatteriMarkdownProcessor({ features: { math: true }, syntaxHighlight: false, hastPlugins: [markdownExtras] })
  const markers = ['NOTE', 'WARNING', 'TIP', 'CAUTION', 'IMPORTANT']
  const body = markers.map(kind => '> [!' + kind + ']\n> **正文**').join('\n\n')
  const { code } = await md.render(body + '\n\n> 普通引用\n\n~~~md\n> [!TIP]\n~~~\n\n$x^2$\n\n$$\ny\n$$')
  for (const name of markers) assert.ok(code.includes('callout-' + name.toLowerCase()))
  assert.equal(code.match(/<aside /g)?.length, 5)
  assert.equal(code.match(/<strong>正文/g)?.length, 5)
  assert.match(code, /<blockquote>\s*<p>普通引用/)
  assert.match(code, /<msup>/)
  assert.match(code, /<math [^>]*display="block"/)
})

test('the first real image supplies the homepage preview, ignoring Markdown examples', async () => {
  const md = await createSatteriMarkdownProcessor({ syntaxHighlight: false, hastPlugins: [markdownExtras] })
  const examples = '`![inline](./inline.png)`\n\n~~~md\n![code](./code.png)\n~~~'
  const first = async body => (await md.render(body)).metadata.frontmatter.firstImage
  assert.equal(await first(examples), undefined)
  assert.equal(await first(examples + '\n\n![window](./safari.png)\n\n![second](./next.jpg)'), './safari.png')
  assert.equal(await first('![photo][one]\n\n![second](./next.png)\n\n[one]: /assets/sea.webp'), '/assets/sea.webp')
  assert.equal(await first('![remote](https://example.com/pic.jpg)\n\n![local](./next.jpg)'), 'https://example.com/pic.jpg')
  assert.equal(await first('No image in this article.'), undefined)
})

test('code options highlight individual lines and ranges without touching unrelated lines', () => {
  const options = codeOptions('title="a test.ts" {2,4-5} collapse')
  assert.equal(options.title, 'a test.ts')
  assert.equal(options.collapse, true)
  assert.deepEqual([1,2,3,4,5,6].filter(options.highlight), [2,4,5])
  assert.equal(codeOptions('').collapse, false)
})

test('Chinese text and mixed code remain searchable, script contents do not', () => {
  assert.equal(searchText('<pre>const sky</pre><p>一片<strong>蓝天</strong></p><script>secret</script>'), '一片蓝天 const sky')
  assert.deepEqual(readingStats('<p>阅读 Astro 7</p>'), { count: 4, minutes: 1 })
  assert.equal(readingStats('海'.repeat(351)).minutes, 2)
})
