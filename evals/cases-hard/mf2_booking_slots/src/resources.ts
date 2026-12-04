import { UnknownResourceError } from "./errors.ts";

/** The rooms that can be booked. */
export class ResourceRegistry {
  private names = new Set<string>();

  register(name: string): this {
    this.names.add(name);
    return this;
  }

  assertKnown(name: string): void {
    if (!this.names.has(name)) throw new UnknownResourceError(`Unknown resource: ${name}`);
  }

  list(): string[] {
    return [...this.names].sort();
  }
}
