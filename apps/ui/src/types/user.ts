export type MeasurementUnit = 'feet' | 'meters';

export interface UserPreferences {
  measurementUnit: MeasurementUnit;
}

export interface User {
  id: string;
  email?: string;
  name?: string;
  preferences: UserPreferences;
  onboardingCompleted: boolean;
}

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  measurementUnit: 'feet',
};
