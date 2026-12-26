import type { Friend } from '../../types/friends'
import approved from './approved.json' with { type: 'json' }

// 在这里添加审核通过的友链。头像可用完整网址或 public 目录下的路径。
export const friends: Friend[] = [
  // {
  //   name: '示例博客',
  //   url: 'https://example.com/',
  //   avatar: 'assets/friends/example.webp',
  //   description: '记录生活，分享技术。',
  //   category: '朋友',
  //   rss: 'https://example.com/feed.xml',
  //   pinned: true,
  //   enabled: true,
  // },
  ...approved, // GitHub 审核后写入 JSON，手动配置和自动收录共用同一份列表
]

// 名单为空时可展示本站使用的工具，添加正式友链后自动隐藏。
export const siteTools: Friend[] = [
  { name: 'Astro', url: 'https://astro.build/', avatar: 'assets/friends/astro.svg', description: '搭建这个小站的框架。', category: '技术', rss: 'https://astro.build/rss.xml' },
  { name: 'Pagefind', url: 'https://pagefind.app/', avatar: 'assets/friends/pagefind.png', description: '帮你找到站内随笔。', category: '技术', rss: 'https://github.com/Pagefind/pagefind/releases.atom' },
  { name: 'giscus', url: 'https://giscus.app/zh-CN', avatar: 'assets/friends/giscus.png', description: '用 GitHub 留言。', category: '技术' },
]
