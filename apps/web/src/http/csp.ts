/**
 * The Content-Security-Policy for one request.
 *
 * Scripts are nonce-bound and `strict-dynamic`: Next stamps the same nonce on
 * its bootstrap scripts and the root layout stamps it on the theme bootstrap.
 * Styles keep `'unsafe-inline'` because React sets style attributes in the
 * global error document and Next's own runtime writes a few style elements;
 * that is the one deliberate relaxation. `upgrade-insecure-requests` is added
 * only in production so a local HTTP server still works.
 */
export function contentSecurityPolicy(nonce: string, production: boolean): string {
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
  if (production) directives.push("upgrade-insecure-requests");
  return directives.join("; ");
}
