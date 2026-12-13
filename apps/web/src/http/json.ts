/**
 * Shared response shapes for every private API route.
 *
 * A private response must not be cached by a shared proxy, and an error body
 * carries copy the interface can show — never a driver message, which can
 * contain the connection string.
 */
import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store" };

export function jsonOk(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

export const INVALID_BODY = "Some fields need fixing before saving.";
