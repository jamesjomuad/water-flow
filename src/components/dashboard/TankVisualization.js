import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Text } from 'panelui-native';

export function TankVisualization({
  level = 0,
  label,
  thresholdPercent,
  lowWaterThresholdPercent,
  variant = 'default',
  height = 220,
  showValue = true,
  showCaption = true,
}) {
  const clamped = Math.max(0, Math.min(100, Number(level) || 0));
  const waterPixels = (clamped / 100) * height;
  const reducedMotion = useReducedMotion();
  const isLow = typeof lowWaterThresholdPercent === 'number' && clamped <= lowWaterThresholdPercent;
  const isHigh = typeof thresholdPercent === 'number' && clamped >= thresholdPercent;
  const waterClass = isHigh
    ? 'bg-destructive/70'
    : isLow
      ? 'bg-warning/70'
      : 'bg-info/70';
  const surfaceClass = isHigh
    ? 'bg-destructive'
    : isLow
      ? 'bg-warning'
      : 'bg-info';

  const animatedHeight = useSharedValue(waterPixels);

  useEffect(() => {
    animatedHeight.value = withTiming(waterPixels, {
      duration: reducedMotion ? 0 : 450,
      easing: Easing.out(Easing.cubic),
    });
  }, [animatedHeight, reducedMotion, waterPixels]);

  const waterStyle = useAnimatedStyle(() => ({ height: animatedHeight.value }));

  return (
    <View className="items-center gap-2">
      <View
        className="w-full max-w-[180px] overflow-hidden rounded-b-3xl rounded-t-xl border-2 border-border bg-surface-secondary"
        style={{ height }}
        accessibilityRole="image"
        accessibilityLabel={`${label} water level ${Math.round(clamped)} percent`}
      >
        {showValue ? (
          <View className="absolute inset-x-0 top-3 z-10 items-center">
            <View className="rounded-full bg-background/80 px-2 py-0.5">
              <Text size="xs" weight="medium">
                {Math.round(clamped)}%
              </Text>
            </View>
          </View>
        ) : null}

        {typeof thresholdPercent === 'number' ? (
          <View
            className="absolute inset-x-0 z-10 border-t border-dashed border-warning"
            style={{ bottom: `${thresholdPercent}%` }}
          >
            <View className="absolute right-1 -top-3">
              <Text size="xs" className="text-warning-foreground">
                {thresholdPercent}%
              </Text>
            </View>
          </View>
        ) : null}

        <View className="flex-1 justify-end">
          <Animated.View className={`w-full ${waterClass}`} style={waterStyle}>
            {clamped > 0 ? (
              <View className={`h-1.5 w-full ${surfaceClass} opacity-80`} />
            ) : null}
          </Animated.View>
        </View>
      </View>

      {showCaption ? (
        typeof thresholdPercent === 'number' ? (
          <Text size="xs" muted className="text-center">
            Auto-stop at {thresholdPercent}%
          </Text>
        ) : (
          <Text size="xs" muted className="text-center">
            {variant === 'ground' ? 'Source tank' : 'Storage tank'}
          </Text>
        )
      ) : null}
    </View>
  );
}
