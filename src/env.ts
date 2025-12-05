interface EnvShape {
  DATABASE_URL: string;
  WORKOS_API_KEY: string;
  WORKOS_CLIENT_ID: string;
  WORKOS_WEBHOOK_SECRET: string;
  WORKOS_COOKIE_PASSWORD: string;
  WORKOS_REDIRECT_URI: string;
  WORKOS_LOGOUT_REDIRECT: string;
  FLEET_APP_BASE_URL: string;
  HARDWARE_API_TOKEN: string;
  PORT: number;
}

const requiredStrings = [
  "DATABASE_URL",
  "WORKOS_API_KEY",
  "WORKOS_CLIENT_ID",
  "WORKOS_WEBHOOK_SECRET",
  "WORKOS_COOKIE_PASSWORD",
  "WORKOS_REDIRECT_URI",
  "WORKOS_LOGOUT_REDIRECT",
  "FLEET_APP_BASE_URL",
  "HARDWARE_API_TOKEN",
] as const;

type RequiredStringKey = (typeof requiredStrings)[number];

function mustGet(key: RequiredStringKey): string {
  const value = Bun.env[key];
  if (value) {
    return value;
  }

  if (Bun.env.NODE_ENV === "test" && key === "HARDWARE_API_TOKEN") {
    return "test-hardware-token";
  }

  throw new Error(`Missing required environment variable: ${key}`);
}

const resolvedStrings = Object.fromEntries(
  requiredStrings.map((key) => [key, mustGet(key)]),
) as Record<RequiredStringKey, string>;

const port = Number(Bun.env.PORT ?? "4000");

if (Number.isNaN(port)) {
  throw new Error("PORT must be a number");
}

export const env: EnvShape = {
  DATABASE_URL: resolvedStrings.DATABASE_URL,
  WORKOS_API_KEY: resolvedStrings.WORKOS_API_KEY,
  WORKOS_CLIENT_ID: resolvedStrings.WORKOS_CLIENT_ID,
  WORKOS_WEBHOOK_SECRET: resolvedStrings.WORKOS_WEBHOOK_SECRET,
  WORKOS_COOKIE_PASSWORD: resolvedStrings.WORKOS_COOKIE_PASSWORD,
  WORKOS_REDIRECT_URI: resolvedStrings.WORKOS_REDIRECT_URI,
  WORKOS_LOGOUT_REDIRECT: resolvedStrings.WORKOS_LOGOUT_REDIRECT,
  FLEET_APP_BASE_URL: resolvedStrings.FLEET_APP_BASE_URL,
  HARDWARE_API_TOKEN: resolvedStrings.HARDWARE_API_TOKEN,
  PORT: port,
} as const;
