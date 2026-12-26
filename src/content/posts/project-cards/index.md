---
title: 在项目页排好作品和 GitHub 卡片
date: 2026-12-26
description: 给作品加封面和站内链接，把公开仓库排在同一行，再从中挑几项展示在首页。
category: 站点设置
tags: [项目, GitHub, 首页]
---

打开[项目页](projects.html)，第一张图带你回到首页，第二张图打开排版教程，旁边是 Astro 的仓库卡片。三张卡片来自 `src/config.ts` 中同一个 `projects` 数组。

![Safari 完整窗口，项目页把两张图片卡片与 Astro、Pagefind 和 PhotoSwipe 的仓库卡片排在一起](./safari.png)

## 先放一张有封面的卡片

把横图放进 `public/assets/`。卡片按宽高比 2∶1 裁切，重要内容尽量留在中间。下面用站点已经有的两张图片演示，第三项留给开源项目。

```ts title="src/config.ts"
export const projects: Project[] = [
  { title: '个人主页', image: 'assets/meadow.webp', url: '/' },
  {
    title: 'Markdown 排版指南',
    image: 'assets/desk.webp',
    url: 'markdown-guide.html',
  },
  ':github=[用来构建本站的静态网站框架。](https://github.com/withastro/astro)',
]
```

`image` 从 `public/` 里面开始写。`url` 可以填完整的外部地址，也可以像第二项一样写文章目录名加 `.html`。页面会根据[网址模板](permalinks.html)找到这篇文章，当前实际路径是 `/post/markdown-guide.html`。

## 为仓库写一句自己的介绍

想在随笔里插入相同的卡片，把下面一行单独写成一段，前后各留一个空行。

```md
:github=[用来构建本站的静态网站框架。](https://github.com/withastro/astro)
```

:github=[用来构建本站的静态网站框架。](https://github.com/withastro/astro)

方括号里的文字会代替仓库简介。要沿用原简介，可简写成 `:github=https://github.com/withastro/astro`。文件、Issue 或 PR 地址适合用普通链接，仓库卡片只识别仓库首页。

## 让首页只展示两项

把最想展示的两项移到数组开头，再将 `home.section` 改为 `'projects'`，`home.limit` 改成 `2`。首页会显示前两项，点「查看全部」仍能看到完整数组。

如果卡片少了星标数，先检查仓库链接能否打开。构建时无法读取 GitHub 数据，项目页会尝试复用 `.astro/project-cards/` 里的缓存。没有缓存时，读者依然可以通过卡片访问仓库。

[返回博客设置指南](homepage.html)
