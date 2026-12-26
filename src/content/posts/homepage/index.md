---
title: 博客设置指南，从首页和导航开始
date: 2026-12-26
description: 先改首页的名字、简介和导航，再决定首屏下方展示什么。文末按使用场景串起全部十篇设置指南。
category: 站点设置
tags: [首页, 导航, 入门]
pinned: true
---

打开[首页](index.html)，先看三个地方。问候语里的名字来自 `profile.name`，右上角那排链接由 `navigation` 排列，下方「最近随笔」的数量由 `home.limit` 决定。它们都在 `src/config.ts` 里。

![Safari 完整窗口，首页顶部的导航、简介和插画，下方依次显示置顶指南和两篇最近随笔](./safari.png)

## 先看见自己的名字

用 Node.js 24 和 pnpm 11.1.3，在项目根目录启动本地预览。已有依赖时可以直接执行第二行。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

用 Safari 打开终端里的地址，通常是 `http://127.0.0.1:4321/`。假设要给摄影爱好者小河搭一个博客，在 `src/config.ts` 里找到 `profile`，试着把它改成下面这样。

```ts title="src/config.ts" {2-3}
export const profile = {
  name: '小河',
  bio: ['我在河边拍照，也写一点代码。', '这里收着照片和拍摄笔记。'],
  about: ['每个周末，我都会沿着同一条河走一遍。'],
}
```

保存后看首页，`bio` 的两项分成两行。再点[关于](about.html)，第一项会接在问候语后面，`about` 中的每一项各占一段。想换左上角的字标，替换 `public/assets/wordmark.png`，单改名字不会改变这张图。

## 调整导航顺序

在 `navigation` 中把整行 `notes` 移到 `projects` 前面，随笔就排在项目前。想把「随笔」改叫「手记」，保留键名，改这一行即可。

```ts
notes: { label: '手记', visible: true },
```

首页标题也会变成「最近手记」。如果把 `visible` 设为 `false`，导航入口会消失，原地址和首页的「查看全部」依旧能打开归档。

## 首页展示文章还是作品

在 `home` 中选 `section: 'notes'` 展示随笔，置顶文章排在前面。换成 `section: 'projects'`，首页就按项目数组的顺序取前几项。`limit: 3` 表示最多三项，设为 `0` 可以只保留自我介绍。

## 按需求继续设置

| 想做的事 | 对应教程 |
| --- | --- |
| 调整配色和工具按钮 | [主题色与深浅模式](appearance.html) |
| 写第一篇文章并配图 | [草稿、封面与归档](blogging.html) |
| 排版长文，标出关键代码 | [Markdown 排版](markdown-guide.html) |
| 在首页展示作品 | [项目与 GitHub 卡片](project-cards.html) |
| 让读者找到一篇旧文 | [搜索与筛选](search.html) |
| 换域名，设置文章路径 | [固定链接与 RSS](permalinks.html) |
| 在访问外站前核对网址 | [外链确认页与自动跳转](external-links.html) |
| 开放文章评论 | [Giscus 与留言板](giscus.html) |
| 交换友链，展示朋友的新文章 | [友链申请与动态](friend-links.html) |

准备发布时先执行 `pnpm check`、`pnpm test` 和 `pnpm build`，再用 `pnpm preview` 检查生成的页面。正式站点使用 `dist/` 中的文件，下一次构建会重新生成这个目录。
