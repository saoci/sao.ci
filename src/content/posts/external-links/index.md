---
title: 给外链加上确认页，保留原文的阅读位置
date: 2026-12-26
description: 从一条 GitHub 链接开始，学会设置外链的打开方式、自动跳转的等待时间，以及可以直接访问的域名。
category: 站点设置
tags: [外链, 跳转, 域名]
---

点一下 [Astro 的 GitHub 仓库](https://github.com/withastro/astro)。新标签页里，背着小包的橘猫下方写着 `github.com`，再下一行是完整的仓库地址。试着点「取消」，回来时这篇文章还停在原来的位置。

从[项目页](projects.html)点开同一个仓库，Safari 里会看到下面的画面。

![Safari 完整窗口，左侧标签页保留项目列表，右侧外链确认页显示 github.com、Astro 仓库网址和取消、继续访问两个按钮](./safari.png)

## 先核对域名，再决定要不要打开

想把仓库地址发给朋友，点网址右边的复制图标，就能拿到 `https://github.com/withastro/astro`。直接复制浏览器地址栏，拿到的则是本站的 `/go.html#url=…` 确认页链接。

点「继续访问」，GitHub 会在确认页所在的标签里打开。若浏览器不允许「取消」关闭标签页，本站会在这个标签里显示首页。

## 写文章时照常插入链接

本文开头的链接只用了一行 Markdown。你可以把它贴到自己的随笔里试试。

```md
[Astro 的 GitHub 仓库](https://github.com/withastro/astro)
```

博客会自动处理随笔、项目卡片、友链和朋友动态中的站外网页链接。站内文章、页内目录、文件下载和邮件地址保持原样。RSS 阅读器里的链接也会直接指向原网址。

## 调整确认页和等待时间

在 `src/config.ts` 里找到 `externalLinks`。下面是本站的默认设置。

```ts title="src/config.ts" {4-6}
export const externalLinks = {
  enabled: true,
  path: 'go',
  newTab: true,
  autoRedirect: false,
  countdown: 3,
  showCopy: true,
  showIllustration: true,
  trustedDomains: [] as string[],
}
```

默认会一直等待读者确认。想给读者留五秒钟核对地址，把 `autoRedirect` 改为 `true`，再把 `countdown` 改成 `5`。读者可以点「暂停」，复制网址也会暂停倒计时。

只有本站收录过的完整网址才会自动跳转。比如给仓库链接临时加上一个本站没有收录的查询参数，即使域名相同，仍要手动点「继续访问」。

| 想调整的地方 | 修改方式 |
| --- | --- |
| 在当前标签页确认 | 将 `newTab` 设为 `false` |
| 把确认页改成 `/out.html` | 将 `path` 改为 `'out'`，后缀跟随[站内网址格式](permalinks.html) |
| 隐藏复制按钮或橘猫 | 分别将 `showCopy` 或 `showIllustration` 设为 `false` |
| 全站关闭确认页 | 将 `enabled` 设为 `false` |

## 让指定域名直接打开

如果希望所有 GitHub 仓库都能直接打开，把 `trustedDomains` 那一行改成下面这样。

```ts
trustedDomains: ['github.com'],
```

这里只填域名，不带协议和路径。它会让 `github.com` 下的所有页面跳过确认，包括 Issue 和个人主页。子域名 `docs.github.com` 需要单独添加。

保存后用 `pnpm dev` 预览，分别点本文开头的仓库链接和 [Astro 官网](https://astro.build/)。前者应直接打开，后者仍会先显示确认页。要恢复默认行为，清空域名列表并关闭自动跳转即可。

[项目与 GitHub 卡片](project-cards.html) · [返回博客设置指南](homepage.html)
