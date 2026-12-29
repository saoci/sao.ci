---
title: 谁占了 3000 端口？问问菜单栏里的 PortCat
date: 2026-12-29
description: 我做了一只住在 Mac 菜单栏里的小猫。输入端口号，就能找到正在跑的项目，打开网页，或者回到写代码的那个目录。
cover: ./cover.webp
coverAlt: 窗边的黑猫伸爪按住一根连着笔记本电脑的橙色线，线上挂着写有「3000」的纸签
thumbnail: portcat
category: 项目
tags: [PortCat, macOS, Rust, 开发工具]
---

「3000 端口已被占用，要改用 3001 吗？」

每次看到这个提示，我都想先弄清楚一件事。3000 上跑的，会不会就是我正准备启动的那个项目？要是它已经在跑了，直接打开网页就行。

于是我做了 **PortCat**，一只住在 Mac 菜单栏里的小猫。点开它，输入 `3000`，就能看到项目名、运行环境和进程号。

<figure style="max-width: 384px; margin-inline: auto">

![PortCat 中文面板中，studio-web 使用 5173 端口，storefront 使用 3000 端口，下面还有 Rust、PostgreSQL 和 Redis 服务](./panel.png)

<figcaption>示例中，占用 3000 端口的是 storefront。</figcaption>
</figure>

点 `storefront` 右边的小箭头就能打开网页。要是电脑里有两份同名的代码，选中这一行，按 `⌘O`，访达会带你去看它到底在哪个目录里。再往下看，PostgreSQL 和 Redis 旁边都换成了复制按钮，方便把地址贴进数据库客户端。

有时只记得项目用的是 Vite，名字里带个 `web`。在搜索框里敲 `vite web`，就能从上面这五行里挑出 `studio-web`。如果明明有程序占着端口却搜不到，试试把「开发端口」切到「全部端口」。

## 从 node 找到这篇博客

写这篇文章时，我顺手拿本站的预览服务试了一次。在终端里查 `4321`，`lsof` 列出的进程名是 `node`。用 PortCat 查同一个端口，输出的前两行是这样的。

```text title="portcat info 4321"
home · Astro
  Address   http://127.0.0.1:4321
```

`home` 是这个博客的目录名，`Astro` 是启动预览用的框架。菜单栏和命令行共用一套 Rust 代码，从当前账户能看到的 TCP 监听端口找出进程，再结合工作目录、可执行文件和部分启动参数，尽量把这两个名字拼出来。

识别框架有个容易踩的坑。单词 **invite** 里也藏着 **vite**。如果在整条启动命令里搜 `vite`，连 `node /projects/invite/server.js` 都会被认成 Vite。所以 PortCat 会把参数拆开，拿文件名和 `vite`、`vite.js` 等逐个比对。[测试里专门留了这个例子](https://github.com/saoci/PortCat/blob/main/src/classify.rs)。

整个过程不会给服务发请求。面板里的绿点只说明采样时有进程在监听，至于网页打开后会不会报错，还得点进去看看。

## 关了 3000，3001 也没了？

假设同一个进程在 `3000` 提供网页，在 `3001` 提供接口。PortCat 会把两个端口分成两行，两行的进程号（PID）相同。面板底部合计 CPU 和内存时，这个进程只算一次。

点开右边的「…」，选「停止进程」时，值得再看一眼这个号码。**进程一旦退出，它监听的两个端口都会关闭。** 如果只想关掉其中一个，就得回到项目里改配置。

还有一种情况。你点开确认框，切出去回了条消息，回来时开发服务已经重启了。端口号没变，进程却换了。所以在你确认后，PortCat 会重新核对进程号、启动时间和监听地址等信息。对得上才发送 `SIGTERM`，请进程自行退出。

## 小组件右上角的时间

<figure style="max-width: 344px; margin-inline: auto">

![深色的 PortCat 中号小组件，14:32 采样时有五个开发端口，列出前三项和总体资源占用](./widget.png)

<figcaption>示例中的 14:32 是上次采样时间。</figcaption>
</figure>

菜单栏面板开着时，实时模式每两秒刷新一次。收起面板，定时扫描也就停了。桌面小组件由 macOS 安排刷新，所以刚关掉一个项目，桌面上可能还看得到它。想知道端口现在空出来没有，点一下小组件就能打开实时面板。

这只猫常驻菜单栏要占多少内存？[0.2.0 版的实测记录](https://github.com/saoci/PortCat/blob/main/docs/performance.md)里有同一台 Apple 芯片 Mac 上的两次读数。只加载菜单栏图标、还没打开过面板时，主进程占用 7.88 MiB。另一次正常启动并展开面板时，占用 18.27 MiB。两次都没算系统单独运行的小组件进程。

## 在自己的 Mac 上试试

PortCat 支持 macOS 13 及以上版本。按[中文说明](https://github.com/saoci/PortCat/blob/main/README.zh-CN.md)准备好 Rust 1.88+ 和 Apple 命令行工具（含 Swift 和 macOS 14 或更高版本的 SDK），就可以从源码编译。

```sh
git clone https://github.com/saoci/PortCat
cd PortCat
make app
open dist/PortCat.app
```

只想在终端里查一眼，也可以在编译后直接运行 `./dist/portcat info 3000`。如果看到的正是准备启动的那个项目，这次就用不着 3001 了。

:github=[用 Mac 菜单栏和命令行查找本地开发服务。](https://github.com/saoci/PortCat)
