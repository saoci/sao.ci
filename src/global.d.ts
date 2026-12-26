import type { SearchEntry } from './types/search'

declare global {
  interface Window {
    /** Offline search index loaded from pagefind/offline.js over file://. */
    saociPosts?: SearchEntry[]
  }
}
