import { describe, expect, it, vi } from "vitest";

import { consoleMailer, redactEmail, resendMailer, selectMailer, type FetchLike } from "./mailer";

describe("recipient redaction", () => {
  it("keeps the domain and one character of the local part", () => {
    expect(redactEmail("playwright-1@example.org")).toBe("p\u2026@example.org");
    expect(redactEmail("a@example.org")).toBe("*@example.org");
  });

  it("redacts anything that is not a usable address", () => {
    expect(redactEmail("no-at-sign")).toBe("[redacted]");
    expect(redactEmail("@example.org")).toBe("[redacted]");
    expect(redactEmail("user@")).toBe("[redacted]");
  });
});

describe("console transport", () => {
  it("logs one line with a redacted recipient and no body", async () => {
    const log = vi.fn<(line: string) => void>();
    const mailer = consoleMailer(log);

    await mailer.send({
      to: "playwright-1@example.org",
      subject: "1 new match",
      text: "A private note about an award.",
    });

    expect(mailer.kind).toBe("console");
    expect(log).toHaveBeenCalledTimes(1);
    const line = log.mock.calls[0]?.[0] ?? "";
    expect(line).toContain("p\u2026@example.org");
    expect(line).not.toContain("playwright-1");
    expect(line).not.toContain("private note");
  });
});

describe("transport selection", () => {
  it("falls back to the console when either credential is missing", () => {
    expect(selectMailer({}).kind).toBe("console");
    expect(selectMailer({ RESEND_API_KEY: "key" }).kind).toBe("console");
    expect(selectMailer({ MAIL_FROM: "awards@example.org" }).kind).toBe("console");
    expect(selectMailer({ RESEND_API_KEY: "  ", MAIL_FROM: "  " }).kind).toBe("console");
  });

  it("uses Resend when both are configured", () => {
    expect(selectMailer({ RESEND_API_KEY: "re_key", MAIL_FROM: "awards@example.org" }).kind).toBe(
      "resend",
    );
  });
});

describe("Resend transport", () => {
  it("posts the message to the emails endpoint with a bearer key", async () => {
    const calls: Array<{ url: string; init: Parameters<FetchLike>[1] }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return { ok: true, status: 200, json: async () => ({ id: "mail-1" }) };
    };

    const mailer = resendMailer("re_key", "awards@example.org", fetchImpl);
    const sent = await mailer.send({
      to: "applicant@example.org",
      subject: "2 new matches",
      text: "Body",
    });

    expect(sent.id).toBe("mail-1");
    expect(calls).toHaveLength(1);
    const call = calls[0]!;
    expect(call.url).toBe("https://api.resend.com/emails");
    expect(call.init.method).toBe("POST");
    expect(call.init.headers.Authorization).toBe("Bearer re_key");
    expect(JSON.parse(call.init.body)).toEqual({
      from: "awards@example.org",
      to: ["applicant@example.org"],
      subject: "2 new matches",
      text: "Body",
    });
  });

  it("throws with the status and no response body on failure", async () => {
    const fetchImpl: FetchLike = async () => ({
      ok: false,
      status: 422,
      json: async () => ({ message: "internal detail" }),
    });

    await expect(
      resendMailer("re_key", "awards@example.org", fetchImpl).send({
        to: "a@example.org",
        subject: "S",
        text: "T",
      }),
    ).rejects.toThrow("422");
  });

  it("returns no id when the response carries none", async () => {
    const fetchImpl: FetchLike = async () => ({
      ok: true,
      status: 200,
      json: async () => ({}),
    });

    const sent = await resendMailer("re_key", "awards@example.org", fetchImpl).send({
      to: "a@example.org",
      subject: "S",
      text: "T",
    });

    expect(sent.id).toBeNull();
  });
});
