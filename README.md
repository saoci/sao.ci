<h1 align="center">sao.ci</h1>

<p align="center">写随笔，展示作品，也读朋友的新文章。</p>

<p align="center">
  <a href="https://sao.ci/">访问博客</a> ·
  <a href="src/config.ts">站点配置</a> ·
  <a href="src/content/posts/homepage/index.md">图文指南</a> ·
  <a href="https://sao.ci/feed.xml">RSS</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/featured-dark.webp">
    <img src="docs/featured-light.webp" width="100%" alt="sao.ci 精选项目首页，手绘插画下方并排展示两张作品图和 Astro 的 GitHub 仓库卡片">
  </picture>
</p>

<details>
<summary><strong>更多预览</strong>　随笔 · 搜索 · 排版 · 外链</summary>

| [![最近随笔与置顶文章](docs/recent-posts.webp)](docs/recent-posts.webp) | [![搜索「松石绿」并高亮正文中的匹配词](docs/search.webp)](docs/search.webp) |
| :---: | :---: |
| **最近随笔** · 正文首图作缩略图 | **中文搜索** · 高亮匹配的词句 |
| [![文章目录、代码行高亮与提示框](docs/reading.webp)](docs/reading.webp) | [![新标签页显示外站域名与完整网址](docs/external-links.webp)](docs/external-links.webp) |
| **文章排版** · 侧边目录与代码行高亮 | **外链确认** · 在新标签页核对目标网址 |

</details>

## 快速开始

这是一个用 Astro 7 和 TypeScript 构建的静态个人博客。推荐使用 Node.js 24 和 pnpm 11.1.3。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开[本地预览](http://127.0.0.1:4321/)，在 [src/config.ts](src/config.ts) 中修改个人介绍 `profile` 和站点地址 `urls.site`。保存后页面自动更新。

## 写第一篇随笔

```sh
pnpm new-post river-walk "沿河走到天黑"
```

打开 `src/content/posts/river-walk/index.md`，在第二个 `---` 下方用 Markdown 写正文。把照片放在同一目录，用 `![河岸暮色](./dusk.webp)` 插入图片。

首页默认取正文第一张图作为缩略图，正文无图时使用 `cover`。草稿仅在开发时可见，发布前将 `draft` 改为 `false`。

[写作与配图](src/content/posts/blogging/index.md) · [Markdown 排版](src/content/posts/markdown-guide/index.md) · [搜索与筛选](src/content/posts/search/index.md)

## 常用设置

| 功能 | 在 [src/config.ts](src/config.ts) 中调整 |
| --- | --- |
| [首页与导航](src/content/posts/homepage/index.md) | `home.section` 默认展示随笔（`'notes'`）。改为 `'projects'` 即可展示精选项目，用 `home.limit` 控制数量。 |
| [配色与外观](src/content/posts/appearance/index.md) | `themeColors` 的第一项是默认色。读者可以切换深浅模式，自选主题色。 |
| [作品与仓库](src/content/posts/project-cards/index.md) | 在 `projects` 中混排图片链接和 `:github=` 仓库卡片。 |
| [文章网址与 RSS](src/content/posts/permalinks/index.md) | `urls.post` 定义路径模板，`urls.format` 控制网址后缀。 |
| [外链确认](src/content/posts/external-links/index.md) | `externalLinks` 默认要求手动确认，可设置倒计时和免确认域名。 |
| [评论与留言](src/content/posts/giscus/index.md) | 在 `comments` 中填写自己的 Giscus 仓库和讨论分类，或将 `comments.enabled` 设为 `false`。 |
| [访问统计](#umami-访问统计) | `umami.websiteId` 留空关闭，填写后启用。可分别控制文章、列表和页脚的统计数字。 |
| [友链与动态](src/content/posts/friend-links/index.md) | `friendLinks` 控制申请和动态展示。编辑[友链名单](src/content/friends/index.ts)后运行 `pnpm friends:sync` 刷新订阅。 |

## Umami 访问统计

在 [src/config.ts](src/config.ts) 里把 Umami 跟踪代码的 `data-website-id` 填入 `umami.websiteId`，确认 `urls.site` 是正式站点地址。默认使用 Umami Cloud。重新构建发布后，统计脚本会在页面加载完成、浏览器空闲时启动。开发环境、其他域名的预览、离线文件、草稿和外链确认页不会上报。读者在脚本启动前离开时，这次访问可能漏记。

### 在页面上显示数字

`showPostViews` 控制文章详情，`showListViews` 控制首页和随笔列表，`showSiteStats` 控制页脚。只需要在 Umami 后台查看时，把三项都设为 `false`，继续发布静态 `dist/` 即可。

要在页面上显示数字，使用 [wrangler.jsonc](wrangler.jsonc) 的 `umami` 环境。它与默认配置使用同一个 Worker 名称 `sao-ci`，静态页面仍由 Cloudflare 直接提供。首次配置时在 Umami Cloud 的 [API keys](https://docs.umami.is/docs/cloud/api-key) 创建密钥。按以下顺序发布站点并在终端提示时输入密钥，勿把密钥写入前端配置或仓库。

```sh
pnpm build
npx wrangler@4 deploy --env umami
npx wrangler@4 secret put UMAMI_API_KEY --env umami
```

后续发布沿用 `--env umami`，无需重复设置密钥。Wrangler 会自动绑定 `UMAMI_STATS` KV，已有命名空间也可以在配置中指定其 `id`。自建 Umami v3 时，另把 `scriptUrl` 改成跟踪脚本地址，在 `env.umami.vars` 配置 `UMAMI_API_URL` 为实例的 HTTPS API 根地址（含 `/api`）。

Worker 每 5 分钟更新一次。首次刷新成功后，打开本站 `/api/stats` 可以看到全站汇总和公开文章的浏览量。未设置密钥或尚无快照时接口返回 204，页面隐藏数字。后续刷新失败会保留上次结果。每页最多查询一次，浏览器缓存 60 秒。

全站与文章浏览量按 UTC 日期归档到 KV，首次同步只能从 Umami 仍保留的数据开始累计。访客数取自 Umami 当前可查询的整个时段，不逐日相加。更换网址后缀会合并计数，改动文章路径会按新路径计数。清空 `websiteId` 重新构建并发布即可关闭统计。

## 构建与发布

```sh
pnpm check && pnpm test
pnpm build
pnpm preview
```

构建会刷新过期的友链数据，生成静态页面、Pagefind 中文索引、RSS 和站点地图。预览无误后，将 `dist/` 内的全部文件上传到静态站点根目录。

---

