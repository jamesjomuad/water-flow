import { View } from 'react-native';
import { Kpi } from 'panelui-native';

function SummaryKpi({ title, value }) {
  return (
    <View className="min-w-[45%] flex-1">
      <Kpi>
        <Kpi.Header>
          <Kpi.Title>{title}</Kpi.Title>
        </Kpi.Header>
        <Kpi.Content>
          <Kpi.Value>{String(value)}</Kpi.Value>
        </Kpi.Content>
      </Kpi>
    </View>
  );
}

/** Today's totals, calculated from the stored records. */
export function ActivitySummary({ summary }) {
  const alerts = summary.warningsToday + summary.errorsToday;

  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <SummaryKpi title="Events today" value={summary.totalToday} />
        <SummaryKpi title="Pump starts" value={summary.pumpStartsToday} />
      </View>
      <View className="flex-row gap-3">
        <SummaryKpi title="Pump stops" value={summary.pumpStopsToday} />
        <SummaryKpi title="Warnings & errors" value={alerts} />
      </View>
    </View>
  );
}
