/** A tiny cache that remembers the most recent `limit` results. */
export class RecentCache<V> {
  private store = new Map<string, V>();
  private limit: number;

  constructor(limit = 50) {
    this.limit = limit;
  }

  get(key: string): V | undefined {
    const value = this.store.get(key);
    if (value !== undefined) {
      // Move to the end so it counts as recently used.
      this.store.delete(key);
      this.store.set(key, value);
    }
    return value;
  }

  set(key: string, value: V): void {
    this.store.delete(key);
    this.store.set(key, value);
    if (this.store.size > this.limit) {
      const oldest = this.store.keys().next().value as string;
      this.store.delete(oldest);
    }
  }

  clear(): void {
    this.store.clear();
  }
}
