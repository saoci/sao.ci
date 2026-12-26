---
title: 给文章定网址，给读者留一个 RSS 入口
date: 2026-12-26
description: 区分站点域名、全站路径模板和单篇固定链接，从订阅弹窗核对 RSS 地址。
category: 站点设置
tags: [固定链接, RSS, 域名]
---

点[首页](index.html)简介下面的 RSS 图标，或点[随笔归档](notes.html)右上角的「订阅」。弹窗里显示的是 `https://sao.ci/feed.xml`。即使你从本机预览，复制出来的也会是配置里的正式站点地址。

![Safari 完整窗口，首页的订阅弹窗显示正式 RSS 地址，并提供打开和复制按钮](./safari.png)

## 第一步，改对域名

在 `src/config.ts` 里找到 `urls.site`。换成自己的完整站点根地址，带上协议和最后的斜杠，例如 `'https://example.com/'`。这里不要带 `/blog/`，文章所在的目录交给 `post` 设置。

重新打开订阅弹窗核对域名。读者点「复制地址」后，直接粘贴到 RSS 阅读器即可。页面的规范链接和站点地图也使用这个域名。

## 第二步，选一种路径

现在的设置是 `post: 'post/:slug'` 和 `format: 'html'`，所以本文的目录叫 `permalinks`，路径就是 `/post/permalinks.html`。如果想把文章按月份放入目录，可以这样设置。

```ts title="src/config.ts" {3,6}
export const urls: UrlConfig = {
  site: 'https://sao.ci/',
  format: 'directory',
  pages: { projects: 'projects', notes: 'archive',
    friends: 'friends', about: 'about' },
  post: 'blog/:year/:month/:slug',
}
```

这样归档会移到 `/archive/`。以 2026 年 12 月的本文为例，只改变 `format` 就有三种结果。

| 格式 | 公开路径 | 构建文件的结尾 |
| --- | --- | --- |
| `html` | `/blog/2026/12/permalinks.html` | `permalinks.html` |
| `directory` | `/blog/2026/12/permalinks/` | `permalinks/index.html` |
| `clean` | `/blog/2026/12/permalinks` | `permalinks.html` |

选择 `clean` 前，确认托管平台能将无后缀请求映射到对应的 HTML 文件，否则直接刷新文章可能返回 404。

## 第三步，给常用文章留一个短地址

只想固定某一篇时，在它开头的 YAML 中加一行 `permalink: guide/start`。它优先于 `post` 模板，后缀仍由 `format` 决定。路径撞名会阻止构建。

换址前留一份旧链接清单，在托管平台设置重定向。若评论按网址匹配，先核对[Giscus 的关联方式](giscus.html)。最后运行 `pnpm build`，在 `dist/feed.xml` 和 `dist/sitemap.xml` 里各搜一次新地址。

[返回博客设置指南](homepage.html)
