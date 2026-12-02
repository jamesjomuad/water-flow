import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Alert, Badge, Button, Card, Separator, Text, toast } from 'panelui-native';
import { Play, Power, Square } from 'lucide-react-native';
import {
  PUMP_STATE_LABELS,
  PUMP_STATES,
} from '../../constants/deviceConfig';
import { useConfigStore } from '../../stores/configStore';
import { useDeviceStore } from '../../stores/deviceStore';

function formatRuntime(totalSeconds) {
  const seconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${hours}h ${minutes}m ${remainder}s`;
}

function stateVariant(pumpState) {
  if (pumpState === PUMP_STATES.RUNNING) return 'success';
  if (pumpState === PUMP_STATES.TANK_FULL) return 'warning';
  if (
    pumpState === PUMP_STATES.LOW_WATER_PROTECTION ||
    pumpState === PUMP_STATES.SAFETY_LOCKOUT
  ) {
    return 'destructive';
  }
  return 'secondary';
}

export function PumpStatusCard() {
  const pumpState = useDeviceStore((state) => state.pumpState);
  const pumpRunning = useDeviceStore((state) => state.pumpRunning);
  const runtimeSeconds = useDeviceStore((state) => state.runtimeSeconds);
  const canStart = useDeviceStore((state) => state.canStart);
  const startPump = useDeviceStore((state) => state.startPump);
  const stopPump = useDeviceStore((state) => state.stopPump);
  const config = useConfigStore((state) => state.config);

  const stopPercent = config.elevatedTank.targetStopPercent;
  const cutoffPercent = config.groundTank.lowWaterCutoffPercent;
  const pump = config.pump;

  const primaryColor = useCSSVariable('--color-primary');
  const primaryForegroundColor = useCSSVariable('--color-primary-foreground');
  const foregroundColor = useCSSVariable('--color-foreground');

  const [pendingAction, setPendingAction] = useState(null);
  const pendingTimer = useRef(null);
  const pending = pendingAction !== null;

  useEffect(() => {
    return () => clearTimeout(pendingTimer.current);
  }, []);

  let startDisabledReason = 'Start conditions not met';
  if (pumpState === PUMP_STATES.TANK_FULL) {
    startDisabledReason = `Elevated tank is at the ${stopPercent}% stop level`;
  } else if (pumpState === PUMP_STATES.LOW_WATER_PROTECTION) {
    startDisabledReason = `Ground tank is at or below the ${cutoffPercent}% cutoff`;
  } else if (pumpState === PUMP_STATES.SAFETY_LOCKOUT) {
    startDisabledReason = 'Safety lockout is active';
  }

  let safetyAlert = null;
  if (pumpState === PUMP_STATES.SAFETY_LOCKOUT) {
    safetyAlert = {
      variant: 'destructive',
      title: 'Safety lockout active',
      description:
        'Pump control is blocked until the lockout is cleared in Simulation Controls.',
    };
  } else if (pumpState === PUMP_STATES.TANK_FULL) {
    safetyAlert = {
      variant: 'warning',
      title: 'Elevated tank at the stop level',
      description: `The pump cannot start until the elevated tank drops below ${stopPercent}%.`,
    };
  } else if (pumpState === PUMP_STATES.LOW_WATER_PROTECTION) {
    safetyAlert = {
      variant: 'warning',
      title: 'Low-water protection active',
      description: `The pump cannot start until the ground tank is above ${cutoffPercent}%.`,
    };
  }

  const handlePress = () => {
    if (pending) return;

    setPendingAction(pumpRunning ? 'stop' : 'start');

    if (pumpRunning) {
      stopPump();
      toast.show({
        variant: 'info',
        label: 'Pump stopped',
        description: 'The simulated transfer pump is off.',
      });
    } else {
      const result = startPump();
      if (result?.ok) {
        toast.show({
          variant: 'success',
          label: 'Pump started',
          description: 'Safety checks passed. Simulated transfer is running.',
        });
      } else {
        toast.show({
          variant: 'destructive',
          label: 'Start blocked',
          description: `${startDisabledReason}.`,
        });
      }
    }

    clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => setPendingAction(null), 400);
  };

  const startUnavailable = !pumpRunning && !canStart;
  const buttonLabel = pending
    ? pendingAction === 'stop'
      ? 'Stopping…'
      : 'Starting…'
    : pumpRunning
      ? 'Stop pump'
      : 'Start pump';

  return (
    <Card>
      <Card.Header className="px-5 pb-3 pt-5">
        <View className="flex-row items-center gap-3">
          <View className="rounded-xl bg-primary/10 p-2">
            <Power size={18} color={primaryColor} />
          </View>
          <View className="flex-1 gap-0.5">
            <Card.Title>{pump.name}</Card.Title>
            <Card.Description>Simulated transfer pump</Card.Description>
          </View>
          <Badge size="sm" variant={stateVariant(pumpState)}>
            {PUMP_STATE_LABELS[pumpState] || 'Unknown'}
          </Badge>
        </View>
      </Card.Header>

      <Card.Content className="gap-3 px-5 pb-5 pt-0">
        <View className="flex-row flex-wrap items-center gap-1.5">
          <Badge size="sm" variant={pumpRunning ? 'success' : 'secondary'}>
            {pumpRunning ? 'Running' : 'Stopped'}
          </Badge>
          <Text size="xs" muted>
            {pump.voltageVolts} V DC · {pump.powerWatts} W · {pump.currentAmps} A
          </Text>
        </View>

        {safetyAlert ? (
          <Alert variant={safetyAlert.variant}>
            <Alert.Indicator />
            <Alert.Content>
              <Alert.Title>{safetyAlert.title}</Alert.Title>
              <Alert.Description>{safetyAlert.description}</Alert.Description>
            </Alert.Content>
          </Alert>
        ) : null}

        <Separator />

        <View className="flex-row gap-3">
          <View className="flex-1 gap-0.5">
            <Text size="xs" muted>
              Runtime
            </Text>
            <Text size="sm" weight="medium">
              {pumpRunning ? formatRuntime(runtimeSeconds) : '—'}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text size="xs" muted>
              Current state
            </Text>
            <Text size="sm" weight="medium">
              {PUMP_STATE_LABELS[pumpState] || 'Unknown'}
            </Text>
          </View>
        </View>

        <Button
          fullWidth
          variant={pumpRunning ? 'outline' : 'primary'}
          onPress={handlePress}
          disabled={startUnavailable}
          loading={pending}
          startContent={
            pumpRunning || pendingAction === 'stop' ? (
              <Square size={16} color={foregroundColor} />
            ) : (
              <Play size={16} color={primaryForegroundColor} />
            )
          }
          accessibilityLabel={pumpRunning ? 'Stop simulated pump' : 'Start simulated pump'}
        >
          {buttonLabel}
        </Button>

        <Text size="xs" muted>
          {pumpRunning
            ? 'Stop is always available in simulation.'
            : startUnavailable
              ? `Start unavailable: ${startDisabledReason}.`
              : 'Start is available. Safety checks run before the pump starts.'}
        </Text>
      </Card.Content>
    </Card>
  );
}
