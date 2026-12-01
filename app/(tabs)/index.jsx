import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Text } from 'panelui-native';
import { Droplets, FlaskConical } from 'lucide-react-native';
import { TankCard } from '../../src/components/dashboard/TankCard';
import { PumpStatusCard } from '../../src/components/dashboard/PumpStatusCard';
import { AutomationCard } from '../../src/components/dashboard/AutomationCard';
import { SystemHealthCard } from '../../src/components/dashboard/SystemHealthCard';
import { SimulationControls } from '../../src/components/dashboard/SimulationControls';
import { useDeviceStatus } from '../../src/hooks/useDeviceStatus';
import { DEVICE_CONFIG } from '../../src/constants/deviceConfig';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const device = useDeviceStatus();
  const config = DEVICE_CONFIG;
  const lowWater = config.simulation.lowWaterThresholdPercent;
  const stopLevel = config.elevatedTank.autoStopPercent;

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
      <View className="gap-3">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-row items-center gap-3 flex-1">
            <View className="rounded-2xl bg-info-subtle p-3">
              <Droplets size={24} color="#0ea5e9" />
            </View>
            <View className="flex-1">
              <Text size="sm" muted>
                WaterFlow
              </Text>
              <Text size="3xl" weight="bold">
                Dashboard
              </Text>
              <Text size="sm" muted>
                Monitor tanks, pump, and automation.
              </Text>
            </View>
          </View>
          <View className="items-end gap-2">
            <Badge variant="info">Simulation Mode</Badge>
            <Badge variant="outline">ESP32 not connected</Badge>
          </View>
        </View>

        <View className="rounded-2xl border border-info/20 bg-info-soft px-3 py-2">
          <View className="flex-row items-center gap-2">
            <FlaskConical size={14} color="#0ea5e9" />
            <Text size="xs" className="flex-1 text-info-foreground">
              All readings and pump actions are simulated. No physical hardware is controlled.
            </Text>
          </View>
        </View>
      </View>

      <View className="gap-4">
        <TankCard
          title={config.elevatedTank.label}
          capacityLiters={config.elevatedTank.capacityLiters}
          levelPercent={device.elevatedLevel}
          floatState={device.elevatedFloat}
          thresholdPercent={stopLevel}
          variant="elevated"
        />
        <TankCard
          title={config.groundTank.label}
          capacityLiters={config.groundTank.capacityLiters}
          levelPercent={device.groundLevel}
          floatState={device.groundFloat}
          lowWaterThresholdPercent={lowWater}
          variant="ground"
        />
      </View>

      <PumpStatusCard
        pumpState={device.pumpState}
        pumpRunning={device.pumpRunning}
        mode={device.mode}
        runtimeSeconds={device.runtimeSeconds}
        canStart={device.canStart}
        onStart={device.startPump}
        onStop={device.stopPump}
      />

      <AutomationCard
        automationEnabled={device.automationEnabled}
        mode={device.mode}
        nextSchedule={device.nextSchedule}
        onAutomationChange={device.setAutomationEnabled}
        onModeChange={device.setMode}
      />

      <SystemHealthCard
        groundLevel={device.groundLevel}
        elevatedLevel={device.elevatedLevel}
        groundFloat={device.groundFloat}
        elevatedFloat={device.elevatedFloat}
        pumpState={device.pumpState}
        connectionStatus={device.connectionStatus}
        lowWaterThreshold={lowWater}
        autoStopPercent={stopLevel}
      />

      <SimulationControls
        groundLevel={device.groundLevel}
        elevatedLevel={device.elevatedLevel}
        pumpRunning={device.pumpRunning}
        safetyLockout={device.safetyLockout}
        onGroundChange={device.adjustGroundLevel}
        onElevatedChange={device.adjustElevatedLevel}
        onStart={device.startPump}
        onStop={device.stopPump}
        onReset={device.resetSimulation}
        onSafetyLockoutChange={device.setSafetyLockout}
      />
    </ScrollView>
  );
}
