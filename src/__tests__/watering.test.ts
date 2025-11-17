import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createWateringPlan } from "../watering-engine/index";
import type { PlantSchedule } from "../watering-engine/types";

const fixedNow = new Date("2025-11-14T12:00:00.000Z");

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(fixedNow);
});

afterAll(() => {
  vi.useRealTimers();
});

describe("createWateringPlan", () => {
  it("calculates the next watering date in the future", () => {
    const plants: PlantSchedule[] = [
      {
        id: "basil",
        name: "Basil",
        frequencyDays: 2,
        waterVolumeMl: 120,
        lastWatered: "2025-11-13T12:00:00.000Z",
      },
    ];

    const plan = createWateringPlan(plants, fixedNow, 0);
    expect(plan).toHaveLength(1);
    const entry = plan.at(0);
    expect(entry).toBeDefined();
    if (!entry) {
      throw new Error("Expected a watering plan entry");
    }
    expect(new Date(entry.nextWatering).getTime()).toBeGreaterThan(fixedNow.getTime());
    expect(entry.volumeMl).toBe(120);
  });

  it("applies the configured buffer days", () => {
    const plants: PlantSchedule[] = [
      {
        id: "fern",
        name: "Fern",
        frequencyDays: 3,
        waterVolumeMl: 100,
        lastWatered: "2025-11-10T12:00:00.000Z",
      },
    ];

    const plan = createWateringPlan(plants, fixedNow, 2);
    const entry = plan.at(0);
    expect(entry).toBeDefined();
    if (!entry) {
      throw new Error("Expected a watering plan entry");
    }
    const nextDate = new Date(entry.nextWatering);

    const expected = new Date("2025-11-16T12:00:00.000Z");
    expected.setUTCDate(expected.getUTCDate() + 2);

    expect(nextDate.toISOString()).toBe(expected.toISOString());
    expect(entry.notes).toContain("+2 day buffer");
  });
});
