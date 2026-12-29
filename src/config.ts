import type { GiscusConfig, HomeConfig, Project, UmamiConfig, UrlConfig } from './types/config'

export const profile = {
  name: 'saoci',
  bio: [
    '一名独立开发者，喜欢设计、摄影和散步。',
    '在这里分享我的项目、想法和日常。',
  ],
  about: [
    '我喜欢做小而实用的网页。写代码之外，我常带着相机出门，沿着没走过的小路，看看街角的树和窗台上的猫。',
    '这里是我在网上的一间小屋。我把做过的小项目放在这里，也在随笔里记下开发过程和散步时冒出来的念头。',
  ],
}

// 站内网址。路径不写域名或后缀，format 统一控制结尾。
export const urls: UrlConfig = {
  site: 'https://sao.ci/',
  format: 'html', // html → /about.html，directory → /about/，clean → /about
  pages: {
    projects: 'projects',
    notes: 'notes',
    friends: 'friends',
    about: 'about',
  },
  // 可用 :slug、:year、:month、:day，例如 'blog/:year/:month/:slug'
  post: 'post/:slug',
}

// 外链确认页。path 和站内页面一样不写后缀。
export const externalLinks = {
  enabled: true,
  path: 'go',
  newTab: true,
  autoRedirect: false, // 仅本站已收录的完整网址可自动跳转
  countdown: 3,        // 等待秒数
  showCopy: true,
  showIllustration: true,
  trustedDomains: [] as string[], // 填写可直接访问的域名，子域名需单独列出
}

// 顶部导航按这里的顺序排列。visible 设为 false 只隐藏入口，页面仍可访问。
export const navigation = {
  index:    { label: '首页', visible: true },
  projects: { label: '项目', visible: true },
  notes:    { label: '随笔', visible: true },
  friends:  { label: '友链', visible: true },
  about:    { label: '关于', visible: true },
}

export const headerTools = {
  search: true,    // 搜索
  palette: true,   // 主题色
  darkMode: true,  // 深浅模式
}

// 首项是全站默认主题色。颜色使用六位十六进制值。
export const themeColors = [
  { name: '橘橙', color: '#ff7611' },
  { name: '珊瑚红', color: '#ed5769' },
  { name: '兰紫', color: '#9162df' },
  { name: '海蓝', color: '#3c83ea' },
  { name: '松石绿', color: '#149c91' },
  { name: '草木绿', color: '#73a33b' },
]



// 友链名单单独维护在 src/content/friends/index.ts。
export const friendLinks = {
  title: '友链',
  description: '一些有趣的人，和他们的小天地。',
  random: false,           // 每次打开页面随机排列友链
  randomVisit: true,       // 在当前分类中随机访问
  showCategory: true,
  showDomain: true,
  showAvatar: true,
  categories: ['朋友', '技术', '设计', '生活'], // 供申请表选择，列表按实际分类统计
  moments: { enabled: true, limit: 5 }, // 首次展示最近几篇，可以展开全部
  cacheAvatars: true,      // 构建时将远程头像缓存为本地 WebP
  healthCheck: { enabled: true, showStatus: true },
  issues: { enabled: true, repo: '' }, // 留空自动读取构建环境的 GITHUB_REPOSITORY
  showToolsWhenEmpty: true, // 名单为空时介绍本站用到的工具
  showApply: true,         // 展示本站信息和申请模板
  comments: true,          // 留言板还受全站 comments.enabled 控制
  commentTerm: 'sao.ci/friends', // 固定讨论标识，修改页面网址时保留此值
  site: {
    name: profile.name,
    url: urls.site,
    avatar: new URL('assets/saoci.webp', urls.site).href,
    description: '分享技术、摄影和生活。',
  },
}

//下面是自定义内容

// Umami 访问统计。填写站点 ID 即可采集，展示数字还需按 README 配置 Worker 密钥。
export const umami: UmamiConfig = {
  websiteId: '', // 跟踪代码中的 data-website-id，留空关闭
  scriptUrl: 'https://cloud.umami.is/script.js',
  showPostViews: true, // 文章详情
  showListViews: true, // 首页和随笔列表
  showSiteStats: true, // 页脚全站统计
}

// 在 https://giscus.app/zh-CN 选择公开仓库和讨论分类，填好下面四项再开启。
export const comments: GiscusConfig = {
  enabled: true,          // 是否启用评论。false 可隐藏评论区，仍可在随笔里用 :github= 卡片链接到讨论。
  repo: 'saoci/saoci-giscus',       // data-repo，例如 用户名/仓库名
  repoId: 'R_kgDOWiRuaQ',     // data-repo-id
  category: 'Announcements',   // data-category
  categoryId: 'DIC_kwDOWiRuac4DOZuj', // data-category-id
  mapping: 'pathname', // 按网址关联。选 specific 可按固定的文章标识关联
  strict: true,        // 严格匹配讨论标题
  reactionsEnabled: true,
  emitMetadata: false,
  inputPosition: 'bottom', // top 或 bottom
  lang: 'zh-CN',
  followBlogTheme: true, // 跟随博客的主题色和深浅模式。关闭后使用下面两款 Giscus 主题
  lightTheme: 'light',
  darkTheme: 'dark',
  loading: 'click', // click 点击加载、lazy 滚动到评论区附近加载、eager 立即加载
}

// 首页介绍下方的内容独立于导航。随笔按置顶和日期排序，项目按配置顺序排列。
export const home: HomeConfig = {
  section: 'notes', // notes 随笔、projects 项目
  limit: 6,         // 最多展示几项，设为 0 隐藏列表
  // 简介下的图标按数组顺序显示，留空 [] 隐藏整行。icon 名称见 src/constants/icon.ts。
  shortcuts: [
    { icon: 'link', label: '复制主页链接', action: 'copy' },
    { icon: 'rss', label: 'RSS 订阅', action: 'rss' },
    // 普通链接用 url 替代 action，也可以用 public 下的图片替代内置图标。
    { icon: 'github', label: 'GitHub', url: 'https://github.com/saoci' },
    // { image: 'assets/icon.svg', label: '关于我', url: 'about.html' },
  ],
}

// 项目设置
export const projects: Project[] = [
  // { title: '个人主页', image: 'assets/meadow.webp', url: '/' },
  ':github=[本站。](https://github.com/saoci/sao.ci)',
]
