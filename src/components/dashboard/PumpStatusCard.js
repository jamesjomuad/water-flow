import { View } from 'react-native';
import { Badge, Button, Card, Separator, Text } from 'panelui-native';
import { Play, Power, Square } from 'lucide-react-native';
import { DEVICE_CONFIG, PUMP_STATE_LABELS, PUMP_STATES } from '../../constants/deviceConfig';
import { useDeviceStore } from '../../stores/deviceStore';

function stateVariant(state) {
  if (state === PUMP_STATES.RUNNING) return 'success';
  if (state === PUMP_STATES.TANK_FULL) return 'warning';
  if (state === PUMP_STATES.LOW_WATER_PROTECTION || state === PUMP_STATES.SAFETY_LOCKOUT) {
    return 'destructive';
  }
  return 'secondary';
}

function formatRuntime(seconds) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

/**
 * Pump readout and the single Start/Stop toggle.
 * Subscribes only to pump fields; tank ticks below the card do not touch it
 * unless the pump is running and its runtime changes.
 */
export function PumpStatusCard() {
  const pumpState = useDeviceStore((state) => state.pumpState);
  const pumpRunning = useDeviceStore((state) => state.pumpRunning);
  const runtimeSeconds = useDeviceStore((state) => state.runtimeSeconds);
  const canStart = useDeviceStore((state) => state.canStart);
  const startPump = useDeviceStore((state) => state.startPump);
  const stopPump = useDeviceStore((state) => state.stopPump);

  const rating = DEVICE_CONFIG.pump;
  const startDisabledReason = !canStart
    ? pumpState === PUMP_STATES.TANK_FULL
      ? 'Elevated tank at 90% stop level'
      : pumpState === PUMP_STATES.LOW_WATER_PROTECTION
        ? 'Ground tank low-water protection active'
        : pumpState === PUMP_STATES.SAFETY_LOCKOUT
          ? 'Safety lockout active'
          : 'Start conditions not met'
    : null;

  return (
    <Card>
      <Card.Header className="pb-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <View className="rounded-xl bg-primary/10 p-2">
              <Power size={18} color="#3b82f6" />
            </View>
            <View>
              <Card.Title>Pump Status</Card.Title>
              <Card.Description>Simulated transfer pump</Card.Description>
            </View>
          </View>
          <Badge variant={stateVariant(pumpState)}>{PUMP_STATE_LABELS[pumpState]}</Badge>
        </View>
      </Card.Header>
      <Card.Content className="gap-4">
        <View className="flex-row flex-wrap gap-2">
          <Badge variant={pumpRunning ? 'success' : 'secondary'}>
            {pumpRunning ? 'Running' : 'Stopped'}
          </Badge>
          <Badge variant="outline">
            {rating.voltage} · {rating.powerWatts}W · {rating.currentAmps}A
          </Badge>
        </View>

        <Separator />

        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <Text size="sm" muted>
              Runtime
            </Text>
            <Text size="sm" weight="medium">
              {pumpRunning ? formatRuntime(runtimeSeconds) : '—'}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text size="sm" muted>
              Current state
            </Text>
            <Text size="sm" weight="medium">
              {PUMP_STATE_LABELS[pumpState]}
            </Text>
          </View>
        </View>

        <Button
          className="w-full"
          variant={pumpRunning ? 'outline' : undefined}
          onPress={pumpRunning ? stopPump : startPump}
          disabled={!pumpRunning && !canStart}
          startContent={
            pumpRunning ? <Square size={16} /> : <Play size={16} color="white" />
          }
        >
          {pumpRunning ? 'Stop' : 'Start'}
        </Button>

        {pumpRunning ? (
          <Text size="xs" muted>
            Stop is always available in simulation.
          </Text>
        ) : startDisabledReason ? (
          <Text size="xs" muted>
            Start disabled: {startDisabledReason}
          </Text>
        ) : null}
      </Card.Content>
    </Card>
  );
}
