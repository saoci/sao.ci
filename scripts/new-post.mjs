import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { navigation } from '../src/config.ts'
import { paths } from '../src/utils/urls.ts'

const [, , slug, ...parts] = process.argv
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || Object.hasOwn(navigation, slug)) {
  console.error('用法  pnpm new-post my-post "文章标题"。请使用小写字母、数字和短横线，避开已有页面。')
  process.exit(1)
}
const root = 'src/content/posts'
const dir = join(root, slug)
if (existsSync(dir) || existsSync(dir + '.md')) {
  console.error('同名文章已存在，未覆盖文件。')
  process.exit(1)
}
const now = new Date()
const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
try {
  paths.checkPaths([{ id: slug, data: { date: new Date(today) } }])
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
const title = parts.join(' ').trim() || slug
const file = join(dir, 'index.md')
mkdirSync(dir)
writeFileSync(file, `---
title: ${JSON.stringify(title)}
date: ${today}
description: ""
# cover: ./cover.webp
# coverAlt: 封面图片说明
# comments: false
category: ""
tags: []
draft: true
pinned: false
---

`, { flag: 'wx' })
console.log(`已新建草稿 ${file}，发布前请改为 draft: false。`)
