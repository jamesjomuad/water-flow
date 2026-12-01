import { useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Alert,
  Button,
  EmptyState,
  Skeleton,
  Text,
} from 'panelui-native';
import { History, SearchX } from 'lucide-react-native';
import { ActivityItem } from './ActivityItem';
import { formatDayHeading, toDayKey } from '../../utils/dateTime';

function buildRows(events) {
  const counts = new Map();
  events.forEach((event) => {
    const dayKey = toDayKey(event.timestamp);
    counts.set(dayKey, (counts.get(dayKey) || 0) + 1);
  });

  const rows = [];
  let currentKey = null;

  events.forEach((event) => {
    const dayKey = toDayKey(event.timestamp);
    if (dayKey !== currentKey) {
      currentKey = dayKey;
      rows.push({
        kind: 'day',
        key: `day-${dayKey}`,
        dayKey,
        count: counts.get(dayKey),
      });
    }
    rows.push({ kind: 'event', key: event.id, event });
  });

  return rows;
}

function LoadingState() {
  return (
    <View className="gap-3 py-2">
      <Text size="sm" muted>
        Loading saved activity…
      </Text>
      {[0, 1, 2, 3].map((item) => (
        <Skeleton key={item} className="h-16 w-full rounded-xl" />
      ))}
    </View>
  );
}

function EmptyActivity({ isFiltered, onReset, unavailable }) {
  return (
    <EmptyState size="sm" className="py-8">
      <EmptyState.Media variant="icon">
        {isFiltered ? <SearchX size={22} /> : <History size={22} />}
      </EmptyState.Media>
      <EmptyState.Title>
        {unavailable
          ? 'Activity unavailable'
          : isFiltered
            ? 'No matching events'
            : 'No activity yet'}
      </EmptyState.Title>
      <EmptyState.Description>
        {unavailable
          ? 'Saved activity could not be loaded. Check the error above and try again later.'
          : isFiltered
            ? 'Nothing matches the selected category and date range. Reset the filters or choose a wider range.'
            : 'Pump and tank events appear here as the simulation runs.'}
      </EmptyState.Description>
      {isFiltered && onReset ? (
        <EmptyState.Content>
          <Button variant="outline" size="sm" onPress={onReset}>
            Reset filters
          </Button>
        </EmptyState.Content>
      ) : null}
    </EmptyState>
  );
}

export function ActivityTimeline({
  events,
  loaded,
  error,
  hasMore,
  header,
  onEndReached,
  onSelect,
  isFiltered,
  onReset,
}) {
  const insets = useSafeAreaInsets();
  const rows = useMemo(() => buildRows(events), [events]);

  const listHeader = (
    <View className="gap-4">
      {header}
      {error ? (
        <Alert variant="destructive">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Activity could not be loaded</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}
    </View>
  );

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: Math.max(insets.bottom, 24) + 24,
        paddingHorizontal: 16,
      }}
      data={rows}
      keyExtractor={(item) => item.key}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={
        !loaded ? (
          <LoadingState />
        ) : error ? (
          <EmptyActivity unavailable />
        ) : (
          <EmptyActivity isFiltered={isFiltered} onReset={onReset} />
        )
      }
      ListFooterComponent={
        hasMore ? (
          <Text size="xs" muted className="py-4 text-center">
            Scroll for older events
          </Text>
        ) : null
      }
      renderItem={({ item }) => {
        if (item.kind === 'day') {
          return (
            <View className="flex-row items-baseline justify-between border-b border-border pb-2 pt-6">
              <Text
                size="xs"
                weight="medium"
                muted
                className="uppercase tracking-wider"
              >
                {formatDayHeading(item.dayKey)}
              </Text>
              <Text size="xs" muted>
                {item.count} {item.count === 1 ? 'event' : 'events'}
              </Text>
            </View>
          );
        }

        return (
          <View className="border-b border-border">
            <ActivityItem event={item.event} onPress={onSelect} />
          </View>
        );
      }}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      keyboardShouldPersistTaps="handled"
    />
  );
}
