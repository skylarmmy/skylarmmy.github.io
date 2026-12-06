export const importedPhotoFilename = /^(?:\d{4}-\d{2}-\d{2}-)?import-([a-f0-9]{64})\.jpg$/;

/** @param {string | undefined} date */
export function validPhotoDate(date) {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return;
  const parsed = new Date(date + 'T00:00:00Z');
  if (Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date) return date;
}

/** @param {string} filename */
export function photoFilenameDate(filename) {
  return validPhotoDate(filename.match(/^\d{4}-\d{2}-\d{2}(?=[-. _])/)?.[0]);
}
