import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Card, Separator, Text } from 'panelui-native';
import { AlertTriangle, ShieldAlert, ShieldCheck, Waves, WifiOff } from 'lucide-react-native';
import { formatTime } from '../../utils/dateTime';
import { getSystemStatus, isDeviceOnline } from '../../utils/systemStatus';
import { useDeviceStore } from '../../stores/deviceStore';
import { useTankStore } from '../../stores/tankStore';
import { useConfigStore } from '../../stores/configStore';

const STATUS_ICONS = {
  normal: ShieldCheck,
  running: Waves,
  warning: AlertTriangle,
  critical: ShieldAlert,
  offline: WifiOff,
};

export function SystemOverviewCard() {
  const connectionStatus = useDeviceStore((state) => state.connectionStatus);
  const pumpState = useDeviceStore((state) => state.pumpState);
  const pumpRunning = useDeviceStore((state) => state.pumpRunning);
  const safetyLockout = useDeviceStore((state) => state.safetyLockout);
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const lastSensorUpdateAt = useTankStore((state) => state.lastSensorUpdateAt);
  const config = useConfigStore((state) => state.config);

  const successColor = useCSSVariable('--color-success');
  const infoColor = useCSSVariable('--color-info');
  const warningColor = useCSSVariable('--color-warning');
  const destructiveColor = useCSSVariable('--color-destructive');

  const status = getSystemStatus({
    connectionStatus,
    pumpState,
    pumpRunning,
    safetyLockout,
    groundLevel,
    elevatedLevel,
    elevatedStopPercent: config.elevatedTank.targetStopPercent,
    groundLowPercent: config.groundTank.lowWaterCutoffPercent,
  });

  const StatusIcon = STATUS_ICONS[status.key] || ShieldCheck;
  const statusColor = {
    success: successColor,
    info: infoColor,
    warning: warningColor,
    destructive: destructiveColor,
  }[status.variant];
  const statusTint = {
    success: 'bg-success-subtle',
    info: 'bg-info-subtle',
    warning: 'bg-warning-subtle',
    destructive: 'bg-destructive-subtle',
  }[status.variant];

  const connectionLabel = isDeviceOnline(connectionStatus)
    ? connectionStatus === 'simulation'
      ? 'Simulated'
      : 'Connected'
    : 'Offline';

  return (
    <Card>
      <Card.Header className="px-5 pb-2 pt-5">
        <View className="flex-row items-center justify-between gap-3">
          <Card.Title>System Overview</Card.Title>
          <Badge size="sm" variant="info">
            Simulation
          </Badge>
        </View>
      </Card.Header>

      <Card.Content className="gap-3 px-5 pb-5 pt-1">
        <View className="flex-row items-center gap-3">
          <View className={`rounded-xl p-2 ${statusTint}`}>
            <StatusIcon size={20} color={statusColor} />
          </View>
          <View className="flex-1 gap-0.5">
            <Text size="xl" weight="semibold">
              {status.label}
            </Text>
            <Text size="sm" muted>
              {status.description}
            </Text>
          </View>
        </View>

        <Separator />

        <View className="flex-row gap-3">
          <View className="flex-1 gap-0.5">
            <Text size="xs" muted>
              Connection
            </Text>
            <Text size="sm" weight="medium">
              {connectionLabel}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text size="xs" muted>
              Pump
            </Text>
            <Text size="sm" weight="medium">
              {pumpRunning ? 'Running' : 'Stopped'}
            </Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text size="xs" muted>
              Updated
            </Text>
            <Text size="sm" weight="medium">
              {formatTime(lastSensorUpdateAt)}
            </Text>
          </View>
        </View>

        <Text size="xs" muted>
          All readings and pump actions are simulated. No physical hardware is controlled.
        </Text>
      </Card.Content>
    </Card>
  );
}
