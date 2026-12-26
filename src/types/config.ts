import type { navigation } from '../config'

export interface UrlConfig {
  site: string
  format: 'html' | 'directory' | 'clean'
  pages: Record<Exclude<keyof typeof navigation, 'index'>, string>
  post: string
}

export interface GiscusConfig {
  enabled: boolean
  repo: string
  repoId: string
  category: string
  categoryId: string
  mapping: 'pathname' | 'url' | 'title' | 'og:title' | 'specific' | 'number'
  strict: boolean
  reactionsEnabled: boolean
  emitMetadata: boolean
  inputPosition: 'top' | 'bottom'
  lang: string
  followBlogTheme: boolean
  lightTheme: string
  darkTheme: string
  loading: 'click' | 'lazy' | 'eager'
}

export type Project = { title: string; image: string; url: string } | `:github=${string}`
