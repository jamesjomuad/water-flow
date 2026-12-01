import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert, EmptyState, Skeleton, Text } from 'panelui-native';
import { History } from 'lucide-react-native';
import { ActivityItem } from './ActivityItem';
import { formatDayHeading, toDayKey } from '../../utils/dateTime';

function buildRows(events) {
  const perDay = new Map();
  for (const event of events) {
    const key = toDayKey(event.timestamp);
    perDay.set(key, (perDay.get(key) || 0) + 1);
  }

  const rows = [];
  let lastKey = null;

  for (const event of events) {
    const key = toDayKey(event.timestamp);
    if (key !== lastKey) {
      rows.push({ kind: 'day', key, count: perDay.get(key) || 0 });
      lastKey = key;
    }
    rows.push({ kind: 'event', key: event.id, event });
  }

  return rows;
}

function LoadingState() {
  return (
    <View className="gap-3 py-4">
      <Text size="sm" muted>
        Loading activity…
      </Text>
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-1/2" />
    </View>
  );
}

function EmptyActivity() {
  return (
    <EmptyState size="sm">
      <EmptyState.Media variant="icon">
        <History size={22} />
      </EmptyState.Media>
      <EmptyState.Title>No matching activity</EmptyState.Title>
      <EmptyState.Description>
        Pump and tank events appear here as the simulation runs. Try a wider date range or reset
        the filters.
      </EmptyState.Description>
    </EmptyState>
  );
}

/**
 * Grouped, newest-first history. The list is virtualised because the stored
 * log can hold hundreds of records; day headings are flattened into the same
 * data array so a single `FlatList` renders the whole page.
 */
export function ActivityTimeline({
  events,
  loaded,
  error,
  hasMore,
  header,
  onEndReached,
  onSelect,
}) {
  const insets = useSafeAreaInsets();
  const rows = useMemo(() => buildRows(events), [events]);

  const listHeader = (
    <View className="gap-4">
      {header}
      {error ? (
        <Alert variant="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      data={rows}
      keyExtractor={(row) => (row.kind === 'day' ? `day-${row.key}` : row.key)}
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        paddingHorizontal: 16,
      }}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={!loaded ? <LoadingState /> : <EmptyActivity />}
      ListFooterComponent={
        hasMore ? (
          <Text size="xs" muted className="py-4 text-center">
            Scroll for older events
          </Text>
        ) : null
      }
      renderItem={({ item }) =>
        item.kind === 'day' ? (
          <View className="flex-row items-baseline justify-between pt-5 pb-2">
            <Text size="sm" weight="medium" muted className="uppercase tracking-wider">
              {formatDayHeading(item.key)}
            </Text>
            <Text size="xs" muted>
              {item.count} {item.count === 1 ? 'event' : 'events'}
            </Text>
          </View>
        ) : (
          <ActivityItem event={item.event} onPress={() => onSelect(item.event)} />
        )
      }
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      keyboardShouldPersistTaps="handled"
    />
  );
}
