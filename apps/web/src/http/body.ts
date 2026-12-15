/**
 * Reads a JSON request body within a fixed budget.
 *
 * Route handlers are public endpoints: an oversized or malformed body must be
 * refused before it is parsed into memory or handed to a contract.
 */
import type { NextResponse } from "next/server";

import { INVALID_BODY, jsonError, TOO_LARGE } from "./json";

export const MAX_JSON_BYTES = 16_384;

export type ReadJson =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly response: NextResponse };

export async function readJson(
  request: Request,
  maxBytes = MAX_JSON_BYTES,
): Promise<ReadJson> {
  const declared = request.headers.get("content-length");
  if (declared !== null) {
    const size = Number(declared);
    if (!Number.isFinite(size) || size < 0 || size > maxBytes) {
      return { ok: false, response: jsonError(TOO_LARGE, 413) };
    }
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, response: jsonError(INVALID_BODY, 400) };
  }

  if (new TextEncoder().encode(text).byteLength > maxBytes) {
    return { ok: false, response: jsonError(TOO_LARGE, 413) };
  }

  try {
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, response: jsonError(INVALID_BODY, 400) };
  }
}
