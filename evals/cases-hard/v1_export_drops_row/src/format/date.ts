/** "2026-03-04T17:45:00Z" -> "2026-03-04" (always the UTC calendar date). */
export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new Error(`bad date: ${iso}`);
  return d.toISOString().slice(0, 10);
}
