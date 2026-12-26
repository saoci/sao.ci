import { createIndex } from 'pagefind'
import type { SearchEntry } from '../types/search'

// getPosts supplies only the posts visible in this build, newest first.
export async function buildPagefind(entries: SearchEntry[]) {
  const { index, errors } = await createIndex()
  if (!index) throw new Error(errors.join('\n'))
  try {
    for (const [position, entry] of entries.entries()) {
      const { errors } = await index.addCustomRecord({
        url: entry.url,
        language: 'zh-cn',
        content: [entry.title, entry.text, entry.labels].join('\n'),
        meta: { title: entry.title, preview: entry.text.slice(0, 90) },
        sort: { recent: String(position) },
      })
      if (errors.length) throw new Error(errors.join('\n'))
    }
    const { files, errors: fileErrors } = await index.getFiles()
    if (fileErrors.length) throw new Error(fileErrors.join('\n'))
    // Only ship the search API, its worker and the index, without prebuilt UIs.
    return files.filter(({ path }) =>
      path === 'pagefind.js' || path === 'pagefind-worker.js' || path === 'pagefind-entry.json' ||
      /\.(?:pagefind|pf_\w+)$/.test(path))
  } finally {
    await index.deleteIndex()
  }
}
