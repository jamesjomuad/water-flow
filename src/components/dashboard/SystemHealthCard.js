import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Card, Item, Separator, Text } from 'panelui-native';
import { Activity, ShieldCheck, Wifi, WifiOff } from 'lucide-react-native';
import { PUMP_STATES } from '../../constants/deviceConfig';
import { useDeviceStore } from '../../stores/deviceStore';
import { useTankStore } from '../../stores/tankStore';
import { useConfigStore } from '../../stores/configStore';

function statusBadge(ok, okLabel = 'OK', badLabel = 'Issue', badVariant = 'warning') {
  return <Badge variant={ok ? 'success' : badVariant}>{ok ? okLabel : badLabel}</Badge>;
}

function floatText(state) {
  if (state === 'low') return 'Low';
  if (state === 'mid') return 'Mid';
  if (state === 'high') return 'High';
  if (state === 'stop') return 'Stop';
  return 'Unknown';
}

export function SystemHealthCard() {
  const groundLevel = useTankStore((state) => state.groundLevel);
  const elevatedLevel = useTankStore((state) => state.elevatedLevel);
  const groundFloat = useTankStore((state) => state.groundFloat);
  const elevatedFloat = useTankStore((state) => state.elevatedFloat);
  const pumpState = useDeviceStore((state) => state.pumpState);
  const connectionStatus = useDeviceStore((state) => state.connectionStatus);
  const deviceOnline = useDeviceStore((state) => state.deviceOnline);
  const config = useConfigStore((state) => state.config);
  const successColor = useCSSVariable('--color-success');
  const mutedColor = useCSSVariable('--color-muted-foreground');

  const lowWaterThreshold = config.groundTank.lowWaterCutoffPercent;
  const autoStopPercent = config.elevatedTank.targetStopPercent;

  const groundOk = groundLevel > lowWaterThreshold;
  const elevatedOk = elevatedLevel < autoStopPercent;
  const protectionOk =
    pumpState !== PUMP_STATES.LOW_WATER_PROTECTION && pumpState !== PUMP_STATES.SAFETY_LOCKOUT;
  const connected = connectionStatus === 'connected' && deviceOnline;
  const connectionLabel = connected
    ? 'Connected'
    : connectionStatus === 'reconnecting'
      ? 'Reconnecting'
      : connectionStatus === 'connecting'
        ? 'Connecting'
        : 'Disconnected';
  const connectionDescription = connected
    ? 'Simulated SSE stream connected - no ESP32 attached'
    : `Simulated SSE stream ${connectionLabel.toLowerCase()} - no ESP32 attached`;

  return (
    <Card>
      <Card.Header className="pb-2">
        <View className="flex-row items-center gap-2">
          <View className="rounded-xl bg-success-subtle p-2">
            <Activity size={18} color={successColor} />
          </View>
          <View className="flex-1">
            <Card.Title>System Health</Card.Title>
            <Card.Description>Simulated indicators, no hardware connected</Card.Description>
          </View>
          <Badge variant="info">Simulation</Badge>
        </View>
      </Card.Header>
      <Card.Content className="p-0">
        <Item>
          <Item.Content>
            <Item.Title>Elevated tank level</Item.Title>
            <Item.Description>
              {elevatedOk ? `Below ${autoStopPercent}% stop level` : `At ${autoStopPercent}% stop level`}
            </Item.Description>
          </Item.Content>
          <Item.Actions>
            {statusBadge(elevatedOk, 'Normal', 'Full', 'destructive')}
          </Item.Actions>
        </Item>
        <Separator />
        <Item>
          <Item.Content>
            <Item.Title>Ground tank availability</Item.Title>
            <Item.Description>
              {groundOk ? 'Above low-water threshold' : `At/below ${lowWaterThreshold}% threshold`}
            </Item.Description>
          </Item.Content>
          <Item.Actions>{statusBadge(groundOk, 'Available', 'Low')}</Item.Actions>
        </Item>
        <Separator />
        <Item>
          <Item.Content>
            <Item.Title>Float-switch simulation</Item.Title>
            <Item.Description>
              Elevated: {floatText(elevatedFloat)} · Ground: {floatText(groundFloat)}
            </Item.Description>
          </Item.Content>
          <Item.Actions>
            <Badge variant="secondary">Simulated</Badge>
          </Item.Actions>
        </Item>
        <Separator />
        <Item>
          <Item.Content>
            <Item.Title>Pump protection</Item.Title>
            <Item.Description>
              {protectionOk ? 'No active protection lockout' : 'Protection condition active'}
            </Item.Description>
          </Item.Content>
          <Item.Actions>
            {statusBadge(protectionOk, 'Clear', 'Active', 'destructive')}
          </Item.Actions>
        </Item>
        <Separator />
        <Item>
          <Item.Media variant="icon">
            {connected ? (
              <Wifi size={16} color={successColor} />
            ) : (
              <WifiOff size={16} color={mutedColor} />
            )}
          </Item.Media>
          <Item.Content>
            <Item.Title>Device connection</Item.Title>
            <Item.Description>{connectionDescription}</Item.Description>
          </Item.Content>
          <Item.Actions>
            <Badge
              variant={
                connected
                  ? 'success'
                  : connectionStatus === 'reconnecting'
                    ? 'warning'
                    : 'secondary'
              }
            >
              {connectionLabel}
            </Badge>
          </Item.Actions>
        </Item>
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 rounded-xl bg-surface-secondary p-3">
            <ShieldCheck size={14} color={successColor} />
            <Text size="xs" muted className="flex-1">
              Readings labeled "Simulated" are not from physical sensors.
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
