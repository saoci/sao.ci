import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri'
import { githubCards } from '../src/plugins/github-card.ts'

function renderer(request, cacheDir) {
  return createSatteriMarkdownProcessor({ syntaxHighlight: false, hastPlugins: [githubCards(request, cacheDir)] })
}

const url = 'https://github.com/withastro/astro'

test('home and project lists reuse a repository lookup and retain stats during rate limits', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'saoci-cards-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  let calls = 0
  const md = await renderer(async () => {
    calls++
    return Response.json({ language: 'TypeScript', stargazers_count: 123 })
  }, dir)
  await Promise.all([md.render(`:github=${url}`), md.render(`:github=[框架](${url})`)])
  assert.equal(calls, 1)
  const limited = await renderer(async () => new Response(null, { status: 403 }), dir)
  const { code } = await limited.render(`:github=[框架](${url})`)
  assert.match(code, /123 stars/)
  assert.match(code, /框架/)
  const gone = await renderer(async () => new Response(null, { status: 404 }), dir)
  assert.doesNotMatch((await gone.render(`:github=${url}`)).code, /123 stars/)
})

test('explicit GitHub cards share metadata and custom labels override the description', async () => {
  const calls = []
  const md = await renderer(async endpoint => {
    calls.push(endpoint)
    return Response.json({
      description: 'Astro <script> & docs',
      language: 'TypeScript',
      stargazers_count: 12500,
      forks_count: 0,
    })
  })
  const { code } = await md.render(`:github=${url}\n\n:github=<${url}/>\n\n:github=[站点框架](${url}.git)`)
  assert.deepEqual(calls, ['https://api.github.com/repos/withastro/astro'])
  assert.equal(code.match(/class="github-card"/g)?.length, 3)
  assert.doesNotMatch(code, /:github=/)
  assert.equal(code.match(/Astro &lt;script&gt; &amp; docs/g)?.length, 2)
  assert.match(code, /class="github-description">站点框架</)
  assert.match(code, /TypeScript/)
  assert.match(code, /12\.5K/)
  assert.match(code, /title="0 forks"/)
})

test('ordinary links and invalid or nested directives never trigger GitHub requests', async () => {
  const source = [
    url, `<${url}>`, `[Astro](${url})`,
    `看 [Astro](${url})。`, `> ${url}`, `- ${url}`, `\`${url}\``, `~~~md\n${url}\n~~~`,
    `看 :github=${url}`, `> :github=${url}`, `- :github=${url}`, `\`:github=${url}\``, `~~~md\n:github=${url}\n~~~`,
    `:github=[![logo](/logo.svg)](${url})`, `:github=${url}\n正文`, `:github=${url}/issues/12`,
    `:github=${url}/pull/123`, `:github=${url}/blob/main/README.md`,
    ':github=https://github.com/withastro', ':github=https://github.com/topics/astro',
    ':github=https://github.com.example.org/withastro/astro', ':github=https://example.org/a/b',
  ].join('\n\n')
  const calls = []
  const md = await renderer(async endpoint => { calls.push(endpoint) })
  const plain = await createSatteriMarkdownProcessor({ syntaxHighlight: false })
  assert.equal((await md.render(source)).code, (await plain.render(source)).code)
  assert.deepEqual(calls, [])
})

test('network errors, rate limits and missing repositories still yield usable cards', async () => {
  for (const request of [
    async () => { throw new Error('offline') },
    async () => new Response(null, { status: 403 }),
    async () => new Response(null, { status: 404 }),
  ]) {
    const md = await renderer(request)
    const { code } = await md.render(`:github=${url}`)
    assert.ok(code.includes(`class="github-card" href="${url}"`))
    assert.match(code, /withastro \/ <strong>astro<\/strong>/)
    assert.doesNotMatch(code, /stars|forks|github-description|undefined/)
  }
})
