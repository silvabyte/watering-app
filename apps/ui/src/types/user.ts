export type MeasurementUnit = "feet" | "meters";

export type UserPreferences = {
  measurementUnit: MeasurementUnit;
};

export type User = {
  id: string;
  email?: string;
  name?: string;
  preferences: UserPreferences;
  onboardingCompleted: boolean;
};

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  measurementUnit: "feet",
};
