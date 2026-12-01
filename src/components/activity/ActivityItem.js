import { memo, useCallback } from 'react';
import { useCSSVariable } from 'uniwind';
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
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_SEVERITY_LABELS,
} from '../../constants/activityEvents';
import { formatRelativeTime, formatTime } from '../../utils/dateTime';

const SEVERITY_STYLES = {
  success: { tile: 'bg-success-subtle', badge: 'success', token: '--color-success' },
  info: { tile: 'bg-info-subtle', badge: 'info', token: '--color-info' },
  warning: { tile: 'bg-warning-subtle', badge: 'warning', token: '--color-warning' },
  error: {
    tile: 'bg-destructive-subtle',
    badge: 'destructive',
    token: '--color-destructive',
  },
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
function ActivityItemComponent({ event, onPress, variant = 'default' }) {
  const style = SEVERITY_STYLES[event.severity] || SEVERITY_STYLES.info;
  const Icon = EventIcon({ type: event.type });
  const iconColor = useCSSVariable(style.token);
  const isPreview = variant === 'preview';
  const timeLabel = isPreview
    ? formatRelativeTime(event.timestamp)
    : formatTime(event.timestamp);
  const categoryLabel =
    ACTIVITY_CATEGORY_LABELS[event.category] || event.category;
  const showSeverity = event.severity === 'warning' || event.severity === 'error';

  const handlePress = useCallback(() => {
    onPress?.(event);
  }, [event, onPress]);

  return (
    <Item
      size="sm"
      onPress={handlePress}
      accessibilityLabel={`${event.title}, ${categoryLabel}, ${timeLabel}`}
      accessibilityHint={isPreview ? 'Opens the activity page' : 'Opens the event details'}
    >
      <Item.Media variant="icon" size="sm" className={style.tile}>
        <Icon size={16} color={iconColor} />
      </Item.Media>
      <Item.Content>
        <Item.Title>{event.title}</Item.Title>
        <Item.Description numberOfLines={isPreview ? 1 : 2}>
          {event.description}
        </Item.Description>
        <Text size="xs" muted className="pt-0.5">
          {categoryLabel} · {timeLabel}
        </Text>
      </Item.Content>
      {showSeverity ? (
        <Item.Actions>
          <Badge size="sm" variant={style.badge}>
            {ACTIVITY_SEVERITY_LABELS[event.severity] || event.severity}
          </Badge>
        </Item.Actions>
      ) : null}
    </Item>
  );
}

export const ActivityItem = memo(ActivityItemComponent);
