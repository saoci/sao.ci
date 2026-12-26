import { lookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import { isPublicAddress, publicUrl } from '../src/utils/friend-form.ts'

// Use the checked address for the actual connection, including after a redirect.
function publicLookup(host, options, done) {
  lookup(host, { all: true }).then(addresses => {
    if (!addresses.length || addresses.some(ip => !isPublicAddress(ip.address))) {
      return done(Object.assign(new Error('仅支持公网地址'), { code: 'NON_PUBLIC_DNS' }))
    }
    const ip = addresses.find(ip => ip.family === 4) ?? addresses[0]
    done(null, ip.address, ip.family)
  }, done)
}

export async function download(source, kind) {
  const signal = AbortSignal.timeout(9000)
  const maxBytes = kind === 'avatar' ? 3 * 1024 * 1024 : 2 * 1024 * 1024
  for (let attempt = 0; attempt <= 4; attempt++) {
    const url = publicUrl(source)
    if (!url) throw new Error('仅支持公开的 HTTP(S) 地址')
    const client = url.protocol === 'https:' ? https : http
    const res = await new Promise((resolve, reject) => {
      client.get(url, {
        agent: false, signal, lookup: publicLookup, autoSelectFamily: false,
        headers: { 'User-Agent': 'saoci-friends/1.0 (+https://sao.ci/)', 'Accept-Encoding': 'identity' },
      }, resolve).on('error', reject)
    })
    try {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        source = new URL(res.headers.location, url).href
        continue
      }
      if (res.statusCode < 200 || res.statusCode >= 300) throw new Error(`HTTP ${res.statusCode}`)
      if (kind === 'health') return
      if (Number(res.headers['content-length']) > maxBytes) throw new Error('文件过大')
      const chunks = []
      let total = 0
      for await (const chunk of res) {
        total += chunk.length
        if (total > maxBytes) throw new Error('文件过大')
        chunks.push(chunk)
      }
      return { data: Buffer.concat(chunks), url: url.href }
    } finally {
      res.destroy()
    }
  }
  throw new Error('重定向次数过多')
}
