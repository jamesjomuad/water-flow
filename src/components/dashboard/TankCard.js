import { View } from 'react-native';
import { Badge, Card, Meter, Text } from 'panelui-native';
import { Droplets } from 'lucide-react-native';
import { DEVICE_CONFIG } from '../../constants/deviceConfig';
import { useTankStore } from '../../stores/tankStore';
import { TankVisualization } from './TankVisualization';

function formatLiters(percent, capacity) {
  return Math.round((capacity * percent) / 100);
}

function floatLabel(state) {
  if (state === 'low') return 'Low';
  if (state === 'mid') return 'Mid';
  if (state === 'high') return 'High';
  if (state === 'stop') return 'Stop';
  return 'Unknown';
}

function floatVariant(state) {
  if (state === 'low') return 'warning';
  if (state === 'stop') return 'destructive';
  if (state === 'high') return 'success';
  return 'secondary';
}

/**
 * One tank card, subscribed only to the readings it shows.
 * `variant="elevated"` renders the top tank, `variant="ground"` the bottom one.
 */
export function TankCard({ variant }) {
  const elevated = variant === 'elevated';
  const levelPercent = useTankStore((state) => (elevated ? state.elevatedLevel : state.groundLevel));
  const floatState = useTankStore((state) => (elevated ? state.elevatedFloat : state.groundFloat));

  const tank = elevated ? DEVICE_CONFIG.elevatedTank : DEVICE_CONFIG.groundTank;
  const title = tank.label;
  const capacityLiters = tank.capacityLiters;
  const thresholdPercent = elevated ? DEVICE_CONFIG.elevatedTank.autoStopPercent : undefined;
  const lowWaterThresholdPercent = elevated
    ? undefined
    : DEVICE_CONFIG.simulation.lowWaterThresholdPercent;

  const liters = formatLiters(levelPercent, capacityLiters);
  const meterColor =
    typeof thresholdPercent === 'number' && levelPercent >= thresholdPercent
      ? 'destructive'
      : typeof lowWaterThresholdPercent === 'number' && levelPercent <= lowWaterThresholdPercent
        ? 'warning'
        : 'info';

  return (
    <Card className="flex-1">
      <Card.Header className="pb-3">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <View className="rounded-xl bg-info-subtle p-2">
              <Droplets size={18} color="#0ea5e9" />
            </View>
            <View className="flex-1">
              <Card.Title>{title}</Card.Title>
              <Card.Description>{capacityLiters.toLocaleString()} L capacity</Card.Description>
            </View>
          </View>
          <Badge variant={floatVariant(floatState)}>{floatLabel(floatState)}</Badge>
        </View>
      </Card.Header>
      <Card.Content className="gap-4">
        <TankVisualization
          level={levelPercent}
          label={title}
          thresholdPercent={thresholdPercent}
          lowWaterThresholdPercent={lowWaterThresholdPercent}
          variant={variant}
        />

        <View className="gap-2">
          <View className="flex-row items-end justify-between">
            <View>
              <Text size="2xl" weight="bold">
                {Math.round(levelPercent)}%
              </Text>
              <Text size="sm" muted>
                {liters.toLocaleString()} / {capacityLiters.toLocaleString()} L
              </Text>
            </View>
          </View>
          <Meter
            value={levelPercent}
            minValue={0}
            maxValue={100}
            label="Level"
            showValueLabel
            color={meterColor}
            thresholds={
              typeof thresholdPercent === 'number'
                ? [{ from: thresholdPercent, color: 'destructive' }]
                : typeof lowWaterThresholdPercent === 'number'
                  ? [
                      { from: 0, color: 'warning' },
                      { from: lowWaterThresholdPercent + 0.01, color: 'info' },
                    ]
                  : undefined
            }
          />
        </View>

        <View className="flex-row flex-wrap gap-2">
          <Badge variant="outline">Float: {floatLabel(floatState)}</Badge>
          {typeof thresholdPercent === 'number' ? (
            <Badge variant={levelPercent >= thresholdPercent ? 'destructive' : 'secondary'}>
              90% stop
            </Badge>
          ) : null}
        </View>
      </Card.Content>
    </Card>
  );
}
