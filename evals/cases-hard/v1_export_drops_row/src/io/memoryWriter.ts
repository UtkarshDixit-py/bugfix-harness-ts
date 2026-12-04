/** A writer that keeps everything in memory. The real exporter writes to a file. */
export class MemoryWriter {
  private parts: string[] = [];

  write(text: string): void {
    this.parts.push(text);
  }

  toString(): string {
    return this.parts.join("");
  }
}
