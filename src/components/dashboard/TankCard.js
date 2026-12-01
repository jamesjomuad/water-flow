import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Card, Text } from 'panelui-native';
import { Droplets } from 'lucide-react-native';
import { DEVICE_CONFIG } from '../../constants/deviceConfig';
import { useTankStore } from '../../stores/tankStore';
import { TankVisualization } from './TankVisualization';

function formatLiters(percent, capacity) {
  return Math.round((Math.max(0, Math.min(100, percent)) / 100) * capacity);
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

function getTankStatus(level, elevated, stopPercent, lowPercent) {
  if (elevated && level >= stopPercent) {
    return {
      label: 'Stop level',
      variant: 'destructive',
      helper: `Pump stops at ${stopPercent}%.`,
    };
  }

  if (elevated && level >= stopPercent - 10) {
    return {
      label: 'Near full',
      variant: 'warning',
      helper: `Auto-stop at ${stopPercent}%.`,
    };
  }

  if (!elevated && level <= lowPercent) {
    return {
      label: 'Low water',
      variant: 'warning',
      helper: `Low-water protection at ${lowPercent}%.`,
    };
  }

  return {
    label: 'Normal',
    variant: 'success',
    helper: elevated
      ? `Auto-stop at ${stopPercent}%.`
      : `Low-water protection at ${lowPercent}%.`,
  };
}

export function TankCard({ variant }) {
  const elevated = variant === 'elevated';
  const level = useTankStore((state) => (elevated ? state.elevatedLevel : state.groundLevel));
  const floatState = useTankStore((state) =>
    elevated ? state.elevatedFloat : state.groundFloat
  );
  const infoColor = useCSSVariable('--color-info');

  const tank = elevated ? DEVICE_CONFIG.elevatedTank : DEVICE_CONFIG.groundTank;
  const stopPercent = DEVICE_CONFIG.elevatedTank.autoStopPercent;
  const lowPercent = DEVICE_CONFIG.simulation.lowWaterThresholdPercent;
  const capacity = tank.capacityLiters;
  const liters = formatLiters(level, capacity);
  const status = getTankStatus(
    level,
    elevated,
    stopPercent,
    lowPercent
  );

  return (
    <Card>
      <Card.Header className="px-5 pb-3 pt-5">
        <View className="flex-row items-center gap-3">
          <View className="rounded-xl bg-info-subtle p-2">
            <Droplets size={18} color={infoColor} />
          </View>
          <View className="flex-1 gap-0.5">
            <Card.Title>{tank.label}</Card.Title>
            <Card.Description>{capacity.toLocaleString()} L capacity</Card.Description>
          </View>
          <Badge size="sm" variant={status.variant}>
            {status.label}
          </Badge>
        </View>
      </Card.Header>

      <Card.Content className="px-5 pb-5 pt-0">
        <View className="flex-row items-center gap-4">
          <View className="w-[104px]">
            <TankVisualization
              level={level}
              label={tank.label}
              thresholdPercent={elevated ? stopPercent : undefined}
              lowWaterThresholdPercent={elevated ? undefined : lowPercent}
              variant={variant}
              height={132}
              showValue={false}
              showCaption={false}
            />
          </View>

          <View className="flex-1 gap-2">
            <View className="flex-row items-baseline gap-1">
              <Text size="3xl" weight="bold">
                {Math.round(level)}%
              </Text>
              <Text size="sm" muted>
                full
              </Text>
            </View>

            <Text size="sm" muted>
              {liters.toLocaleString()} L stored
            </Text>

            <View className="flex-row flex-wrap gap-1.5">
              <Badge size="sm" variant="outline">
                Float: {floatLabel(floatState)}
              </Badge>
              {elevated ? (
                <Badge size="sm" variant={level >= stopPercent ? 'destructive' : 'secondary'}>
                  {stopPercent}% stop
                </Badge>
              ) : null}
            </View>

            <Text size="xs" muted>
              {status.helper}
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}
