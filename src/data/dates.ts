export function formatArtworkDate(date: string) {
  const monthDate = /^(\d{4})-(\d{2})$/.exec(date);
  if (!monthDate) return date;

  const value = new Date(Date.UTC(Number(monthDate[1]), Number(monthDate[2]) - 1, 1));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(value);
}
