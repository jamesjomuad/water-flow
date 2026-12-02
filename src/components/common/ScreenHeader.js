import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Text } from 'panelui-native';

/**
 * Shared page heading. Every tab uses the same eyebrow, icon tile, title
 * scale, and badge placement so the app reads as one product rather than
 * four screens written at different times.
 */
export function ScreenHeader({
  icon: Icon,
  eyebrow = 'WaterFlow',
  title,
  badgeLabel,
  badgeVariant = 'info',
  description,
}) {
  const infoColor = useCSSVariable('--color-info');

  return (
    <View className="gap-1">
      <View className="flex-row items-center gap-3">
        <View className="rounded-2xl bg-info-subtle p-3">
          {Icon ? <Icon size={22} color={infoColor} /> : null}
        </View>
        <View className="flex-1">
          <Text size="xs" muted className="uppercase tracking-wider">
            {eyebrow}
          </Text>
          <Text size="3xl" weight="bold">
            {title}
          </Text>
        </View>
        {badgeLabel ? (
          <Badge variant={badgeVariant}>{badgeLabel}</Badge>
        ) : null}
      </View>
      {description ? (
        <Text size="sm" muted>
          {description}
        </Text>
      ) : null}
    </View>
  );
}
