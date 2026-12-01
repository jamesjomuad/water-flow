import { View } from 'react-native';
import { Badge, Card, Item, Separator, Text } from 'panelui-native';
import { Activity, ShieldCheck, Wifi, WifiOff } from 'lucide-react-native';
import { DEVICE_CONFIG, PUMP_STATES } from '../../constants/deviceConfig';
import { useDeviceStore } from '../../stores/deviceStore';
import { useTankStore } from '../../stores/tankStore';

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

  const lowWaterThreshold = DEVICE_CONFIG.simulation.lowWaterThresholdPercent;
  const autoStopPercent = DEVICE_CONFIG.elevatedTank.autoStopPercent;

  const groundOk = groundLevel > lowWaterThreshold;
  const elevatedOk = elevatedLevel < autoStopPercent;
  const protectionOk =
    pumpState !== PUMP_STATES.LOW_WATER_PROTECTION && pumpState !== PUMP_STATES.SAFETY_LOCKOUT;
  const simulation = connectionStatus === 'simulation';

  return (
    <Card>
      <Card.Header className="pb-2">
        <View className="flex-row items-center gap-2">
          <View className="rounded-xl bg-success-subtle p-2">
            <Activity size={18} color="#22c55e" />
          </View>
          <View className="flex-1">
            <Card.Title>System Health</Card.Title>
            <Card.Description>Simulated indicators, no hardware connected</Card.Description>
          </View>
          {simulation ? (
            <Badge variant="info">Simulation</Badge>
          ) : (
            <Badge variant="success">Live</Badge>
          )}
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
            {simulation ? <WifiOff size={16} color="#64748b" /> : <Wifi size={16} color="#22c55e" />}
          </Item.Media>
          <Item.Content>
            <Item.Title>Device connection</Item.Title>
            <Item.Description>
              {simulation ? 'Simulation Mode - ESP32 not connected' : 'Device connected'}
            </Item.Description>
          </Item.Content>
          <Item.Actions>
            <Badge variant={simulation ? 'info' : 'success'}>
              {simulation ? 'Simulation' : 'Connected'}
            </Badge>
          </Item.Actions>
        </Item>
        <View className="px-4 pb-4">
          <View className="flex-row items-center gap-2 rounded-xl bg-surface-secondary p-3">
            <ShieldCheck size={14} color="#22c55e" />
            <Text size="xs" muted className="flex-1">
              Readings labeled "Simulated" are not from physical sensors.
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
