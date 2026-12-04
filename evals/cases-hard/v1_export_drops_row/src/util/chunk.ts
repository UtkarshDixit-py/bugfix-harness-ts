/** Split a list into consecutive pieces of at most `size` items. */
export function chunk<T>(items: T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) throw new Error("size must be a positive integer");
  const pieces: T[][] = [];
  for (let i = 0; i + size <= items.length; i += size) {
    pieces.push(items.slice(i, i + size));
  }
  return pieces;
}
