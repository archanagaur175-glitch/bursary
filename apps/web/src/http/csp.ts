/**
 * The Content-Security-Policy for one request.
 *
 * Scripts are nonce-bound and `strict-dynamic`: Next stamps the same nonce on
 * its bootstrap scripts and the root layout stamps it on the theme bootstrap.
 * Styles keep `'unsafe-inline'` because React sets style attributes in the
 * global error document and Next's own runtime writes a few style elements;
 * that is the one deliberate relaxation. `upgrade-insecure-requests` is added
 * only when the request itself arrived over HTTPS: on an HTTP dev server it
 * makes WebKit request every stylesheet and font over `https://localhost`,
 * which fails and leaves the page unstyled (Chromium exempts a trustworthy
 * origin, WebKit does not).
 */
export function contentSecurityPolicy(nonce: string, secureRequest: boolean): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];
  if (secureRequest) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}

/**
 * Whether the request reached us over HTTPS. A TLS-terminating proxy reports it
 * in `X-Forwarded-Proto`; a direct TLS connection shows it on the URL.
 */
export function isSecureRequest(protocol: string, forwardedProto: string | null): boolean {
  if (protocol === "https:") return true;
  const first = forwardedProto?.split(",")[0]?.trim().toLowerCase();
  return first === "https";
}
