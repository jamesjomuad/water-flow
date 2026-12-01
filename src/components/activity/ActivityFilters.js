import { ScrollView, View } from 'react-native';
import { Button, Chip, Text } from 'panelui-native';
import {
  ACTIVITY_CATEGORY_FILTERS,
  ACTIVITY_DATE_RANGES,
} from '../../constants/activityEvents';

function FilterRow({ label, options, value, onChange, accessibilityLabel }) {
  return (
    <View className="gap-1.5">
      <Text size="xs" muted className="uppercase tracking-wider">
        {label}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityLabel={accessibilityLabel}
        contentContainerStyle={{ gap: 8, paddingRight: 16 }}
      >
        {options.map((option) => (
          <Chip
            key={option.value}
            size="lg"
            selected={value === option.value}
            onPress={() => onChange(option.value)}
            hitSlop={8}
            accessibilityLabel={`Filter by ${option.label}`}
          >
            {option.label}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );
}

export function ActivityFilters({
  category,
  range,
  totalMatches,
  isFiltered,
  onCategoryChange,
  onRangeChange,
  onReset,
}) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center gap-3">
        <Text size="sm" weight="medium" className="flex-1">
          {totalMatches} {totalMatches === 1 ? 'event' : 'events'}
        </Text>
        {isFiltered ? (
          <Button
            variant="ghost"
            size="sm"
            onPress={onReset}
            accessibilityLabel="Reset activity filters"
          >
            Reset
          </Button>
        ) : null}
      </View>

      <FilterRow
        label="Category"
        options={ACTIVITY_CATEGORY_FILTERS}
        value={category}
        onChange={onCategoryChange}
        accessibilityLabel="Activity category filter"
      />
      <FilterRow
        label="Date range"
        options={ACTIVITY_DATE_RANGES}
        value={range}
        onChange={onRangeChange}
        accessibilityLabel="Activity date range filter"
      />
    </View>
  );
}
