import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { parseDocument } from 'yaml'
import { friendLinks } from '../src/config.ts'
import { friends } from '../src/content/friends/index.ts'
import { fields, issueRepo, validateApplication } from '../src/utils/friend-form.ts'

const file = 'src/content/friends/approved.json'
const approvalLabel = 'friends-approved'
const siteKey = value => {
  const url = new URL(value)
  return url.host + url.pathname.replace(/\/+$/, '')
}

// Parse only the six public fields. Pinning, visibility and internal file paths
// are controlled by maintainers, never by an issue author.
export function parseApplication(body, existing = friends, categories = friendLinks.categories) {
  if (typeof body !== 'string' || body.length > 4096) throw new Error('申请内容为空或过长。')
  const match = body.trim().match(/^<!-- saoci-friend -->\s*```ya?ml\s*\n([\s\S]+?)\n```$/)
  if (!match || match[1].includes('```')) throw new Error('请保留原始友链申请模板和 YAML 代码块。')
  let data
  try {
    const doc = parseDocument(match[1], { schema: 'failsafe', strict: true })
    if (doc.errors.length || doc.warnings.length) throw new Error()
    data = doc.toJS({ mapAsMap: true, maxAliasCount: 0 })
  } catch {
    throw new Error('YAML 格式有误，请检查引号和重复字段。')
  }
  if (!(data instanceof Map) || [...data].some(([key, value]) => !fields.includes(key) || typeof value !== 'string')) {
    throw new Error('仅允许模板内的文本字段。')
  }
  const entry = validateApplication(Object.fromEntries(data), categories)
  if ([...existing, friendLinks.site].some(site => siteKey(site.url) === siteKey(entry.url))) {
    throw new Error('网站已收录或指向本站。')
  }
  return entry
}

export function verifyApproval(event, current, permission) {
  if (event.action !== 'labeled' || event.label?.name !== approvalLabel ||
      !['admin', 'maintain', 'write'].includes(permission)) {
    throw new Error('仅有写入权限的维护者可以批准申请。')
  }
  if (!current || current.state !== 'open' || current.number !== event.issue.number ||
      !current.labels.some(label => label.name === approvalLabel) ||
      current.body !== event.issue.body || current.title !== event.issue.title) {
    throw new Error('申请已更改、关闭或撤销批准，请复核并重新添加审核标签。')
  }
}

async function github(path) {
  const response = await fetch('https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + path, {
    headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json' },
    redirect: 'error', signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error(`GitHub 审核检查失败，HTTP ${response.status}。`)
  return response.json()
}

async function main() {
  const repo = issueRepo(friendLinks.issues, process.env.GITHUB_REPOSITORY)
  if (!repo || repo.toLowerCase() !== process.env.GITHUB_REPOSITORY?.toLowerCase()) {
    throw new Error('未启用本仓库的友链申请。')
  }
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'))
  if (!event.issue?.title.startsWith('[友链申请]') || event.issue.pull_request) throw new Error('不是友链申请。')
  const entry = parseApplication(event.issue.body)
  if (!process.argv.includes('--approve')) {
    console.log('友链字段和网址校验通过，等待维护者审核。')
    return
  }
  if (process.env.GITHUB_EVENT_NAME !== 'issues' || !process.env.GITHUB_TOKEN) throw new Error('缺少审核事件。')
  const [current, reviewer] = await Promise.all([
    github('/issues/' + event.issue.number),
    github('/collaborators/' + encodeURIComponent(event.sender.login) + '/permission'),
  ])
  verifyApproval(event, current, reviewer.permission)
  const approved = JSON.parse(await readFile(file, 'utf8'))
  await writeFile(file, JSON.stringify([...approved, entry], null, 2) + '\n')
  console.log('已将审核通过的友链写入收录名单。')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
