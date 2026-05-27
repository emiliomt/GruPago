/**
 * Shared environment helpers for Replit, Railway, and local development.
 */

export function isReplit(): boolean {
  return process.env.REPL_ID !== undefined;
}

/** Public HTTPS origin used for OAuth callbacks, Stripe webhooks, and share links. */
export function getPublicBaseUrl(): string | undefined {
  const baseUrl = process.env.BASE_URL?.trim();
  if (baseUrl) {
    return baseUrl.replace(/\/$/, "");
  }

  const railwayDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
  if (railwayDomain) {
    return `https://${railwayDomain}`;
  }

  const replitDomain = process.env.REPLIT_DOMAINS?.split(",")[0]?.trim();
  if (replitDomain) {
    return `https://${replitDomain}`;
  }

  return undefined;
}

export function getOidcClientId(): string {
  return process.env.OIDC_CLIENT_ID || process.env.REPL_ID || "";
}

export function getOidcIssuerUrl(): string {
  return (
    process.env.OIDC_ISSUER_URL ||
    process.env.ISSUER_URL ||
    "https://replit.com/oidc"
  );
}
