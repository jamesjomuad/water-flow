import { useEffect } from 'react';
import { Redirect } from 'expo-router';
import { Progress, Text } from 'panelui-native';
import { View } from 'react-native';
import { useDeviceStore } from '../src/stores/deviceStore';

export default function EntryRoute() {
  const onboardingCompleted = useDeviceStore((state) => state.onboardingCompleted);
  const onboardingStatusLoaded = useDeviceStore((state) => state.onboardingStatusLoaded);
  const hydrateOnboardingStatus = useDeviceStore((state) => state.hydrateOnboardingStatus);

  useEffect(() => {
    if (!onboardingStatusLoaded) void hydrateOnboardingStatus();
  }, [onboardingStatusLoaded, hydrateOnboardingStatus]);

  if (!onboardingStatusLoaded) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-background px-6">
        <Progress indeterminate label="Checking onboarding status" className="w-full max-w-64" />
        <Text size="sm" muted>
          Preparing WaterFlow…
        </Text>
      </View>
    );
  }

  return <Redirect href={onboardingCompleted ? '/(tabs)' : '/onboarding'} />;
}
