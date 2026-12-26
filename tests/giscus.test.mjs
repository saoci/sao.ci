import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { comments } from '../src/config.ts'
import { giscusAttributes } from '../src/utils/giscus.ts'
import { blogThemeUrl } from '../src/utils/giscus-theme.ts'

const post = { id: 'custom-url', data: { draft: false, comments: true } }
const config = {
  ...comments, enabled: true, repo: 'example/blog', repoId: 'repo-id',
  category: 'Announcements', categoryId: 'category-id', mapping: 'pathname',
  strict: true, reactionsEnabled: false, emitMetadata: true, lang: 'zh-CN', loading: 'lazy', inputPosition: 'top',
}

test('disabled comments, drafts and per-post opt-outs do not render Giscus', () => {
  const missing = { ...config, repoId: '' }
  assert.equal(giscusAttributes({ ...missing, enabled: false }, post), undefined)
  assert.equal(giscusAttributes(missing, { ...post, data: { ...post.data, comments: false } }), undefined)
  assert.equal(giscusAttributes(missing, { ...post, data: { ...post.data, draft: true } }), undefined)
  assert.throws(() => giscusAttributes(missing, post), /repoId/)
  assert.throws(() => giscusAttributes({ ...config, repo: 'https:\/\/github.com/example/blog' }, post), /comments.repo/)
})

test('Giscus settings become official client data attributes', () => {
  assert.deepEqual(giscusAttributes(config, post), {
    'data-repo': 'example/blog', 'data-repo-id': 'repo-id',
    'data-category': 'Announcements', 'data-category-id': 'category-id',
    'data-mapping': 'pathname', 'data-term': undefined, 'data-strict': '1',
    'data-reactions-enabled': '0', 'data-emit-metadata': '1',
    'data-input-position': 'top', 'data-lang': 'zh-CN', 'data-loading': 'lazy',
  })
})

test('a stable discussion key survives permalink changes and allows explicit overrides', () => {
  const specific = { ...config, mapping: 'specific' }
  const changed = { ...post, data: { ...post.data, permalink: 'guide/url' } }
  assert.equal(giscusAttributes(specific, changed)['data-term'], post.id)
  const explicit = { ...post, data: { ...post.data, commentTerm: 'original' } }
  assert.equal(giscusAttributes(specific, explicit)['data-term'], 'original')
  const number = { ...config, mapping: 'number' }
  assert.throws(() => giscusAttributes(number, explicit), /commentTerm/)
  assert.equal(giscusAttributes(number, { ...post, data: { ...post.data, commentTerm: '42' } })['data-term'], '42')
})

test('blog colors are transferred to the Giscus stylesheet without exposing unrelated properties', () => {
  const rules = readFileSync(new URL('../src/styles/giscus.css', import.meta.url), 'utf8')
  const palette = {
    '--paper': '#fdfbf8', '--ink': '#161513', '--secondary': '#655f5a', '--line': '#e3ded8',
    '--accent': '#1ab29d', '--active': 'oklch(from #1ab29d min(l, .5) c h)',
    '--han': '"苹方", sans-serif', '--other': 'unrelated',
  }
  const style = { getPropertyValue: name => palette[name] }
  function stylesheet(mode) {
    const url = new URL(blogThemeUrl(mode, style, rules))
    assert.equal(url.protocol, 'data:')
    assert.equal(url.hash, '')
    const css = decodeURIComponent(url.href.split(',')[1])
    assert.ok(css.startsWith(`@import "https://giscus.app/themes/${mode}.css";`))
    assert.ok(css.includes(`color-scheme:${mode}`))
    assert.ok(!css.includes('unrelated'))
    return css
  }
  const light = stylesheet('light')
  assert.ok(light.includes('--accent:#1ab29d'))
  assert.ok(light.includes('--active:oklch(from #1ab29d min(l, .5) c h)'))
  assert.ok(light.includes('--han:"苹方", sans-serif'))
  palette['--accent'] = '#f6a924'
  palette['--active'] = '#ffce77'
  palette['--paper'] = '#1e1d1b'
  const dark = stylesheet('dark')
  assert.ok(dark.includes('--paper:#1e1d1b'))
  assert.ok(dark.includes('--accent:#f6a924'))
  assert.ok(!dark.includes('#1ab29d'))
})
