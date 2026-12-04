/** Sum a number computed from each element. */
export function sumBy<T>(items: T[], fn: (item: T) => number): number {
  let total = 0;
  for (const item of items) total += fn(item);
  return total;
}
