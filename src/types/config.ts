import type { navigation } from '../config'
import type { paths } from '../constants/icon'

export interface HomeConfig {
  section: 'notes' | 'projects'
  limit: number
  shortcuts: HomeShortcut[]
}

type HomeShortcut = { label: string }
  & ({ icon: keyof typeof paths } | { image: string })
  & ({ action: 'copy' | 'rss' } | { url: string })

export interface UrlConfig {
  site: string
  format: 'html' | 'directory' | 'clean'
  pages: Record<Exclude<keyof typeof navigation, 'index'>, string>
  post: string
}

export interface UmamiConfig {
  websiteId: string
  scriptUrl: string
  showPostViews: boolean
  showListViews: boolean
  showSiteStats: boolean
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
