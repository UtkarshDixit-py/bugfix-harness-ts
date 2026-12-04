/** Return unique items in first-seen order. */
export function uniquePreserveOrder<T>(items: T[]): T[] {
  return items.filter((item, index) => items.lastIndexOf(item) === index);
}
