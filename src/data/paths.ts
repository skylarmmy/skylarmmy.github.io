export function sitePath(path = '') {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path}`;
}

export function mediaPath(path: string) {
  return /^https:\/\//i.test(path) ? path : sitePath(path.replace(/^\//, ''));
}

export function archivePath(medium: string, slug?: string) {
  const category = `archive/${encodeURIComponent(medium)}/`;
  return sitePath(slug ? `${category}${encodeURIComponent(slug)}/` : category);
}
