import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Alert, Badge, Button, Card, Text, toast } from 'panelui-native';
import { Power } from 'lucide-react-native';
import {
  PUMP_STATE_LABELS,
  PUMP_STATES,
} from '../../constants/deviceConfig';
import { useConfigStore } from '../../stores/configStore';
import { useDeviceStore } from '../../stores/deviceStore';
import { useTankStore } from '../../stores/tankStore';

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
  const connectionStatus = useDeviceStore((state) => state.connectionStatus);
  const deviceOnline = useDeviceStore((state) => state.deviceOnline);
  const safetyLockout = useDeviceStore((state) => state.safetyLockout);
  const startPump = useDeviceStore((state) => state.startPump);
  const stopPump = useDeviceStore((state) => state.stopPump);
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const config = useConfigStore((state) => state.config);

  const stopPercent = config.elevatedTank.targetStopPercent;
  const cutoffPercent = config.groundTank.lowWaterCutoffPercent;
  const pump = config.pump;
  const canStart =
    connectionStatus === 'connected' &&
    deviceOnline &&
    !safetyLockout &&
    elevatedLevel < stopPercent &&
    groundLevel > cutoffPercent;

  const primaryColor = useCSSVariable('--color-primary');
  const successColor = useCSSVariable('--color-success');

  const [pendingAction, setPendingAction] = useState(null);
  const pendingTimer = useRef(null);
  const pending = pendingAction !== null;

  useEffect(() => {
    return () => clearTimeout(pendingTimer.current);
  }, []);

  let startDisabledReason = 'Start conditions not met';
  if (connectionStatus !== 'connected' || !deviceOnline) {
    startDisabledReason = 'Simulated device is disconnected';
  } else if (pumpState === PUMP_STATES.TANK_FULL) {
    startDisabledReason = `Elevated tank is at the ${stopPercent}% stop level`;
  } else if (pumpState === PUMP_STATES.LOW_WATER_PROTECTION) {
    startDisabledReason = `Ground tank is at or below the ${cutoffPercent}% cutoff`;
  } else if (pumpState === PUMP_STATES.SAFETY_LOCKOUT) {
    startDisabledReason = 'Safety lockout is active';
  }

  let safetyAlert = null;
  if (connectionStatus !== 'connected' || !deviceOnline) {
    safetyAlert = {
      variant: 'warning',
      title: 'Simulated stream unavailable',
      description: 'Pump commands are disabled until the device stream reconnects.',
    };
  } else if (pumpState === PUMP_STATES.SAFETY_LOCKOUT) {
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
      const result = stopPump();
      if (!result?.ok) {
        toast.show({
          variant: 'destructive',
          label: 'Stop command not delivered',
          description: 'The simulated device is disconnected.',
        });
      }
    } else {
      const result = startPump();
      if (!result?.ok) {
        toast.show({
          variant: 'destructive',
          label: 'Start blocked',
          description:
            result?.reason === 'disconnected'
              ? 'The simulated device is disconnected.'
              : `${startDisabledReason}.`,
        });
      }
    }

    clearTimeout(pendingTimer.current);
    pendingTimer.current = setTimeout(() => setPendingAction(null), 400);
  };

  const startUnavailable = !pumpRunning && !canStart;

  return (
    <Card>
      <Card.Header className="px-5 pb-3 pt-5">
        <View className="flex-row items-center gap-3">
          <Button
            size="icon"
            variant="ghost"
            className={
              pumpRunning
                ? 'rounded-xl bg-success/10'
                : 'rounded-xl bg-primary/10'
            }
            onPress={handlePress}
            disabled={startUnavailable}
            loading={pending}
            accessibilityLabel={pumpRunning ? 'Stop simulated pump' : 'Start simulated pump'}
          >
            <Power size={18} color={pumpRunning ? successColor : primaryColor} />
          </Button>
          <View className="flex-1 gap-0.5">
            <Card.Title>{pump.name}</Card.Title>
            <Card.Description>Simulated transfer pump</Card.Description>
          </View>
        </View>
      </Card.Header>

      <Card.Content className="gap-3 px-5 pb-5 pt-0">
        <View className="flex-row flex-wrap items-center gap-1.5">
          <Badge size="sm" variant={stateVariant(pumpState)}>
            {PUMP_STATE_LABELS[pumpState] || 'Unknown'}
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
      </Card.Content>
    </Card>
  );
}
