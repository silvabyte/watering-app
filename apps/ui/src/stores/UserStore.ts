import { makeAutoObservable } from 'mobx';
import type { User, UserPreferences, MeasurementUnit } from '@/types';
import { DEFAULT_USER_PREFERENCES } from '@/types';
import type { RootStore } from './RootStore';

export class UserStore {
  rootStore: RootStore;
  
  user: User | null = null;

  constructor(rootStore: RootStore) {
    this.rootStore = rootStore;
    makeAutoObservable(this, { rootStore: false });
  }

  get isOnboarded(): boolean {
    return this.user?.onboardingCompleted ?? false;
  }

  get preferences(): UserPreferences {
    return this.user?.preferences ?? DEFAULT_USER_PREFERENCES;
  }

  get measurementUnit(): MeasurementUnit {
    return this.preferences.measurementUnit;
  }

  initAnonymousUser(): void {
    if (!this.user) {
      this.user = {
        id: crypto.randomUUID(),
        preferences: { ...DEFAULT_USER_PREFERENCES },
        onboardingCompleted: false,
      };
    }
  }

  setMeasurementUnit(unit: MeasurementUnit): void {
    if (this.user) {
      this.user.preferences.measurementUnit = unit;
    }
  }

  completeOnboarding(): void {
    if (this.user) {
      this.user.onboardingCompleted = true;
    }
  }

  // Serialization for persistence
  toJSON(): object {
    return {
      user: this.user,
    };
  }

  fromJSON(data: { user?: User }): void {
    if (data.user) {
      this.user = data.user;
    }
  }
}
