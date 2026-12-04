export interface Recipient {
  /** Where the email goes. */
  email: string;
  name: string;
}

export interface Message {
  to: string;
  subject: string;
  body: string;
}

export interface Transport {
  /** Send one message. Throws if the mail server rejects it or is unavailable. */
  send(message: Message): Promise<void>;
}
