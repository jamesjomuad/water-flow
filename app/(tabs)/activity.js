import { View } from 'react-native';
import { Alert, Badge, Text } from 'panelui-native';
import { ActivityTimeline } from '../../src/components/activity/ActivityTimeline';
import { ActivitySummary } from '../../src/components/activity/ActivitySummary';
import { ActivityFilters } from '../../src/components/activity/ActivityFilters';
import { ActivityDetails } from '../../src/components/activity/ActivityDetails';
import { useActivity } from '../../src/hooks/useActivity';

export default function ActivityScreen() {
  const activity = useActivity();

  const header = (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="flex-1">
          <Text size="xs" muted className="uppercase tracking-wider">
            WaterFlow
          </Text>
          <Text size="3xl" weight="bold">
            Activity
          </Text>
        </View>
        <Badge variant="info">Simulation</Badge>
      </View>

      <Alert variant="info">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>Simulated controller</Alert.Title>
          <Alert.Description>
            Records come from the simulated device. No physical ESP32 or pump is
            connected.
          </Alert.Description>
        </Alert.Content>
      </Alert>

      <ActivitySummary summary={activity.summary} />

      <ActivityFilters
        category={activity.category}
        range={activity.range}
        totalMatches={activity.totalMatches}
        isFiltered={activity.isFiltered}
        onCategoryChange={activity.setCategory}
        onRangeChange={activity.setRange}
        onReset={activity.resetFilters}
      />
    </View>
  );

  return (
    <>
      <ActivityTimeline
        events={activity.events}
        loaded={activity.loaded}
        error={activity.error}
        hasMore={activity.hasMore}
        header={header}
        onEndReached={activity.loadMore}
        onSelect={activity.selectEvent}
        isFiltered={activity.isFiltered}
        onReset={activity.resetFilters}
      />
      <ActivityDetails
        event={activity.selectedEvent}
        open={Boolean(activity.selectedEvent)}
        onOpenChange={(open) => {
          if (!open) activity.clearSelection();
        }}
      />
    </>
  );
}
