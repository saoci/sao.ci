import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parse } from 'yaml'
import sharp from 'sharp'
import { isPublicAddress, publicUrl, issueRepo, issueUrl, validateApplication } from '../src/utils/friend-form.ts'
import { latestPosts, visibleFriends } from '../src/utils/friends.ts'
import { parseFeed } from '../scripts/friend-feed.mjs'
import { avatarBytes } from '../scripts/sync-friends.mjs'
import { parseApplication, verifyApproval } from '../scripts/friend-issue.mjs'

const entry = {
  name: '小站', url: 'https://example.com/', avatar: 'https://example.com/image.png',
  description: '诗与 "远方" # 生活', category: '朋友', rss: 'https://example.com/rss.xml',
}
const issue = new URL(issueUrl('owner/blog', entry))
const body = issue.searchParams.get('body')
const categories = ['朋友', '技术']

test('directory pins, hides and uses only a matching avatar and feed snapshot', () => {
  const second = { ...entry, name: '另一个', url: 'https://example.org/', pinned: true }
  const cache = { [entry.url]: {
    avatar: { source: entry.avatar, file: 'assets/friends/cache/a.webp' },
    feed: { source: entry.rss, items: [{ title: '动态', date: '2026-01-02', url: entry.url }] },
  } }
  const items = visibleFriends([entry, second, { ...entry, enabled: false }], '../../', cache, true)
  assert.deepEqual(items.map(i => i.name), [second.name, entry.name])
  assert.equal(items[0].avatar, undefined)
  assert.equal(items[1].avatar, '../../assets/friends/cache/a.webp')
  assert.equal(items[1].domain, 'example.com')
  const [changed] = visibleFriends([{ ...entry, rss: entry.rss + '?2', avatar: entry.avatar + '?2' }], '', cache, true)
  assert.equal(changed.avatar, undefined)
  assert.deepEqual(changed.posts, [])
})

test('RSS and Atom parse by publication date, resolve relative links and deduplicate across sites', () => {
  const rss = parseFeed(`<rss><channel>
    <item><title><![CDATA[<b>一</b>]]></title><link>/one</link><pubDate>Tue, 01 Jan 2019 00:00:00 GMT</pubDate></item>
    <item><title>未来</title><link>/future</link><pubDate>2099-01-01</pubDate></item>
    <item><title>无效</title><link>javascript:alert(1)</link><pubDate>2020-01-01</pubDate></item>
  </channel></rss>`, entry.rss)
  const atom = parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom">
    <entry><title>二 &amp; 三</title><link rel="self" href="/self"/><link rel="alternate" href="/two"/><updated>2020-01-01T09:00:00+08:00</updated></entry>
    <entry><title>一</title><link href="/one"/><published>2019-01-01T00:00:00Z</published></entry>
  </feed>`, entry.rss)
  assert.equal(rss.length, 1)
  assert.equal(rss[0].title, '一')
  assert.equal(atom[0].date, '2020-01-01T01:00:00.000Z')
  assert.equal(atom[0].title, '二 & 三')
  assert.deepEqual(latestPosts([{ posts: rss }, { posts: atom }]).map(p => p.url),
    ['https://example.com/two', 'https://example.com/one'])
  assert.throws(() => parseFeed('<!DOCTYPE rss><rss/>', entry.rss), /DTD/)
  assert.throws(() => parseFeed('<rss><channel>', entry.rss))
})

test('private, special, non-web and credential-bearing URLs are rejected', () => {
  for (const ip of ['127.0.0.1', '0.0.0.0', '10.2.3.4', '169.254.169.254', '198.18.0.2', '::1', '::ffff:192.168.0.1', 'fc00::1', 'fe80::1']) {
    assert.equal(isPublicAddress(ip), false, ip)
  }
  assert.equal(isPublicAddress('1.1.1.1'), true)
  for (const url of ['http://localhost/', 'http://[::1]', 'http://127.1/', 'file:///root', 'https://a:b@example.com', 'https://example.com:8888']) {
    assert.equal(publicUrl(url), undefined)
    assert.throws(() => validateApplication({ ...entry, avatar: url }, categories))
  }
})

test('avatars are re-encoded as small square WebP images and non-images are rejected', async () => {
  const image = readFileSync('public/assets/desk-small.webp')
  const bytes = await avatarBytes(image)
  const { width, height, format } = await sharp(bytes).metadata()
  assert.deepEqual([width, height, format], [144, 144, 'webp'])
  await assert.rejects(avatarBytes(Buffer.from('<svg/>')), /只支持/)
})

test('Issues use an explicit or detected repo and the entire form survives the URL and YAML round trip', () => {
  const settings = { enabled: true, repo: '' }
  assert.equal(issueRepo(settings), '')
  assert.equal(issueRepo(settings, 'owner/blog'), 'owner/blog')
  assert.equal(issueRepo({ ...settings, repo: 'custom/repo' }, 'owner/blog'), 'custom/repo')
  assert.equal(issueRepo({ ...settings, enabled: false }, 'owner/blog'), '')
  assert.equal(issue.pathname, '/owner/blog/issues/new')
  assert.equal(issue.searchParams.get('title'), '[友链申请] 小站')
  assert.deepEqual(parseApplication(body, [], categories), entry)
  assert.throws(() => parseApplication(body, [entry], categories), /已收录/)
  assert.throws(() => parseApplication(body, [], ['技术']), /分类/)
  assert.throws(() => parseApplication(body.replace('name:', 'pinned: true\nname:'), [], categories))
  assert.throws(() => parseApplication(body.replace('name:', 'name: duplicate\nname:'), [], categories))
  assert.throws(() => parseApplication(body.replace(entry.avatar, 'http://localhost/private'), [], categories))
  const template = readFileSync('.github/ISSUE_TEMPLATE/friend.md', 'utf8').split('---\n').at(-1)
  const filled = template.trim().replace('name: ""','name: "小站"').replace('url: ""','url: "https://example.com/"').replace('description: ""','description: "记录生活"')
  assert.equal(parseApplication(filled, [], categories).url, entry.url)
})

test('approval needs write access, a live label and the precise reviewed content', () => {
  const current = { number: 5, title: '[友链申请] 小站', state: 'open', body, labels: [{ name: 'friends-approved' }] }
  const event = { action: 'labeled', label: current.labels[0], issue: current }
  assert.doesNotThrow(() => verifyApproval(event, current, 'write'))
  assert.throws(() => verifyApproval(event, current, 'read'), /权限/)
  for (const diff of [{ state: 'closed' }, { body: 'changed' }, { labels: [] }, { number: 6 }]) {
    assert.throws(() => verifyApproval(event, { ...current, ...diff }, 'admin'), /复核/)
  }
  const workflow = parse(readFileSync('.github/workflows/friends.yml', 'utf8'))
  assert.deepEqual(workflow.permissions, { contents: 'read' })
  assert.equal(workflow.jobs.update.permissions.contents, 'write')
  assert.ok(workflow.on.schedule[0].cron)
  assert.ok(workflow.jobs.update.if.includes('friends-approved'))
})
