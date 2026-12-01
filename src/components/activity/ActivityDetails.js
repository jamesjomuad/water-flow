import { View } from 'react-native';
import { Badge, Button, Dialog, Text } from 'panelui-native';
import {
  ACTIVITY_CATEGORY_LABELS,
  ACTIVITY_SEVERITY_LABELS,
} from '../../constants/activityEvents';
import { formatDateTime } from '../../utils/dateTime';

const SEVERITY_BADGES = {
  success: 'success',
  info: 'info',
  warning: 'warning',
  error: 'destructive',
};

function humanize(value) {
  if (!value) return null;
  return String(value).replace(/_/g, ' ');
}

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <View className="flex-row items-start justify-between gap-4 py-1">
      <Text size="sm" muted>
        {label}
      </Text>
      <Text size="sm" weight="medium" className="flex-1 text-right">
        {value}
      </Text>
    </View>
  );
}

/**
 * Full record view. Rows are rendered only when the stored record carries the
 * value, so a future ESP32 payload with fewer fields does not show blanks.
 */
export function ActivityDetails({ event, open, onOpenChange }) {
  const metadata = event?.metadata || {};

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <Dialog.Content>
        <Dialog.Title>{event?.title || 'Event details'}</Dialog.Title>
        <Dialog.Description>{event?.description || ''}</Dialog.Description>

        {event ? (
          <View className="gap-1 pt-3">
            <View className="flex-row flex-wrap gap-2 pb-2">
              <Badge variant={SEVERITY_BADGES[event.severity] || 'secondary'}>
                {ACTIVITY_SEVERITY_LABELS[event.severity] || event.severity}
              </Badge>
              <Badge variant="outline">
                {ACTIVITY_CATEGORY_LABELS[event.category] || event.category}
              </Badge>
              <Badge variant="secondary">
                {event.source === 'simulation' ? 'Simulated' : event.source}
              </Badge>
            </View>

            <DetailRow label="Timestamp" value={formatDateTime(event.timestamp)} />
            <DetailRow label="Event type" value={event.type} />
            <DetailRow label="Category" value={ACTIVITY_CATEGORY_LABELS[event.category]} />
            <DetailRow label="Severity" value={ACTIVITY_SEVERITY_LABELS[event.severity]} />
            <DetailRow label="Source" value={event.source} />
            <DetailRow label="Reason" value={humanize(event.reason)} />
            <DetailRow label="Operating mode" value={humanize(metadata.mode)} />
            <DetailRow
              label="Ground tank level"
              value={
                typeof metadata.groundTankLevel === 'number'
                  ? `${metadata.groundTankLevel}%`
                  : null
              }
            />
            <DetailRow
              label="Elevated tank level"
              value={
                typeof metadata.elevatedTankLevel === 'number'
                  ? `${metadata.elevatedTankLevel}%`
                  : null
              }
            />
            <DetailRow label="Pump state" value={humanize(metadata.pumpStatus)} />
            <DetailRow
              label="Milestone"
              value={typeof metadata.milestone === 'number' ? `${metadata.milestone}%` : null}
            />
          </View>
        ) : null}

        <Dialog.Footer>
          <Button variant="outline" onPress={() => onOpenChange(false)}>
            Close
          </Button>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog>
  );
}
