import assert from 'node:assert/strict'
import test from 'node:test'
import { destination, outboundHref } from '../src/utils/external-links.ts'
import { linkValues, routeExternalLinks } from '../src/utils/outbound-html.ts'
import { createUrls } from '../src/utils/urls.ts'
import { issueUrl } from '../src/utils/friend-form.ts'
import { urls } from '../src/config.ts'

const site = 'https://sao.ci/'
const current = 'http://127.0.0.1:4321/post/a.html'
const policy = { site, current, redirect: '../go.html', newTab: true, trustedDomains: [] }
const decode = href => destination(new URL(href, current).hash, site, current)

test('article and card links open the local confirmation page with their full address intact', () => {
  const url = 'https://github.com/withastro/astro?x=1&name=a+b%20c#readme'
  const source = '<a class="github-card" rel="nofollow opener" target="_parent" href="' +
    url.replace('&', '&amp;') + '"><b>Astro</b></a>'
  const html = routeExternalLinks(source, policy)
  const [href] = linkValues(html)
  assert.equal(new URL(href, current).pathname, '/go.html')
  assert.equal(decode(href).href, url)
  assert.match(html, /rel="nofollow noopener noreferrer"/)
  assert.match(html, /target="_blank"/)
  assert.doesNotMatch(html, /_parent/)
  assert.match(html, /<b>Astro<\/b>/)
  assert.equal(routeExternalLinks(html, policy), html)
  assert.equal(decode(outboundHref('//github.com/a', policy)).href, 'https://github.com/a')
})

test('local navigation, contact links, downloads, feeds and code stay untouched', () => {
  const samples = [
    '#mark', '?tag=a', '/', '../notes.html', 'https://sao.ci/a', current, 'mailto:hi@sao.ci', 'tel:123',
  ].map(value => '<a href="' + value + '">link</a>')
  samples.push('<a download href="https://example.org/file">file</a>',
    '<a data-rss href="https://example.org/feed.xml">RSS</a>',
    '<a data-pswp-width="100" href="https://example.org/a.jpg">image</a>',
    '<code>&lt;a href="https://example.org/"&gt;</code>',
    '<script>const sample = \'<a href="https://example.org/">\'</script>')
  assert.equal(routeExternalLinks(samples.join(''), policy), samples.join(''))
})

test('trusted domains are exact and same-tab mode removes preexisting targets', () => {
  const direct = { ...policy, trustedDomains: ['EXAMPLE.org'], newTab: false }
  assert.equal(outboundHref('https://example.org/path', direct), 'https://example.org/path')
  for (const name of ['blog.example.org', 'example.org.other.org', 'sao.ci.example.org']) {
    const html = routeExternalLinks('<a target="_blank" href="https://' + name + '">go</a>', direct)
    assert.doesNotMatch(html, /target=/)
    assert.match(html, /go\.html#url=/)
  }
})

test('rejects missing, duplicate, malformed, local and non-web destinations', () => {
  for (const value of ['', '//example.com', '/go.html', 'https:///example.com', 'https://[bad',
    'https://a:b@example.com', 'https://example.com\n.bad', 'https://a\\b.org',
    'https://sao.ci/go.html#url=x', current, 'javascript:alert(1)', 'data:text/html,hello', 'file:///tmp/a']) {
    assert.equal(destination('#' + new URLSearchParams({ url: value }), site, current), undefined, value)
  }
  assert.equal(destination('#url=https://a.com&url=https://b.com', site, current), undefined)
  assert.equal(destination('#', site, current), undefined)
  assert.equal(outboundHref('javascript:alert(1)', policy), '../go.html')
  assert.equal(outboundHref('https://a:b@example.com/', policy), '../go.html')
})

test('prefilled GitHub Issue details survive a single fragment round trip', () => {
  const issue = issueUrl('example/blog', { name: '夏日 + 花园', description: 'A & B #1', url: 'https://example.org/' })
  assert.equal(decode(outboundHref(issue, policy)).href, issue)
})

test('the confirmation route follows site format, stays outside public pages and reserves its path', () => {
  for (const [format, suffix] of [['html', '.html'], ['directory', '/'], ['clean', '']]) {
    const paths = createUrls({ ...urls, format }, 'links/go')
    assert.equal(paths.redirect.href, 'links/go' + suffix)
    assert.ok(!paths.pages.some(page => page.path === 'links/go'))
    assert.throws(() => paths.checkPaths([{ id: 'x', data: { permalink: 'links/GO' } }]), /网址冲突/)
  }
  assert.equal(createUrls(urls).redirect, undefined)
  assert.throws(() => createUrls(urls, urls.pages.about), /网址冲突/)
  assert.throws(() => createUrls(urls, '../go'), /无效/)
})
