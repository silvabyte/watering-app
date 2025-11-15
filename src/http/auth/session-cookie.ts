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

export function serializeSessionCookie(value: string) {
  return `${SESSION_COOKIE_NAME}=${value}; Max-Age=${String(WEEK_IN_SECONDS)}; ${BASE_COOKIE_FLAGS}`;
}

export function serializeEmptySessionCookie() {
  return `${SESSION_COOKIE_NAME}=deleted; Max-Age=0; ${BASE_COOKIE_FLAGS}`;
}

export function readSessionCookie(headerValue: string | null): string | null {
  if (!headerValue) {
    return null;
  }

  const cookies = headerValue.split(/;\s*/);
  for (const cookie of cookies) {
    const [name, ...rest] = cookie.split("=");
    if (name.trim() === SESSION_COOKIE_NAME) {
      return rest.join("=");
    }
  }

  return null;
}
