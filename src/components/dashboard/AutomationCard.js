/**
 * Automation/schedule card, kept for the future scheduling release.
 * Nothing imports it while pump control is manual only.
 */
import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Card, Item, Separator, Switch, Text } from 'panelui-native';
import { CalendarClock, Clock } from 'lucide-react-native';
import { useConfigStore } from '../../stores/configStore';

export function AutomationCard({
  automationEnabled,
  mode,
  nextSchedule,
  onAutomationChange,
  onModeChange,
}) {
  const target = useConfigStore(
    (state) => state.config.elevatedTank.targetStopPercent
  );
  const infoColor = useCSSVariable('--color-info');
  const mutedColor = useCSSVariable('--color-muted-foreground');
  const auto = mode === 'automatic';

  return (
    <Card>
      <Card.Header className="pb-2">
        <View className="flex-row items-center gap-2">
          <View className="rounded-xl bg-info-subtle p-2">
            <CalendarClock size={18} color={infoColor} />
          </View>
          <View className="flex-1">
            <Card.Title>Automation</Card.Title>
            <Card.Description>Schedule-driven transfer control</Card.Description>
          </View>
          <Badge variant={automationEnabled && auto ? 'success' : 'secondary'}>
            {automationEnabled && auto ? 'Enabled' : 'Disabled'}
          </Badge>
        </View>
      </Card.Header>
      <Card.Content className="gap-1 p-0">
        <Item>
          <Item.Content>
            <Item.Title>Automatic mode</Item.Title>
            <Item.Description>Allow pump to follow schedule and safety rules</Item.Description>
          </Item.Content>
          <Item.Actions>
            <Switch
              value={auto}
              onValueChange={(value) => onModeChange(value ? 'automatic' : 'manual')}
              accessibilityLabel="Automatic mode"
            />
          </Item.Actions>
        </Item>
        <Separator />
        <Item>
          <Item.Content>
            <Item.Title>Automation enabled</Item.Title>
            <Item.Description>Master automation toggle</Item.Description>
          </Item.Content>
          <Item.Actions>
            <Switch
              value={automationEnabled}
              onValueChange={onAutomationChange}
              accessibilityLabel="Automation enabled"
            />
          </Item.Actions>
        </Item>
        <Separator />
        <View className="gap-3 p-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Clock size={14} color={mutedColor} />
              <Text size="sm" muted>
                Next scheduled operation
              </Text>
            </View>
            <Text size="sm" weight="medium" className="flex-1 text-right">
              {nextSchedule?.enabled ? `${nextSchedule.label} · ${nextSchedule.time}` : 'No schedule'}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text size="sm" muted>
              Target elevated tank level
            </Text>
            <Badge variant="info">{target}%</Badge>
          </View>
          <View className="flex-row items-center justify-between">
            <Text size="sm" muted>
              Current automation status
            </Text>
            <Text size="sm" weight="medium">
              {!auto ? 'Manual mode' : automationEnabled ? 'Waiting for schedule / conditions' : 'Automation paused'}
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
