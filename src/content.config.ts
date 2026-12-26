import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: ['*.md', '*/index.md'] }),
  schema: ({ image }) => z.object({
    title: z.string().trim().min(1),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    permalink: z.string().trim().min(1).optional(),
    cover: z.union([z.string().regex(/^[\w-]+$/), image()]).optional(),
    coverAlt: z.string().optional(),
    thumbnail: z.string().regex(/^[\w-]+$/).optional(),
    draft: z.boolean().default(false),
    comments: z.boolean().default(true),
    commentTerm: z.string().trim().min(1).optional(),
    pinned: z.boolean().default(false),
    category: z.string().trim().default(''),
    tags: z.array(z.string().trim().min(1)).default([]),
    description: z.string().optional(),
  }),
})

export const collections = { posts }
