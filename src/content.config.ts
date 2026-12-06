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
    date: z.string()
      .regex(/^\d{4}$/)
      .or(z.string().regex(/^\d{4}-(0?[1-9]|1[0-2])$/).transform((date) => {
        const [year, month] = date.split('-');
        return `${year}-${month.padStart(2, '0')}`;
      }))
      .or(z.iso.date())
      .optional(),
    year: z.union([z.string().regex(/^\d{4}$/), z.number().int().min(1000).max(9999)])
      .transform(String)
      .optional(),
    medium: z.enum(categories.map(({ id }) => id)),
    writingKind: z.enum(['poem', 'essay']).optional(),
    preview: z.string().optional(),
    layout: z.enum(['summer-theatre', 'centered-poem']).optional(),
    inline: z.boolean().optional(),
    location: z.string().trim().optional(),
    description: z.string().trim().optional(),
    cover: image.optional(),
    gallery: z.array(image).optional(),
    video: z.object({
      src: z.string().min(1),
      poster: z.string().optional(),
      captions: z.string().optional(),
    }).optional(),
    dimensions: z.string().trim().optional(),
    materials: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
    process: z.string().optional(),
    featured: z.boolean().optional(),
    draft: z.boolean().optional(),
  }),
});

const musicNotes = defineCollection({
  loader: glob({ base: './src/content/music', pattern: '*.md' }),
  schema: z.object({
    file: z.string().min(1),
    description: z.string().trim().optional(),
  }),
});

export const collections = { artworks, musicNotes };
