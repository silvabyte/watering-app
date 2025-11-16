import "dotenv/config";

type StepName = "generate" | "migrate";

const [, , modeArg = "full"] = process.argv;

const stepCommands: Record<StepName, { cmd: string[]; label: string }> = {
  generate: {
    label: "Generating SQL from Drizzle schema",
    cmd: ["bunx", "drizzle-kit", "generate"],
  },
  migrate: {
    label: "Applying migrations to Supabase database",
    cmd: ["bunx", "drizzle-kit", "migrate"],
  },
};

const sequences: Record<string, StepName[]> = {
  generate: ["generate"],
  migrate: ["migrate"],
  full: ["generate", "migrate"],
};

if (!process.env.DATABASE_URL) {
  console.error("[drizzle-sync] Missing DATABASE_URL in .env. Copy .env.example first.");
  process.exit(1);
}

let sequence = sequences[modeArg];
if (!sequence) {
  console.warn(`[drizzle-sync] Unknown mode "${modeArg}", defaulting to full sequence`);
  sequence = sequences.full;
}
const selectedSequence = sequence ?? sequences.full;
if (!selectedSequence) {
  throw new Error("[drizzle-sync] Failed to resolve command sequence");
}

async function runStep(step: StepName) {
  const { label, cmd } = stepCommands[step];
  console.log(`\n[drizzle-sync] ${label} (${cmd.join(" ")})`);

  const proc = Bun.spawn({
    cmd,
    stdout: "inherit",
    stderr: "inherit",
    stdin: "inherit",
  });

  const exitCode = await proc.exited;
  if (exitCode !== 0) {
    console.error(`[drizzle-sync] Step "${step}" failed with exit code ${String(exitCode)}`);
    process.exit(exitCode);
  }
}

await selectedSequence.reduce(async (prev, step) => {
  await prev;
  await runStep(step);
}, Promise.resolve());

console.log("\n[drizzle-sync] Schema generation + migration complete.\n");
