const SESSION_COOKIE_NAME = "sb.workos.session";
const WEEK_IN_SECONDS = 60 * 60 * 24 * 7;
const BASE_COOKIE_FLAGS = [
  "Path=/",
  "HttpOnly",
  "SameSite=Lax",
  Bun.env.NODE_ENV === "production" ? "Secure" : null,
]
  .filter((flag): flag is string => Boolean(flag))
  .join("; ");

function appendDomain(domain?: string) {
  return domain ? `; Domain=${domain}` : "";
}

export function serializeSessionCookie(value: string, domain?: string) {
  return `${SESSION_COOKIE_NAME}=${value}; Max-Age=${String(WEEK_IN_SECONDS)}; ${BASE_COOKIE_FLAGS}${appendDomain(domain)}`;
}

export function serializeEmptySessionCookie(domain?: string) {
  return `${SESSION_COOKIE_NAME}=deleted; Max-Age=0; ${BASE_COOKIE_FLAGS}${appendDomain(domain)}`;
}

export function readSessionCookie(headerValue: string | null): string | null {
  if (!headerValue) {
    return null;
  }

  const cookies = headerValue.split(/;\s*/);
  for (const cookie of cookies) {
    const [rawName, ...rest] = cookie.split("=");
    if (rawName?.trim() === SESSION_COOKIE_NAME) {
      return rest.join("=");
    }
  }

  return null;
}
