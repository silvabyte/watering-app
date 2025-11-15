interface EnvShape {
  DATABASE_URL: string;
  WORKOS_API_KEY: string;
  WORKOS_WEBHOOK_SECRET: string;
  PORT: number;
}

const requiredStrings = ["DATABASE_URL", "WORKOS_API_KEY", "WORKOS_WEBHOOK_SECRET"] as const;

function mustGet(key: (typeof requiredStrings)[number]): string {
  const value = Bun.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

const resolvedStrings = requiredStrings.reduce<Record<string, string>>((acc, key) => {
  acc[key] = mustGet(key);
  return acc;
}, {});

const port = Number(Bun.env.PORT ?? "4000");

if (Number.isNaN(port)) {
  throw new Error("PORT must be a number");
}

export const env: EnvShape = {
  DATABASE_URL: resolvedStrings.DATABASE_URL,
  WORKOS_API_KEY: resolvedStrings.WORKOS_API_KEY,
  WORKOS_WEBHOOK_SECRET: resolvedStrings.WORKOS_WEBHOOK_SECRET,
  PORT: port,
} as const;
