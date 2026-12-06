import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { link, mkdir, mkdtemp, readdir, realpath, rm, rmdir } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { importedPhotoFilename, photoFilenameDate, validPhotoDate } from '../src/data/photo-files.mjs';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = join(root, 'public');
const destination = join(publicDir, 'media', 'photography');
const cache = join(root, '.astro');
const lock = join(cache, 'photo-import.lock');
const imageExtensions = new Set(['.jpg', '.jpeg', '.heic', '.heif']);
const motionExtensions = new Set(['.mov', '.mp4']);
const exiftool = process.env.PHOTO_EXIFTOOL || 'exiftool';

async function readDirectory(directory) {
  try {
    return await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

async function discover(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await discover(file));
    if (!entry.isFile()) continue;
    const ext = extname(file).toLowerCase();
    if (imageExtensions.has(ext) || motionExtensions.has(ext)) files.push(file);
  }
  return files;
}

async function digest(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

function pairKey(file) {
  return join(dirname(file), basename(file, extname(file)).normalize('NFC').toLowerCase());
}

async function inventory(files, report) {
  const media = new Map();
  // Batch metadata reads to avoid starting ExifTool once per file or exceeding argument limits.
  for (let offset = 0; offset < files.length; offset += 40) {
    const paths = files.slice(offset, offset + 40);
    const { stdout } = await run(exiftool, [
      '-j', '-G1', '-s', '-ContentIdentifier', '-DateTimeOriginal', '-OffsetTimeOriginal',
      '-CreationDate', '-FileType', '-Error', ...paths,
    ]).catch((error) => {
      if (error.code === 1 && error.stdout?.trim().startsWith('[')) return error;
      throw error;
    });
    const records = new Map(JSON.parse(stdout).map((record) => [record.SourceFile, record]));
    for (const file of paths) {
      try {
        const tags = records.get(file);
        if (!tags?.['File:FileType'] || tags['ExifTool:Error']) {
          throw new Error(tags?.['ExifTool:Error'] || 'Unreadable media metadata');
        }
        const ext = extname(file).toLowerCase();
        const kind = imageExtensions.has(ext) ? 'image' : 'motion';
        const hash = await digest(file);
        const key = kind + ':' + hash;
        const previous = media.get(key);
        if (previous) {
          previous.keys.add(pairKey(file));
          console.log(`Duplicate source: ${basename(file)}`);
          continue;
        }
        const identifier = tags['Apple:ContentIdentifier'] ?? tags['Keys:ContentIdentifier'] ?? tags['UserData:ContentIdentifier'];
        const capture = tags['ExifIFD:DateTimeOriginal'] ?? tags['XMP-exif:DateTimeOriginal']
          ?? tags['Keys:CreationDate'] ?? tags['UserData:DateTimeOriginal'];
        media.set(key, {
          file, kind, ext, hash, keys: new Set([pairKey(file)]),
          identifier: typeof identifier === 'string' ? identifier.trim().toLowerCase() : '',
          capture, offset: tags['ExifIFD:OffsetTimeOriginal'],
        });
      } catch (error) {
        report(file, error);
      }
    }
  }
  return [...media.values()];
}

function indexBy(entries, keysFor) {
  const index = new Map();
  for (const entry of entries) {
    for (const key of keysFor(entry)) {
      if (!index.has(key)) index.set(key, []);
      index.get(key).push(entry);
    }
  }
  return index;
}

function findPairs(images, motions) {
  const pairs = new Map();
  const used = new Set();

  for (const keysFor of [
    (entry) => entry.identifier ? [entry.identifier] : [],
    (entry) => entry.keys,
    (entry) => [...entry.keys].map((key) => basename(key)),
  ]) {
    const stillIndex = indexBy(images.filter((image) => !pairs.has(image)), keysFor);
    const motionIndex = indexBy(motions.filter((motion) => !used.has(motion)), keysFor);
    function candidates(entry, index) {
      const matches = new Set();
      for (const key of keysFor(entry)) {
        for (const match of index.get(key) ?? []) {
          if (!entry.identifier || !match.identifier || entry.identifier === match.identifier) matches.add(match);
        }
      }
      return [...matches];
    }
    for (const image of images) {
      if (pairs.has(image)) continue;
      const [motion, other] = candidates(image, motionIndex);
      if (!motion || other || used.has(motion)) continue;
      const [still, alternative] = candidates(motion, stillIndex);
      if (still !== image || alternative) continue;
      pairs.set(image, motion);
      used.add(motion);
    }
  }
  return { pairs, used };
}

function captureMetadata(source) {
  const match = typeof source?.capture === 'string' &&
    source.capture.match(/^(\d{4}):(\d{2}):(\d{2}) ((?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d)(?:\.\d+)?(?:([+-]\d{2}:\d{2})|Z)?$/);
  if (!match) return {};
  const [, year, month, day, time, embeddedOffset] = match;
  const date = validPhotoDate(`${year}-${month}-${day}`);
  if (!date) return {};
  const offset = source.offset ?? embeddedOffset ?? (source.capture.endsWith('Z') ? '+00:00' : undefined);
  return {
    date,
    exif: {
      DateTimeOriginal: `${year}:${month}:${day} ${time}`,
      ...(/^[+-]\d{2}:\d{2}$/.test(offset) ? { OffsetTimeOriginal: offset } : {}),
    },
  };
}

async function convertStill(source, file, scratch, capture) {
  const write = (input) => {
    const image = sharp(input).autoOrient().jpeg({ quality: 95, chromaSubsampling: '4:4:4' });
    return (capture.exif ? image.withExif({ IFD2: capture.exif }) : image).toFile(file);
  };
  try {
    await write(source.file);
  } catch (error) {
    if (source.ext !== '.heic' && source.ext !== '.heif') throw error;
    const decoded = join(scratch, `decoded-${source.hash}.png`);
    try {
      if (process.platform === 'darwin') {
        await run('sips', ['-s', 'format', 'png', source.file, '--out', decoded]);
      } else {
        await run('heif-convert', [source.file, decoded]);
      }
    } catch {
      await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', source.file, '-frames:v', '1', decoded]);
    }
    await write(decoded);
  }
}

async function convertMotion(source, file) {
  await run('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', source.file,
    '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '-1', '-map_metadata:s', '-1', '-map_chapters', '-1',
    '-vf', 'pad=ceil(iw/2)*2:ceil(ih/2)*2',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', file,
  ]);
}

async function installedStills() {
  const installed = new Map();
  for (const year of await readDirectory(destination)) {
    if (!year.isDirectory() || !/^\d{4}$/.test(year.name)) continue;
    const folder = join(destination, year.name);
    for (const file of await readDirectory(folder)) {
      const match = file.isFile() && file.name.match(importedPhotoFilename);
      if (match) installed.set(match[1], join(folder, file.name));
    }
  }
  return installed;
}

async function exists(file) {
  return realpath(file).then(() => true, (error) => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
}

function inside(parent, file) {
  const path = relative(parent, file);
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep);
}

async function main() {
  const input = resolve(process.argv[2] ?? join(root, 'photo-import'));
  if (!await exists(input)) {
    console.log(`No import folder at ${input}. Create it and add your originals, or pass a source folder.`);
    return;
  }
  const source = await realpath(input);
  const publicPath = await realpath(publicDir);
  if (inside(publicPath, source) || inside(source, publicPath)) {
    throw new Error('Choose an import folder outside public/ that does not contain public/.');
  }
  const files = (await discover(source)).sort();
  if (!files.length) {
    console.log('No supported media found.');
    return;
  }

  await mkdir(cache, { recursive: true });
  await mkdir(lock).catch((error) => {
    if (error.code === 'EEXIST') throw new Error(`Another photo import holds ${lock}`);
    throw error;
  });
  let scratch;
  try {
    scratch = await mkdtemp(join(cache, 'photo-import-'));
    let failures = 0;
    let warnings = 0;
    const report = (file, error) => {
      failures++;
      console.error(`Failed ${relative(source, file)}: ${error.stderr?.trim() || error.message}`);
    };
    const warn = (file, message) => {
      warnings++;
      console.warn(`${relative(source, file)}: ${message}`);
    };
    const media = await inventory(files, report);
    const images = media.filter(({ kind }) => kind === 'image');
    const motions = media.filter(({ kind }) => kind === 'motion');
    const { pairs, used } = findPairs(images, motions);
    const installed = await installedStills();

    for (const image of images) {
      const motion = pairs.get(image);
      const stillCapture = captureMetadata(image);
      const capture = stillCapture.date ? stillCapture : captureMetadata(motion);
      const namedDate = photoFilenameDate(basename(image.file));
      const folderYear = dirname(image.file).split(sep).reverse().find((part) => /^\d{4}$/.test(part));
      const year = (namedDate ?? capture.date)?.slice(0, 4) ?? folderYear;
      const key = image.identifier
        ? createHash('sha256').update('live:' + image.identifier).digest('hex')
        : image.hash;

      try {
        let still = installed.get(key);
        if (!still) {
          if (!year) throw new Error('No shooting date. Place this original in a four-digit year folder and retry.');
          const folder = join(destination, year);
          const filename = `${namedDate ? namedDate + '-' : ''}import-${key}.jpg`;
          still = join(folder, filename);
          const staging = join(scratch, `still-${image.hash}.jpg`);
          await convertStill(image, staging, scratch, capture);
          await mkdir(folder, { recursive: true });
          await link(staging, still);
          installed.set(key, still);
          console.log(`Imported still: ${relative(source, image.file)}`);
        } else {
          console.log(`Already imported: ${relative(source, image.file)}`);
        }

        const video = still.replace(/\.jpg$/, '.mp4');
        if (await exists(video)) continue;
        if (motion) {
          const staging = join(scratch, `motion-${motion.hash}.mp4`);
          try {
            await convertMotion(motion, staging);
            await link(staging, video);
            console.log(`Paired motion: ${relative(source, motion.file)}`);
          } catch (error) {
            report(motion.file, error);
          }
        } else if (image.identifier) {
          warn(image.file, 'No unique matching motion component. Imported the still only.');
        }
      } catch (error) {
        report(image.file, error);
      }
    }
    for (const motion of motions) {
      if (!used.has(motion)) warn(motion.file, 'No unique matching still component. Kept the original for a later import.');
    }

    console.log(`Photo import finished with ${warnings} warning(s) and ${failures} failure(s).`);
    if (failures) process.exitCode = 1;
  } finally {
    if (scratch) await rm(scratch, { recursive: true, force: true });
    await rmdir(lock);
  }
}

try {
  await main();
} catch (error) {
  if (error.code === 'ENOENT' && error.path === exiftool) {
    console.error('ExifTool is required. Install it and rerun npm run import:photos.');
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
}
