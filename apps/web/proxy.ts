import { NextResponse, type NextRequest } from "next/server";

import { contentSecurityPolicy, isSecureRequest } from "@/src/http/csp";

/**
 * Issues a fresh CSP nonce per document request.
 *
 * The nonce travels on a request header so the root layout can stamp it on the
 * inline theme bootstrap, and Next reads the same policy header to stamp its
 * own bootstrap scripts. The policy is returned on the response as well so the
 * browser enforces it. Static assets and metadata routes skip the proxy.
 */
export function proxy(request: NextRequest) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const secure = isSecureRequest(
    request.nextUrl.protocol,
    request.headers.get("x-forwarded-proto"),
  );
  const policy = contentSecurityPolicy(nonce, secure);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", policy);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("content-security-policy", policy);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icon.svg|.*opengraph-image).*)",
  ],
};
