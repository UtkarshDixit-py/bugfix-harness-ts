import type { Message, Transport } from "./types.ts";

/** A fake mail server for tests. It can be told to fail its first few sends. */
export class FakeTransport implements Transport {
  readonly delivered: Message[] = [];
  private failuresLeft: number;

  constructor(failFirst = 0) {
    this.failuresLeft = failFirst;
  }

  async send(message: Message): Promise<void> {
    if (this.failuresLeft > 0) {
      this.failuresLeft -= 1;
      throw new Error("server busy");
    }
    this.delivered.push(message);
  }
}
