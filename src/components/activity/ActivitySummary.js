import { View } from 'react-native';
import { Badge, Card, Kpi, Text } from 'panelui-native';

function SummaryMetric({ title, value, tone }) {
  return (
    <Kpi surface={false}>
      <Kpi.Header>
        <Kpi.Title className="text-xs">{title}</Kpi.Title>
      </Kpi.Header>
      <Kpi.Content>
        <Kpi.Value className={tone}>{value}</Kpi.Value>
      </Kpi.Content>
    </Kpi>
  );
}

export function ActivitySummary({ summary }) {
  const alerts = (summary?.warningsToday || 0) + (summary?.errorsToday || 0);

  return (
    <Card>
      <Card.Header className="flex-row items-center justify-between gap-3 px-5 pb-3 pt-5">
        <View className="flex-1">
          <Card.Title>Today</Card.Title>
          <Card.Description>Simulated activity at a glance</Card.Description>
        </View>
        <Badge variant="outline" size="sm">
          Simulated
        </Badge>
      </Card.Header>
      <Card.Content className="px-4 pb-4 pt-0">
        <Kpi.Group orientation="horizontal">
          <SummaryMetric title="Events" value={summary?.totalToday || 0} />
          <SummaryMetric title="Starts" value={summary?.pumpStartsToday || 0} />
          <SummaryMetric title="Stops" value={summary?.pumpStopsToday || 0} />
          <SummaryMetric
            title="Alerts"
            value={alerts}
            tone={alerts > 0 ? 'text-destructive' : undefined}
          />
        </Kpi.Group>
        <Text size="xs" muted className="pt-3">
          Warnings and errors are counted together as alerts.
        </Text>
      </Card.Content>
    </Card>
  );
}
