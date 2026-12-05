import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categories } from './data/categories';

const image = z.object({
  src: z.string().min(1),
  alt: z.string(),
  caption: z.string().optional(),
});

const artworks = defineCollection({
  loader: glob({ base: './src/content/artworks', pattern: '*.md' }),
  schema: z.object({
    title: z.string().min(1),
    date: z.string().regex(/^\d{4}$/).or(z.iso.date()),
    medium: z.enum(categories.map(({ id }) => id)),
    description: z.string().optional(),
    cover: image.optional(),
    gallery: z.array(image).optional(),
    video: z.object({
      src: z.string().min(1),
      poster: z.string().optional(),
      captions: z.string().optional(),
    }).optional(),
    dimensions: z.string().optional(),
    materials: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    process: z.string().optional(),
    featured: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

export const collections = { artworks };
