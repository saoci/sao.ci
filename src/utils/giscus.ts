import type { GiscusConfig } from '../types/config'

type Article = { id: string; data: { draft: boolean; comments: boolean; commentTerm?: string } }

export function giscusAttributes(config: GiscusConfig, { id, data }: Article) {
  if (!config.enabled || data.draft || !data.comments) return

  // The article ID stays the same when the site changes its URL format.
  const term = config.mapping === 'specific' ? data.commentTerm ?? id : data.commentTerm
  if (config.mapping === 'number' && !/^[1-9]\d*$/.test(term ?? '')) {
    throw new Error(`请在随笔 ${id} 中用 commentTerm 指定 GitHub 讨论编号，例如 "42"。`)
  }
  return clientAttributes(config, term)
}

// The guestbook has its own stable thread, independent of the article mapping.
export function guestbookProps(config: GiscusConfig, page: { comments: boolean; commentTerm: string }) {
  if (!config.enabled || !page.comments) return
  const term = page.commentTerm.trim()
  if (!term) throw new Error('请在 src/config.ts 中填写 friendLinks.commentTerm。')
  const book: GiscusConfig = { ...config, mapping: 'specific', strict: true, loading: 'lazy', inputPosition: 'top' }
  return { loading: book.loading, attributes: clientAttributes(book, term) }
}

function clientAttributes(config: GiscusConfig, term?: string) {
  const required = ['repo', 'repoId', 'category', 'categoryId'] as const
  const missing = required.filter(key => !config[key]?.trim())
  if (missing.length) throw new Error(`请在 src/config.ts 的 comments 中填写 ${missing.join('、')}。`)
  if (!/^[\w-]+\/[\w.-]+$/.test(config.repo.trim())) {
    throw new Error('comments.repo 应填写 GitHub 用户名/仓库名。')
  }

  return {
    'data-repo': config.repo.trim(),
    'data-repo-id': config.repoId.trim(),
    'data-category': config.category.trim(),
    'data-category-id': config.categoryId.trim(),
    'data-mapping': config.mapping,
    'data-term': ['specific', 'number'].includes(config.mapping) ? term : undefined,
    'data-strict': config.strict ? '1' : '0',
    'data-reactions-enabled': config.reactionsEnabled ? '1' : '0',
    'data-emit-metadata': config.emitMetadata ? '1' : '0',
    'data-input-position': config.inputPosition,
    'data-lang': config.lang,
    'data-loading': config.loading === 'lazy' ? 'lazy' : 'eager',
  }
}
