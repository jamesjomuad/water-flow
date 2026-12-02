import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import {
  Badge,
  Button,
  Collapsible,
  Separator,
  Slider,
  Text,
} from 'panelui-native';
import { FlaskConical, RotateCcw, WifiOff } from 'lucide-react-native';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTankStore } from '../../stores/tankStore';
import { useDeviceStore } from '../../stores/deviceStore';
import { useConfigStore } from '../../stores/configStore';

/**
 * Development-only controls. Kept collapsed and visually secondary so the
 * simulated readings never read as real hardware controls.
 */
export function SimulationControls() {
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const setGroundLevel = useSimulationStore((state) => state.setGroundLevel);
  const setElevatedLevel = useSimulationStore(
    (state) => state.setElevatedLevel
  );
  const resetSimulation = useSimulationStore((state) => state.resetSimulation);
  const simulateConnectionError = useSimulationStore(
    (state) => state.simulateConnectionError
  );
  const safetyLockout = useDeviceStore((state) => state.safetyLockout);
  const setSafetyLockout = useSimulationStore((state) => state.setSafetyLockout);
  const connectionStatus = useDeviceStore((state) => state.connectionStatus);
  const config = useConfigStore((state) => state.config);
  const warningColor = useCSSVariable('--color-warning');

  const lowWater = config.groundTank.lowWaterCutoffPercent;
  const stopLevel = config.elevatedTank.targetStopPercent;

  return (
    <Collapsible variant="surface" className="border-warning/30">
      <Collapsible.Trigger
        className="px-4 py-3"
        accessibilityLabel="Simulation controls"
        accessibilityHint="Expands the simulated tank level and safety controls"
      >
        <View className="flex-1 flex-row items-center gap-3">
          <View className="rounded-xl bg-warning-subtle p-2">
            <FlaskConical size={16} color={warningColor} />
          </View>
          <View className="flex-1">
            <Collapsible.Title className="text-sm font-semibold">
              Simulation controls
            </Collapsible.Title>
            <Text size="xs" muted>
              Development and testing only — no hardware
            </Text>
          </View>
          <Badge variant="warning" size="sm">
            Sim only
          </Badge>
          <Collapsible.Indicator />
        </View>
      </Collapsible.Trigger>

      <Collapsible.Content className="px-4 pb-4">
        <View className="gap-4">
          <View className="gap-1.5">
            <Slider
              label="Elevated tank level"
              showValue
              formatValue={(value) => `${value}%`}
              value={elevatedLevel}
              onValueChange={setElevatedLevel}
              min={0}
              max={100}
              step={1}
              color={elevatedLevel >= stopLevel ? 'destructive' : 'info'}
            />
            <Text size="xs" muted>
              Auto-stop triggers at {stopLevel}%.
            </Text>
          </View>

          <View className="gap-1.5">
            <Slider
              label="Ground tank level"
              showValue
              formatValue={(value) => `${value}%`}
              value={groundLevel}
              onValueChange={setGroundLevel}
              min={0}
              max={100}
              step={1}
              color={groundLevel <= lowWater ? 'warning' : 'info'}
            />
            <Text size="xs" muted>
              Low-water protection triggers at {lowWater}%.
            </Text>
          </View>

          <Separator />

          <View className="flex-row flex-wrap gap-2">
            <Button
              variant={safetyLockout ? 'secondary' : 'outline'}
              size="sm"
              className="flex-1"
              onPress={() => setSafetyLockout(!safetyLockout)}
              accessibilityLabel={
                safetyLockout ? 'Clear safety lockout' : 'Trigger safety lockout'
              }
            >
              {safetyLockout ? 'Clear lockout' : 'Trigger lockout'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onPress={resetSimulation}
              startContent={<RotateCcw size={14} />}
              accessibilityLabel="Reset simulation"
            >
              Reset
            </Button>
          </View>

          <Button
            variant="outline"
            size="sm"
            onPress={simulateConnectionError}
            disabled={connectionStatus !== 'connected'}
            startContent={<WifiOff size={14} />}
            accessibilityLabel="Simulate SSE connection loss"
          >
            Simulate stream loss
          </Button>
          <Text size="xs" muted>
            Simulated stream status: {connectionStatus}
          </Text>

          <Text size="xs" muted>
            Pump start and stop live in Pump Control. Simulation changes obey
            the same safety limits as real operation.
          </Text>
        </View>
      </Collapsible.Content>
    </Collapsible>
  );
}
