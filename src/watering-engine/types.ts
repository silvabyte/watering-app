export interface PlantSchedule {
  id: string;
  name: string;
  frequencyDays: number;
  waterVolumeMl: number;
  lastWatered: string; // ISO timestamp
}

export interface WateringPlan {
  plantId: string;
  plantName: string;
  nextWatering: string; // ISO timestamp
  volumeMl: number;
  notes: string;
}
