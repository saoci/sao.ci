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
  { name: 'Saoci', url: 'https://sao.ci/', avatar: 'https://avatars.githubusercontent.com/u/140152845?v=4', description: '生活、随笔、技术。', category: '朋友', rss: '' },
]