import { dedupeRecipients } from "../recipients.ts";
import type { Recipient, Transport } from "../types.ts";
import { withRetry } from "./retry.ts";
import { render, type Template } from "./templates.ts";

export interface SendReport {
  sent: number;
  failed: { email: string; error: string }[];
}

/** Email every distinct recipient once, retrying temporary failures. */
export async function sendAll(
  recipients: Recipient[],
  template: Template,
  transport: Transport,
  options: { attempts?: number; wait?: (attempt: number) => Promise<void> } = {},
): Promise<SendReport> {
  const report: SendReport = { sent: 0, failed: [] };
  for (const recipient of dedupeRecipients(recipients)) {
    const message = render(template, recipient);
    try {
      await withRetry(() => transport.send(message), {
        attempts: options.attempts ?? 3,
        wait: options.wait,
      });
      report.sent += 1;
    } catch (err) {
      report.failed.push({ email: recipient.email, error: (err as Error).message });
    }
  }
  return report;
}
