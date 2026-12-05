import { getCollection } from 'astro:content';

export async function publishedArtworks() {
  const works = await getCollection('artworks', ({ data }) => !data.draft);
  return works.sort((a, b) =>
    Number(Boolean(b.data.featured)) - Number(Boolean(a.data.featured)) ||
    b.data.date.localeCompare(a.data.date) ||
    a.id.localeCompare(b.id)
  );
}
