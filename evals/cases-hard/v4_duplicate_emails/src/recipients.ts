import type { Recipient } from "./types.ts";

/**
 * Remove repeated recipients so nobody is emailed twice. Two entries are the
 * same person when they would reach the same mailbox. The first entry wins and
 * the original order is kept.
 */
export function dedupeRecipients(recipients: Recipient[]): Recipient[] {
  const seen = new Set<string>();
  const unique: Recipient[] = [];
  for (const r of recipients) {
    if (seen.has(r.email)) continue;
    seen.add(r.email);
    unique.push(r);
  }
  return unique;
}
