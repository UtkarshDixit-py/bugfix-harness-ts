import type { SaleRecord } from "../model/record.ts";
import { chunk } from "../util/chunk.ts";
import { HEADER, toCsvLine } from "./csv.ts";

export interface Writer {
  write(text: string): void;
}

/**
 * Write the header, then every record, in batches of `batchSize` so a huge
 * export does not need one giant string. Returns how many rows were written.
 */
export function exportInBatches(records: SaleRecord[], batchSize: number, out: Writer): number {
  out.write(`${HEADER}\n`);
  let rows = 0;
  for (const batch of chunk(records, batchSize)) {
    out.write(batch.map(toCsvLine).join("\n") + "\n");
    rows += batch.length;
  }
  return rows;
}
