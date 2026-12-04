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
    // Mailboxes are not case-sensitive in practice, and stray spaces don't matter.
    const mailbox = r.email.trim().toLowerCase();
    if (seen.has(mailbox)) continue;
    seen.add(mailbox);
    unique.push(r);
  }
  return unique;
}
