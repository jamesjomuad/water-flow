import { View } from 'react-native';
import { Badge, Button, Card, Separator, Slider, Text } from 'panelui-native';
import { FlaskConical, RotateCcw } from 'lucide-react-native';
import { DEVICE_CONFIG } from '../../constants/deviceConfig';
import { useDeviceStore } from '../../stores/deviceStore';
import { useSimulationStore } from '../../stores/simulationStore';
import { useTankStore } from '../../stores/tankStore';

/**
 * Development controls for the simulated system.
 * Each control subscribes to its own slice, so dragging the elevated tank
 * slider does not re-render anything watching the pump.
 */
export function SimulationControls() {
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const pumpRunning = useDeviceStore((state) => state.pumpRunning);
  const safetyLockout = useDeviceStore((state) => state.safetyLockout);
  const setGroundLevel = useSimulationStore((state) => state.setGroundLevel);
  const setElevatedLevel = useSimulationStore((state) => state.setElevatedLevel);
  const resetSimulation = useSimulationStore((state) => state.resetSimulation);
  const startPump = useDeviceStore((state) => state.startPump);
  const stopPump = useDeviceStore((state) => state.stopPump);
  const setSafetyLockout = useDeviceStore((state) => state.setSafetyLockout);

  const lowWater = DEVICE_CONFIG.simulation.lowWaterThresholdPercent;
  const stopLevel = DEVICE_CONFIG.elevatedTank.autoStopPercent;

  return (
    <Card className="border-warning/30">
      <Card.Header className="pb-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <View className="rounded-xl bg-warning-subtle p-2">
              <FlaskConical size={18} color="#f59e0b" />
            </View>
            <View>
              <Card.Title>Simulation Controls</Card.Title>
              <Card.Description>Development/testing only - no hardware</Card.Description>
            </View>
          </View>
          <Badge variant="warning">Sim only</Badge>
        </View>
      </Card.Header>
      <Card.Content className="gap-4">
        <Slider
          label="Elevated tank level"
          showValue
          formatValue={(v) => `${Math.round(v)}%`}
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

        <Slider
          label="Ground tank level"
          showValue
          formatValue={(v) => `${Math.round(v)}%`}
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

        <Separator />

        <View className="flex-row gap-2">
          <Button className="flex-1" variant="secondary" onPress={startPump} disabled={pumpRunning}>
            Simulate running
          </Button>
          <Button className="flex-1" variant="outline" onPress={stopPump}>
            Simulate stop
          </Button>
        </View>

        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            variant={safetyLockout ? 'destructive' : 'outline'}
            onPress={() => setSafetyLockout(!safetyLockout)}
          >
            {safetyLockout ? 'Clear lockout' : 'Trigger lockout'}
          </Button>
          <Button
            className="flex-1"
            variant="ghost"
            onPress={resetSimulation}
            startContent={<RotateCcw size={16} />}
          >
            Reset
          </Button>
        </View>

        <Text size="xs" muted>
          Simulation controls respect safety conditions: start is refused at low water, 90% full, or lockout.
        </Text>
      </Card.Content>
    </Card>
  );
}
