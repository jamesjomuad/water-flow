import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCSSVariable } from 'uniwind';
import { Badge, Text } from 'panelui-native';
import { Droplets } from 'lucide-react-native';
import { TankCard } from '../../src/components/dashboard/TankCard';
import { PumpStatusCard } from '../../src/components/dashboard/PumpStatusCard';
import { SystemOverviewCard } from '../../src/components/dashboard/SystemOverviewCard';
import { RecentActivityCard } from '../../src/components/dashboard/RecentActivityCard';
import { SimulationControls } from '../../src/components/dashboard/SimulationControls';

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const infoColor = useCSSVariable('--color-info');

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
      <View className="flex-row items-center gap-3">
        <View className="rounded-2xl bg-info-subtle p-3">
          <Droplets size={22} color={infoColor} />
        </View>
        <View className="flex-1">
          <Text size="xs" muted className="uppercase tracking-wider">
            WaterFlow
          </Text>
          <Text size="3xl" weight="bold">
            Dashboard
          </Text>
        </View>
        <Badge variant="info">Simulation</Badge>
      </View>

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
