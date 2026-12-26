import assert from 'node:assert/strict'
import test from 'node:test'
import { createUrls, fromRoot, rootFrom } from '../src/utils/urls.ts'

const config = {
  site: 'https://sao.ci/',
  pages: { about: 'me', projects: 'lab/showcase', notes: 'blog/archive', friends: 'links/friends' },
  format: 'html',
  post: 'blog/:year/:month/:day/:slug',
}
const article = { id: 'a-walk', data: { date: new Date('2026-04-03') } }

test('home links resolve to the site root in every format, including from nested posts', () => {
  for (const format of ['html', 'directory', 'clean']) {
    const paths = createUrls({ ...config, format })
    const current = new URL(paths.post(article), config.site)
    const root = rootFrom(current)
    for (const href of [paths.page('index'), paths.resolveLink('/', []), paths.resolveLink('index.html', [])]) {
      assert.equal(new URL(root + href, current).href, config.site)
    }
    const legacy = paths.resolveLink('/index.html?ref=blog#intro', [])
    assert.equal(new URL(root + legacy, current).href, config.site + '?ref=blog#intro')
  }
})

test('page and post paths share the selected suffix and date segments', () => {
  for (const [format, suffix] of [['html', '.html'], ['directory', '/'], ['clean', '']]) {
    const paths = createUrls({ ...config, format })
    assert.equal(paths.page('notes'), 'blog/archive' + suffix)
    assert.equal(paths.page('friends'), 'links/friends' + suffix)
    assert.equal(paths.resolveLink('/friends.html#comments', []), 'links/friends' + suffix + '#comments')
    assert.equal(paths.postRoute(article), 'blog/2026/04/03/a-walk')
    assert.equal(paths.post(article), 'blog/2026/04/03/a-walk' + suffix)
    const override = { ...article, data: { ...article.data, permalink: '/journal/walk/' } }
    assert.equal(paths.post(override), 'journal/walk' + suffix)
    assert.equal(paths.resolveLink('a-walk.html#top', [override]), 'journal/walk' + suffix + '#top')
    assert.equal(paths.resolveLink('/notes.html?tag=astro#all', []), 'blog/archive' + suffix + '?tag=astro#all')
  }
})

test('nested pages keep their assets, fragment links and external destinations', () => {
  for (const file of ['blog/2026/04/03/a-walk.html', 'blog/2026/04/03/a-walk/', 'blog/2026/04/03/a-walk']) {
    const url = new URL(file, config.site)
    const root = rootFrom(url)
    for (const ref of ['assets/desk.webp', '/assets/desk.webp']) {
      assert.equal(new URL(fromRoot(root, ref), url).href, config.site + 'assets/desk.webp')
    }
    for (const ref of ['https://example.com/notes.html', '//cdn.example.com/post.png', '#part', '?tag=x', 'mailto:hi@example.com']) {
      assert.equal(fromRoot(root, createUrls(config).resolveLink(ref, [article])), ref)
    }
  }
})

test('conflicting and invalid addresses are rejected before pages can overwrite each other', () => {
  const paths = createUrls(config)
  const custom = permalink => ({ id: 'second', data: { ...article.data, permalink } })
  assert.throws(() => paths.checkPaths([article, custom(paths.postRoute(article))]), /网址冲突/)
  assert.throws(() => paths.checkPaths([custom('blog/archive')]), /网址冲突/)
  assert.throws(() => paths.checkPaths([custom('links/friends')]), /网址冲突/)
  assert.throws(() => createUrls({ ...config, pages: { ...config.pages, about: 'blog/archive' } }), /网址冲突/)
  for (const post of ['../:slug', 'blog/:unknown', 'blog//:slug', 'pagefind/:slug', ':slug.html', '/index', 'https://a.com/path']) {
    assert.throws(() => createUrls({ ...config, post }).postRoute(article), /无效/)
  }
})
