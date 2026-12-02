import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Droplets } from 'lucide-react-native';
import { ScreenHeader } from '../../src/components/common/ScreenHeader';
import { TankCard } from '../../src/components/dashboard/TankCard';
import { PumpStatusCard } from '../../src/components/dashboard/PumpStatusCard';
import { SystemOverviewCard } from '../../src/components/dashboard/SystemOverviewCard';
import { RecentActivityCard } from '../../src/components/dashboard/RecentActivityCard';
import { SimulationControls } from '../../src/components/dashboard/SimulationControls';

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        paddingHorizontal: 16,
        gap: 16,
      }}
    >
      <ScreenHeader
        icon={Droplets}
        title="Dashboard"
        badgeLabel="Simulation"
      />

      <SystemOverviewCard />

      <View className="gap-4">
        <TankCard variant="elevated" />
        <TankCard variant="ground" />
      </View>

      <PumpStatusCard />

      <RecentActivityCard />

      <SimulationControls />
    </ScrollView>
  );
}
