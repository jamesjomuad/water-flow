import AsyncStorage from '@react-native-async-storage/async-storage';

export const ONBOARDING_COMPLETED_STORAGE_KEY = 'waterflow.onboarding-completed.v1';

export const onboardingStorage = {
  async loadCompleted() {
    const stored = await AsyncStorage.getItem(ONBOARDING_COMPLETED_STORAGE_KEY);
    if (stored === null) return null;
    if (stored === 'true') return true;
    if (stored === 'false') return false;
    throw new Error('Saved onboarding status is invalid.');
  },

  saveCompleted(completed) {
    return AsyncStorage.setItem(
      ONBOARDING_COMPLETED_STORAGE_KEY,
      completed ? 'true' : 'false'
    );
  },
};
