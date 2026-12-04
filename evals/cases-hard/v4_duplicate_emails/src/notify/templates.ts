import type { Message, Recipient } from "../types.ts";

export interface Template {
  subject: string;
  /** Use {{name}} where the recipient's name should appear. */
  body: string;
}

export function render(template: Template, recipient: Recipient): Message {
  return {
    to: recipient.email,
    subject: template.subject,
    body: template.body.replaceAll("{{name}}", recipient.name),
  };
}
