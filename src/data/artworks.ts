import { getCollection } from 'astro:content';

export async function publishedArtworks() {
  const works = await getCollection('artworks', ({ data }) => !data.draft);
  return works.sort((a, b) =>
    Number(Boolean(b.data.featured)) - Number(Boolean(a.data.featured)) ||
    (b.data.date ?? b.data.year ?? '').localeCompare(a.data.date ?? a.data.year ?? '') ||
    a.id.localeCompare(b.id)
  );
}
