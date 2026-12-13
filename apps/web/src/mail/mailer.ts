/**
 * One mail interface, two transports.
 *
 * A digest is a message, not a vendor: the code that decides what to send must
 * not care whether the bytes reach Resend or a log line. The console transport
 * is the default because the product must run from a fresh clone with no
 * credentials — and it says plainly that nothing was delivered, rather than
 * failing silently or pretending.
 *
 * Resend is called over `fetch`, so no dependency is added. The API key never
 * appears in a message or a log; only an HTTP status does.
 */
export interface MailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
}

export interface Mailer {
  /** Named so the interface can tell the truth about delivery. */
  readonly kind: "console" | "resend";
  send(message: MailMessage): Promise<{ readonly id: string | null }>;
}

export type MailEnvironment = {
  readonly RESEND_API_KEY?: string;
  readonly MAIL_FROM?: string;
};

/**
 * Keeps enough of an address to match a log line to an account, and no more.
 * The local part is the personal half, so all but its first character goes.
 */
export function redactEmail(address: string): string {
  const at = address.lastIndexOf("@");
  if (at <= 0 || at === address.length - 1) return "[redacted]";
  const local = address.slice(0, at);
  const domain = address.slice(at + 1);
  const head = local.length > 1 ? `${local[0]}\u2026` : "*";
  return `${head}@${domain}`;
}

export function consoleMailer(log: (line: string) => void = console.info): Mailer {
  return {
    kind: "console",
    async send(message) {
      // The body is not logged: it can name awards an applicant is tracking.
      log(
        `[mail:console] to=${redactEmail(message.to)} subject=${JSON.stringify(message.subject)}`,
      );
      return { id: null };
    },
  };
}

export type FetchLike = (
  input: string,
  init: {
    readonly method: string;
    readonly headers: Record<string, string>;
    readonly body: string;
  },
) => Promise<{ readonly ok: boolean; readonly status: number; json(): Promise<unknown> }>;

export function resendMailer(apiKey: string, from: string, fetchImpl: FetchLike = fetch): Mailer {
  return {
    kind: "resend",
    async send(message) {
      const response = await fetchImpl("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
        }),
      });

      if (!response.ok) {
        // The status is safe to surface; the body can echo the request.
        throw new Error(`Resend answered ${response.status}`);
      }

      const body: unknown = await response.json();
      const id =
        typeof body === "object" && body !== null && "id" in body
          ? (body as { id?: unknown }).id
          : undefined;

      return { id: typeof id === "string" ? id : null };
    },
  };
}

/**
 * Resend only when both the key and a sender are configured: a key without a
 * verified `from` address cannot deliver, so the honest fallback is the console.
 */
export function selectMailer(
  env: MailEnvironment = {
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    MAIL_FROM: process.env.MAIL_FROM,
  },
): Mailer {
  const key = env.RESEND_API_KEY?.trim();
  const from = env.MAIL_FROM?.trim();
  if (key && from) return resendMailer(key, from);
  return consoleMailer();
}
