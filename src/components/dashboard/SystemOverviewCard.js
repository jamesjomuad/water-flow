import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Card, Text } from 'panelui-native';
import { AlertTriangle, ShieldAlert, ShieldCheck, Waves, WifiOff } from 'lucide-react-native';
import { getSystemStatus } from '../../utils/systemStatus';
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

/**
 * A single headline for the whole system. Connection, pump and tank detail
 * already live in the cards below, so this only states what needs attention.
 */
export function SystemOverviewCard() {
  const connectionStatus = useDeviceStore((state) => state.connectionStatus);
  const deviceOnline = useDeviceStore((state) => state.deviceOnline);
  const pumpState = useDeviceStore((state) => state.pumpState);
  const pumpRunning = useDeviceStore((state) => state.pumpRunning);
  const safetyLockout = useDeviceStore((state) => state.safetyLockout);
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const config = useConfigStore((state) => state.config);

  const successColor = useCSSVariable('--color-success');
  const infoColor = useCSSVariable('--color-info');
  const warningColor = useCSSVariable('--color-warning');
  const destructiveColor = useCSSVariable('--color-destructive');

  const status = getSystemStatus({
    connectionStatus,
    deviceOnline,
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

  return (
    <Card>
      <Card.Content
        className="flex-row items-center gap-3 px-4 py-4"
        accessible
        accessibilityLabel={`System status: ${status.label}. ${status.description}`}
      >
        <View className={`rounded-xl p-2.5 ${statusTint}`}>
          <StatusIcon size={20} color={statusColor} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text size="base" weight="semibold">
            {status.label}
          </Text>
          <Text size="sm" muted numberOfLines={2}>
            {status.description}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}
