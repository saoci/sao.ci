---
title: 用 Giscus 管理文章评论和友链留言
date: 2026-12-26
description: 配置讨论仓库和评论入口，选择文章与讨论的关联方式，让留言板在修改网址后仍指向原来的讨论。
category: 互动
tags: [Giscus, GitHub, 评论]
---

滑到一篇已发布随笔的底部，「上一篇」「下一篇」下面有一个「加载 GitHub 评论」按钮。本站选择了点击后加载，所以第一次打开文章时，看到这个按钮就说明评论入口已经显示。

![Safari 完整窗口，随笔末尾的评论区，标题右侧有「加载 GitHub 评论」按钮](./safari.png)

## 把评论接到自己的仓库

准备一个开启了 Discussions 的公开 GitHub 仓库，给它安装 Giscus 应用。在 [Giscus 配置页](https://giscus.app/zh-CN) 选择仓库和讨论分类，再把生成结果中的四个公开值填进 `src/config.ts` 的 `comments`。

| 配置页生成的属性 | 博客中的字段 |
| --- | --- |
| `data-repo` | `repo`，格式为 `用户名/仓库名` |
| `data-repo-id` | `repoId` |
| `data-category` | `category` |
| `data-category-id` | `categoryId` |

四项要来自同一组选择。换仓库时一并更新，保留其他设置，再把 `enabled` 设为 `true`。这些字段会随页面公开，请勿填入 GitHub 令牌。

## 让改过网址的文章找到原讨论

当前的 `mapping: 'pathname'` 按页面路径找讨论。如果博客还没开放评论，且打算日后修改文章目录结构，可以在首次启用前选择 `mapping: 'specific'`。默认会使用文章标识，也可以给单篇指定一个长期保留的值。

```yaml title="river-walk/index.md"
commentTerm: river-walk-photos
```

已有评论时先记下对应的讨论。直接更改匹配规则可能让评论区看起来空了。若采用 `'number'`，每篇允许评论的文章都要填写讨论编号，例如 `commentTerm: "42"`。

## 控制出现的时间和位置

- `loading: 'click'` 等读者主动打开，`'lazy'` 在滚动到附近时加载，`'eager'` 随页面加载。
- `inputPosition: 'top'` 把输入框放在上面。`followBlogTheme: true` 让评论框跟随[主题色和深浅模式](appearance.html)。
- 想让某篇随笔安静一点，在文章开头写 `comments: false`。草稿和直接双击打开的本地 HTML 也不会加载评论。

## 给友链页留一个独立的留言板

同时开启 `comments.enabled` 和 `friendLinks.comments`。留言板会在滚动到附近时加载，输入框在上方。它用固定的 `friendLinks.commentTerm` 关联讨论，所以修改友链页路径时保留这个值。

验证时用 `pnpm preview` 打开一篇非草稿和[友链页](friends.html)，分别确认评论入口与留言板的位置。只检查展示效果时，无需发送留言。

[返回博客设置指南](homepage.html)
