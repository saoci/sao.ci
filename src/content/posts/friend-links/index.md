---
title: 从交换友链到订阅朋友的更新
date: 2026-12-26
description: 填写申请表、预览名片、手动添加站点，再用 RSS 同步近况。需要多人审核时可启用 GitHub Issues。
category: 互动
tags: [友链, RSS, GitHub]
---

打开[友链页](friends.html)，找到「交换友链」，点「申请友链」。试着填入站点名称「河岸手记」、网址 `https://example.com/` 和介绍「每周走一段河岸，记下沿途的光。」看下方的预览名片怎样变化。

![Safari 完整窗口，友链申请表根据示例资料生成「河岸手记」名片，未填头像时显示「河」字](./safari.png)

## 访客填好表单后做什么

名称、网站地址和一句话介绍必填。头像可留空，名片会用站名的第一个字。想让新文章出现在对方的动态里，再填一个公开的 RSS 或 Atom 地址。

点「复制申请内容」可以拿到整理好的 YAML。选择「复制并前往留言」会跳到留言板，还要自己粘贴、检查并发送。站长也可以在页面下方用「复制本站信息」把自己的资料交给对方。

## 站长如何添加第一位朋友

在 `src/content/friends/index.ts` 的 `friends` 数组中加入一项。下面用示例地址说明字段，收录前请换成对方提供的真实信息。

```ts title="src/content/friends/index.ts"
export const friends: Friend[] = [
  {
    name: '河岸手记',
    url: 'https://example.com/',
    description: '每周走一段河岸，记下沿途的光。',
    category: '朋友',
    rss: 'https://example.com/feed.xml',
    pinned: true,
  },
  ...approved,
]
```

保留末尾的 `...approved`，它会合并通过 GitHub 审核的名单。空名单时，`showToolsWhenEmpty` 可以展示建站工具。第一位朋友出现后，工具卡片会自动让出位置。

## 让动态和头像保持更新

修改订阅源或头像后，在项目根目录运行 `pnpm friends:sync`。再到友链页核对文章标题和跳转地址。构建时也会刷新过期数据，同一 UTC 日期内通常复用缓存。

在 `src/config.ts` 的 `friendLinks` 中，`moments.limit` 控制首屏展示几条动态，`cacheAvatars` 控制远程头像缓存。要暂时隐藏某个站点和它的动态，可以在对应条目里加 `enabled: false`。

## 需要集中审核时再开启 Issue

在 `friendLinks.issues` 中启用入口，并将 `repo` 指向接收申请的站点仓库。留空时会读取构建环境的 `GITHUB_REPOSITORY`，本地没有这个变量时不会出现 Issue 按钮。

仓库需要启用 Issues 和 Actions，保留 `.github/` 里的模板与工作流，并创建 `friends-approved` 标签。申请人仍需在 GitHub 确认提交。维护者核对内容后再添加标签，工作流会复核权限、校验申请并在测试和构建通过后保存收录结果。留言板里的申请则由站长手动处理。

[设置独立留言板](giscus.html) · [返回博客设置指南](homepage.html)
