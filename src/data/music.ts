import { getCollection, render } from 'astro:content';
import { readdir } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { parseFile } from 'music-metadata';

const supportedExtensions = /\.(m4a|mp3|wav|flac)$/i;
const directory = join(process.cwd(), 'public/media/music');

async function findRecordings(path: string, prefix = ''): Promise<string[]> {
  const entries = await readdir(path, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const recordings: string[] = [];
  for (const entry of entries) {
    const relativePath = prefix + entry.name;
    if (entry.isDirectory()) {
      recordings.push(...await findRecordings(join(path, entry.name), relativePath + '/'));
    } else if (entry.isFile() && supportedExtensions.test(entry.name)) {
      recordings.push(relativePath);
    }
  }
  return recordings;
}

export async function getMusicTracks() {
  const files = (await findRecordings(directory)).sort();
  const notes = new Map((await getCollection('musicNotes')).map((entry) => [entry.data.file, entry]));
  const tracks = [];
  for (const file of files) {
    const metadata = await parseFile(join(directory, file), { duration: true, skipCovers: true }).catch((error) => {
      console.warn(`Could not read metadata for ${file}: ${error.message}`);
    });
    const filename = basename(file, extname(file));
    const note = notes.get(file);
    const Content = note?.body?.trim() ? (await render(note)).Content : undefined;
    const duration = metadata?.format.duration;
    tracks.push({
      src: 'media/music/' + file.split('/').map(encodeURIComponent).join('/'),
      title: metadata?.common.title?.trim() || filename.replace(/[_-]+/g, ' ').trim() || filename,
      duration: duration !== undefined && Number.isFinite(duration) && duration > 0 ? duration : undefined,
      description: note?.data.description,
      Content,
    });
  }
  return tracks;
}
