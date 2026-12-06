import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';
import { getPhotography } from '../../data/photography';

export const getStaticPaths = (async () => {
  const { photos } = await getPhotography();
  return photos.map(({ id, file }) => ({ params: { id }, props: { file } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const { data } = await sharp(props.file)
    .autoOrient()
    .resize({ width: 800, height: 1100, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toUint8Array();

  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
};
