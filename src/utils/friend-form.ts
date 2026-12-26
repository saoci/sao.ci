import ipaddr from 'ipaddr.js'
import type { Friend } from '../types/friends'

export const fields = ['name', 'url', 'avatar', 'description', 'category', 'rss'] as const
export type Application = Partial<Record<typeof fields[number], string>>

export function isPublicAddress(address: string) {
  if (!ipaddr.isValid(address)) return false
  const ip = ipaddr.parse(address)
  return ip.range() === 'unicast' && (ip.kind() === 'ipv4' || /^[23]/.test(ip.toNormalizedString()))
}

// Check literals here and every resolved address at connection time.
export function publicUrl(value: string) {
  if (!/^https?:\/\//i.test(value) || /[\s\\]/.test(value)) return
  const url = URL.parse(value)
  if (!url || url.username || url.password || url.port) return
  const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (ipaddr.isValid(host)) return isPublicAddress(host) ? url : undefined
  if (!host.includes('.') || /\.(?:local|localhost|internal|home|lan|invalid|test)$/i.test(host)) return
  return url
}

export function validateApplication(input: Application, categories: string[]): Friend {
  const values = {} as Record<typeof fields[number], string>
  const limits = { name: 40, description: 120, category: 20, url: 300, avatar: 400, rss: 400 }
  for (const key of fields) {
    const value = input[key] ?? ''
    if (typeof value !== 'string' || value.length > limits[key] || /[\u0000-\u001f\u007f]|```/.test(value)) {
      throw new Error(`请检查 ${key} 的内容和长度。`)
    }
    values[key] = value.trim()
  }
  const { name, url, avatar, description, rss } = values
  const category = values.category || categories[0] || '朋友'
  if (!name || !description) throw new Error('请填写站点名称和一句话介绍。')
  if (categories.length && !categories.includes(category)) throw new Error('请选择有效的分类。')
  for (const [key, value] of [['网站', url], ['头像', avatar], ['RSS', rss]]) {
    if ((value || key === '网站') && !publicUrl(value)) throw new Error(`请填写有效的${key}公网地址，包含 http:// 或 https://。`)
  }
  return { name, url: new URL(url).href, description, category, ...(avatar && { avatar }), ...(rss && { rss }) }
}

export function friendText(site: Friend) {
  return fields.filter(key => !['category', 'rss'].includes(key) || site[key])
    .map(key => `${key}: ${JSON.stringify(site[key] ?? '')}`).join('\n')
}

export function issueRepo(settings: { enabled: boolean; repo: string }, detected?: string) {
  if (!settings.enabled) return ''
  const repo = settings.repo.trim() || detected || ''
  if (repo && !/^[\w-]+\/[\w-][\w.-]*$/.test(repo)) throw new Error('请将 friendLinks.issues.repo 设置为 用户名/仓库名。')
  return repo
}

export function issueUrl(repo: string, entry: Friend) {
  const url = new URL(`https://github.com/${repo}/issues/new`)
  url.searchParams.set('title', `[友链申请] ${entry.name}`)
  url.searchParams.set('body', '<!-- saoci-friend -->\n```yaml\n' + friendText(entry) + '\n```')
  return url.href
}
