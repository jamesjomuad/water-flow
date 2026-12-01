import { Badge, Item, Text } from 'panelui-native';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Droplets,
  Play,
  Power,
  RefreshCw,
  Settings,
  ShieldAlert,
  Square,
} from 'lucide-react-native';
import { ACTIVITY_SEVERITY_LABELS } from '../../constants/activityEvents';
import { formatTime } from '../../utils/dateTime';

const SEVERITY_STYLES = {
  success: { tile: 'bg-success-subtle', badge: 'success', color: '#22c55e' },
  info: { tile: 'bg-info-subtle', badge: 'info', color: '#0ea5e9' },
  warning: { tile: 'bg-warning-subtle', badge: 'warning', color: '#f59e0b' },
  error: { tile: 'bg-destructive-subtle', badge: 'destructive', color: '#ef4444' },
};

function EventIcon({ type }) {
  if (type === 'pump_manually_started' || type === 'pump_automatically_started') return Play;
  if (type === 'pump_manually_stopped' || type === 'pump_automatically_stopped') return Square;
  if (type === 'elevated_tank_target_reached') return Droplets;
  if (type === 'ground_tank_low' || type === 'low_water_protection_activated') {
    return AlertTriangle;
  }
  if (type.endsWith('_milestone')) return type.startsWith('elevated') ? ArrowUp : ArrowDown;
  if (type.startsWith('schedule_')) return CalendarClock;
  if (type === 'simulation_reset') return RefreshCw;
  if (type === 'simulation_started') return Power;
  if (type === 'safety_lockout_activated') return ShieldAlert;
  if (type === 'invalid_sensor_state' || type === 'maximum_runtime_exceeded') return AlertCircle;
  return Settings;
}

/** One compact history row. Tapping it opens the full record. */
export function ActivityItem({ event, onPress }) {
  const style = SEVERITY_STYLES[event.severity] || SEVERITY_STYLES.info;
  const Icon = EventIcon({ type: event.type });

  return (
    <Item
      size="sm"
      onPress={onPress}
      accessibilityLabel={`${event.title}, ${formatTime(event.timestamp)}`}
      accessibilityHint="Opens the event details"
    >
      <Item.Media variant="icon" size="sm" className={style.tile}>
        <Icon size={16} color={style.color} />
      </Item.Media>
      <Item.Content>
        <Item.Title>{event.title}</Item.Title>
        <Item.Description numberOfLines={2}>{event.description}</Item.Description>
      </Item.Content>
      <Item.Actions className="items-end gap-1">
        <Text size="xs" muted>
          {formatTime(event.timestamp)}
        </Text>
        <Badge size="sm" variant={style.badge}>
          {ACTIVITY_SEVERITY_LABELS[event.severity] || event.severity}
        </Badge>
      </Item.Actions>
    </Item>
  );
}
