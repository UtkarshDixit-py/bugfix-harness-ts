import { formatAmount } from "../format/number.ts";
import { formatDate } from "../format/date.ts";
import type { SaleRecord } from "../model/record.ts";
import { escapeField } from "../util/escape.ts";

export const HEADER = "id,customer,amount,date";

/** One CSV line for one record (no trailing newline). */
export function toCsvLine(record: SaleRecord): string {
  return [
    String(record.id),
    escapeField(record.customer),
    formatAmount(record.amount),
    formatDate(record.at),
  ].join(",");
}
