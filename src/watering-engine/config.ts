import type { PlantSchedule } from "./types";

const fallbackEnv =
  typeof globalThis.process !== "undefined"
    ? ((globalThis.process.env as Record<string, string | undefined> | undefined) ?? {})
    : {};

const runtimeEnv = typeof Bun !== "undefined" ? Bun.env : fallbackEnv;

const defaultTimezone = runtimeEnv.APP_TIMEZONE ?? "UTC";
const parsedBufferDays = Number(runtimeEnv.BUFFER_DAYS ?? 0);
const bufferDays = Number.isFinite(parsedBufferDays) ? parsedBufferDays : 0;

export const appConfig = {
  timezone: defaultTimezone,
  bufferDays,
};

export const defaultPlantSchedules: PlantSchedule[] = [
  {
    id: "basil",
    name: "Genovese Basil",
    frequencyDays: 2,
    waterVolumeMl: 150,
    lastWatered: "2025-11-10T09:00:00.000Z",
  },
  {
    id: "snake-plant",
    name: "Snake Plant",
    frequencyDays: 10,
    waterVolumeMl: 200,
    lastWatered: "2025-11-05T08:30:00.000Z",
  },
  {
    id: "pothos",
    name: "Golden Pothos",
    frequencyDays: 5,
    waterVolumeMl: 120,
    lastWatered: "2025-11-09T20:15:00.000Z",
  },
];
