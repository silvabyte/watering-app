import { appConfig, defaultPlantSchedules } from "../config";
import type { PlantSchedule, WateringPlan } from "../types";

const MS_PER_DAY = 86_400_000;

const nextDateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: appConfig.timezone,
});

export function createWateringPlan(
  plants: PlantSchedule[] = defaultPlantSchedules,
  now: Date = new Date(),
  bufferDays: number = appConfig.bufferDays,
): WateringPlan[] {
  return plants.map((plant) => {
    const nextWateringDate = calculateNextWateringDate(plant, now, bufferDays);
    return {
      plantId: plant.id,
      plantName: plant.name,
      nextWatering: nextWateringDate.toISOString(),
      volumeMl: plant.waterVolumeMl,
      notes: buildNotes(plant, nextWateringDate, bufferDays),
    };
  });
}

function calculateNextWateringDate(plant: PlantSchedule, now: Date, bufferDays: number): Date {
  if (plant.frequencyDays <= 0) {
    throw new Error(`frequencyDays must be greater than 0 for plant ${plant.name}`);
  }

  const lastWatered = new Date(plant.lastWatered);
  let candidate = new Date(lastWatered.getTime() + plant.frequencyDays * MS_PER_DAY);

  while (candidate.getTime() <= now.getTime()) {
    candidate = new Date(candidate.getTime() + plant.frequencyDays * MS_PER_DAY);
  }

  if (bufferDays > 0) {
    candidate = new Date(candidate.getTime() + bufferDays * MS_PER_DAY);
  }

  return candidate;
}

function buildNotes(plant: PlantSchedule, nextWatering: Date, bufferDays: number): string {
  const formattedDate = nextDateFormatter.format(nextWatering);
  const volumeText = plant.waterVolumeMl.toString();
  const bufferText = bufferDays > 0 ? ` (+${bufferDays.toString()} day buffer)` : "";
  return `${plant.name} gets ${volumeText} mL of water on ${formattedDate}${bufferText}.`;
}

if (import.meta.main) {
  const schedule = createWateringPlan();
  console.log("Next watering plan:");
  console.table(
    schedule.map((entry) => ({
      plant: entry.plantName,
      nextWatering: entry.nextWatering,
      volumeMl: entry.volumeMl,
    })),
  );
}
