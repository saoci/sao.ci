import test from 'node:test'
import assert from 'node:assert/strict'
import { friendText, visibleFriends } from '../src/utils/friends.ts'
import { guestbookProps, giscusAttributes } from '../src/utils/giscus.ts'
import { comments } from '../src/config.ts'

const example = { name: '小屋', url: 'https://example.com', avatar: 'assets/home.webp', description: '我的小屋' }

test('friend links preserve order, filter hidden entries and resolve local avatars from nested paths', () => {
  const remote = { ...example, name: 'alpha', avatar: 'https://example.com/icon.png' }
  const items = visibleFriends([example, { ...example, enabled: false }, remote], '../../')
  assert.deepEqual(items.map(item => item.name), ['小屋', 'alpha'])
  assert.deepEqual(items.map(item => item.initial), ['小', 'A'])
  assert.deepEqual(items.map(item => item.avatar), ['../../assets/home.webp', remote.avatar])
  assert.equal(visibleFriends([{ ...example, avatar: '' }], '')[0].avatar, undefined)
  assert.equal(visibleFriends([{ ...example, name: '🌻' }], '')[0].initial, '🌻')
})

test('friend links only use HTTP(S) and invalid external addresses are rejected before rendering', () => {
  for (const url of ['javascript:alert(1)', 'mailto:info@example.com', 'invalid', 'https://user:pw@example.com']) {
    assert.throws(() => visibleFriends([{ ...example, url }], ''), /友链/)
  }
  assert.throws(() => visibleFriends([{ ...example, avatar: 'javascript:alert(1)' }], ''), /头像/)
})

test('the copy format has four readable YAML fields and keeps special characters quoted', () => {
  const site = { ...example, description: '带 "引号" # 标签\n下一行' }
  const fields = friendText(site).split('\n')
  assert.equal(fields.length, 4)
  assert.deepEqual(fields.map(line => line.split(': ')[0]), ['name', 'url', 'avatar', 'description'])
  assert.equal(JSON.parse(fields[3].slice('description: '.length)), site.description)
})

test('guestbook has an independent fixed term, lazy loading and both comment switches', () => {
  const config = {
    ...comments, enabled: true, loading: 'click', mapping: 'pathname', inputPosition: 'bottom',
    repo: 'example/blog', repoId: 'repo-id', category: 'Announcements', categoryId: 'category-id',
  }
  const page = { comments: true, commentTerm: 'sao.ci/friends' }
  const book = guestbookProps(config, page)
  assert.equal(book.loading, 'lazy')
  assert.equal(book.attributes['data-loading'], 'lazy')
  assert.equal(book.attributes['data-term'], page.commentTerm)
  assert.equal(book.attributes['data-input-position'], 'top')
  assert.equal(book.attributes['data-mapping'], 'specific')
  assert.equal(book.attributes['data-strict'], '1')
  assert.equal(guestbookProps({ ...config, mapping: 'number' }, page).attributes['data-term'], page.commentTerm)
  assert.equal(guestbookProps(config, { ...page, comments: false }), undefined)
  assert.equal(guestbookProps({ ...config, enabled: false, repoId: '' }, page), undefined)
  assert.throws(() => guestbookProps(config, { ...page, commentTerm: ' ' }), /commentTerm/)
  const article = giscusAttributes(config, { id: 'post', data: { draft: false, comments: true } })
  assert.equal(article['data-mapping'], 'pathname')
  assert.equal(article['data-input-position'], 'bottom')
  assert.equal(config.loading, 'click')
})
