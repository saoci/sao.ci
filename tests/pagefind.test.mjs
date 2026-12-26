import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { buildPagefind } from '../src/utils/pagefind.ts'

test('Pagefind serves recent posts, Chinese results, tags and escaped excerpts', async t => {
  const files = await buildPagefind([
    { url: 'fresh.html', title: '春天', labels: '生活 散步', text: '沿着草坡散步。' },
    { url: 'shore.html', title: '海边', labels: '摄影 照片', text: '白色浪花 <em>sky</em>' },
  ])
  const bundle = new Map(files.map(file => [file.path, file.content]))
  const entry = JSON.parse(new TextDecoder().decode(bundle.get('pagefind-entry.json')))
  assert.equal(entry.languages['zh-cn'].page_count, 2)
  assert.ok(bundle.has('pagefind-worker.js'))

  // Exercise the generated JS and WASM against the real in-memory bundle.
  const server = createServer((req, res) => {
    const path = req.url.slice(1).split('?')[0]
    const file = bundle.get(path)
    res.writeHead(file ? 200 : 404).end(file)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const source = Buffer.from(bundle.get('pagefind.js')).toString('base64')
  const { createInstance } = await import('data:text/javascript;base64,' + source)
  const engine = createInstance({
    basePath: 'http://127.0.0.1:' + server.address().port + '/',
    baseUrl: '/',
    noWorker: true,
  })
  t.after(() => engine.destroy())
  const recent = await engine.search(null, { sort: { recent: 'asc' } })
  assert.equal((await recent.results[0].data()).meta.title, '春天')
  const { results } = await engine.search('摄影 浪花')
  assert.equal(results.length, 1)
  const hit = await results[0].data()
  assert.equal(hit.url, '/shore.html')
  assert.match(hit.excerpt, /<mark>浪花/)
  assert.match(hit.excerpt, /&lt;em&gt;sky/)
  assert.doesNotMatch(hit.excerpt, /<em>/)
})
