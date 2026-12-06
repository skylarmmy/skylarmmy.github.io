import { createHash } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { importedPhotoFilename, photoFilenameDate, validPhotoDate } from './photo-files.mjs';

const directory = join(process.cwd(), 'public/media/photography');
const startingYears = ['2020', '2021', '2022', '2023', '2024', '2025', '2026'];

type Photo = {
  id: string;
  filename: string;
  group: string;
  date?: string;
  file: string;
  original: string;
  motion?: string;
  width: number;
  height: number;
};

function exifCaptureDate(exif: Buffer | undefined) {
  if (!exif) return;
  // TIFF offsets are relative to the header, after the optional JPEG EXIF marker.
  const tiff = exif.subarray(exif.toString('ascii', 0, 6) === 'Exif\0\0' ? 6 : 0);
  if (tiff.length < 8) return;
  const order = tiff.toString('ascii', 0, 2);
  if (order !== 'II' && order !== 'MM') return;
  const u16 = (offset: number) => order === 'II' ? tiff.readUInt16LE(offset) : tiff.readUInt16BE(offset);
  const u32 = (offset: number) => order === 'II' ? tiff.readUInt32LE(offset) : tiff.readUInt32BE(offset);
  if (u16(2) !== 42) return;

  function findTag(directory: number, tag: number) {
    if (directory < 8 || directory + 2 > tiff.length) return;
    const end = directory + 2 + u16(directory) * 12;
    if (end > tiff.length) return;
    for (let entry = directory + 2; entry < end; entry += 12) {
      if (u16(entry) === tag) return entry;
    }
  }

  const exifDirectory = findTag(u32(4), 0x8769);
  if (exifDirectory === undefined || u16(exifDirectory + 2) !== 4 || u32(exifDirectory + 4) !== 1) return;
  const dateTag = findTag(u32(exifDirectory + 8), 0x9003); // DateTimeOriginal
  if (dateTag === undefined || u16(dateTag + 2) !== 2 || u32(dateTag + 4) !== 20) return;
  const offset = u32(dateTag + 8);
  if (offset + 20 > tiff.length) return;
  const date = tiff.toString('ascii', offset, offset + 20)
    .match(/^\d{4}:\d{2}:\d{2}(?= )/)?.[0];
  return validPhotoDate(date?.replaceAll(':', '-'));
}

function compare(a: string, b: string) {
  return a < b ? -1 : Number(a > b);
}

async function readPhotography() {
  const folders = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const years = new Set(startingYears);
  const photos: Photo[] = [];
  for (const folder of folders) {
    if (!folder.isDirectory() || (folder.name !== 'selfie' && !/^\d{4}$/.test(folder.name))) continue;
    if (folder.name !== 'selfie') years.add(folder.name);
    const files = await readdir(join(directory, folder.name), { withFileTypes: true });
    const motionFiles = new Set(files.filter((entry) => entry.isFile() && entry.name.endsWith('.mp4')).map((entry) => entry.name));
    for (const entry of files) {
      const filename = entry.name;
      if (!entry.isFile() || !/\.jpe?g$/i.test(filename)) continue;

      const file = join(directory, folder.name, filename);
      const original = 'media/photography/' + folder.name + '/' + encodeURIComponent(filename);
      const { autoOrient: { width, height }, exif } = await sharp(file).metadata();
      const filenameDate = photoFilenameDate(filename);
      const date = filenameDate ?? exifCaptureDate(exif);
      const motionName = filename.replace(/\.jpg$/, '.mp4');
      const motion = importedPhotoFilename.test(filename) && motionFiles.has(motionName)
        ? `media/photography/${folder.name}/${motionName}`
        : undefined;

      photos.push({
        id: createHash('sha256').update(original).digest('hex').slice(0, 24),
        filename, group: folder.name, date, file, original, motion, width, height,
      });
    }
  }
  photos.sort((a, b) =>
    Number(a.group === 'selfie') - Number(b.group === 'selfie') ||
    compare(b.group, a.group) ||
    compare(b.date ?? '', a.date ?? '') ||
    compare(b.filename, a.filename) ||
    compare(a.original, b.original),
  );
  return { groups: [...[...years].sort().reverse(), 'selfie'], photos };
}

let buildPhotography: ReturnType<typeof readPhotography> | undefined;
export function getPhotography() {
  if (import.meta.env.DEV) return readPhotography();
  return buildPhotography ??= readPhotography();
}
