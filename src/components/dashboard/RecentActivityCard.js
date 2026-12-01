import { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, EmptyState, Text } from 'panelui-native';
import { History } from 'lucide-react-native';
import { useActivityStore } from '../../stores/activityStore';
import { ActivityItem } from '../activity/ActivityItem';

const PREVIEW_COUNT = 3;

/**
 * Compact preview of the newest events. Keeps the full timeline on Activity.
 */
export function RecentActivityCard() {
  const router = useRouter();
  const events = useActivityStore((state) => state.events);

  const latest = useMemo(() => events.slice(0, PREVIEW_COUNT), [events]);
  const openActivity = useCallback(() => router.push('/activity'), [router]);

  return (
    <Card>
      <Card.Header className="flex-row items-center justify-between gap-3 px-5 pb-2 pt-5">
        <View className="flex-1">
          <Card.Title>Recent activity</Card.Title>
          <Card.Description>Latest simulated events</Card.Description>
        </View>
        <Button
          variant="ghost"
          size="sm"
          onPress={openActivity}
          accessibilityLabel="View all activity"
        >
          View all
        </Button>
      </Card.Header>

      <Card.Content className="px-2 pb-2 pt-0">
        {latest.length === 0 ? (
          <EmptyState size="sm" className="py-4">
            <EmptyState.Media variant="icon">
              <History size={20} />
            </EmptyState.Media>
            <EmptyState.Title>No events yet</EmptyState.Title>
            <EmptyState.Description>
              Pump and tank events appear here as the simulation runs.
            </EmptyState.Description>
          </EmptyState>
        ) : (
          latest.map((event, index) => (
            <View
              key={event.id}
              className={
                index < latest.length - 1 ? 'border-b border-border' : ''
              }
            >
              <ActivityItem
                event={event}
                variant="preview"
                onPress={openActivity}
              />
            </View>
          ))
        )}

        {latest.length > 0 ? (
          <Text size="xs" muted className="px-3 pb-2 pt-1">
            Showing the {latest.length} newest events.
          </Text>
        ) : null}
      </Card.Content>
    </Card>
  );
}
