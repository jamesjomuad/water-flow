import { View } from 'react-native';
import { Badge, BottomSheet, Button, Separator, Text } from 'panelui-native';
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
  if (value === null || value === undefined || value === '') return null;
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;

  return (
    <View className="flex-row items-start justify-between gap-4 py-1.5">
      <Text size="sm" muted>
        {label}
      </Text>
      <Text size="sm" weight="medium" className="flex-1 text-right">
        {value}
      </Text>
    </View>
  );
}

function SectionLabel({ children }) {
  return (
    <Text size="xs" muted className="pt-2 uppercase tracking-wider">
      {children}
    </Text>
  );
}

export function ActivityDetails({ event, open, onOpenChange }) {
  const metadata = event?.metadata || {};
  const severity = event?.severity || 'info';
  const sourceLabel =
    event?.source === 'simulation' ? 'Simulated controller' : humanize(event?.source);

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange}>
      <BottomSheet.Content size="auto">
        <BottomSheet.Header
          title={event?.title || 'Event details'}
          description={event?.description}
        />

        <BottomSheet.Body>
          {event ? (
            <View className="gap-1">
              <View className="flex-row flex-wrap gap-2 pb-2">
                <Badge variant={SEVERITY_BADGES[severity] || 'info'}>
                  {ACTIVITY_SEVERITY_LABELS[severity] || severity}
                </Badge>
                <Badge variant="outline">
                  {ACTIVITY_CATEGORY_LABELS[event.category] || event.category}
                </Badge>
              </View>

              <SectionLabel>Details</SectionLabel>
              <DetailRow label="When" value={formatDateTime(event.timestamp)} />
              <DetailRow label="Source" value={sourceLabel} />
              <DetailRow label="Reason" value={humanize(event.reason)} />

              <Separator className="my-2" />

              <SectionLabel>State at time</SectionLabel>
              <DetailRow
                label="Operating mode"
                value={humanize(metadata.mode)}
              />
              <DetailRow
                label="Ground tank"
                value={
                  metadata.groundTankLevel === undefined
                    ? null
                    : `${metadata.groundTankLevel}%`
                }
              />
              <DetailRow
                label="Elevated tank"
                value={
                  metadata.elevatedTankLevel === undefined
                    ? null
                    : `${metadata.elevatedTankLevel}%`
                }
              />
              <DetailRow
                label="Pump state"
                value={humanize(metadata.pumpStatus)}
              />
              <DetailRow
                label="Milestone"
                value={
                  metadata.milestone === undefined
                    ? null
                    : `${metadata.milestone}%`
                }
              />
            </View>
          ) : null}
        </BottomSheet.Body>

        <BottomSheet.Footer>
          <Button variant="outline" fullWidth onPress={() => onOpenChange(false)}>
            Close
          </Button>
        </BottomSheet.Footer>
      </BottomSheet.Content>
    </BottomSheet>
  );
}
