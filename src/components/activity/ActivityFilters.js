import { View } from 'react-native';
import { Button, Card, Chip, Text } from 'panelui-native';
import {
  ACTIVITY_CATEGORY_FILTERS,
  ACTIVITY_DATE_RANGES,
  DEFAULT_ACTIVITY_FILTERS,
} from '../../constants/activityEvents';

function FilterRow({ label, options, value, onChange }) {
  return (
    <View className="gap-2">
      <Text size="xs" weight="medium" muted className="uppercase tracking-wider">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => (
          <Chip
            key={option.value}
            size="sm"
            selected={value === option.value}
            onPress={() => onChange(option.value)}
          >
            {option.label}
          </Chip>
        ))}
      </View>
    </View>
  );
}

/** Category and date filters, applied together by the activity service. */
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
    <Card>
      <Card.Content className="gap-4">
        <FilterRow
          label="Category"
          options={ACTIVITY_CATEGORY_FILTERS}
          value={category}
          onChange={onCategoryChange}
        />
        <FilterRow
          label="Date range"
          options={ACTIVITY_DATE_RANGES}
          value={range}
          onChange={onRangeChange}
        />
        <View className="flex-row items-center justify-between gap-2">
          <Text size="xs" muted>
            {totalMatches} matching {totalMatches === 1 ? 'event' : 'events'}
          </Text>
          <Button
            size="sm"
            variant="ghost"
            disabled={!isFiltered}
            onPress={onReset}
            accessibilityLabel={`Reset filters to ${DEFAULT_ACTIVITY_FILTERS.range} and all categories`}
          >
            Reset filters
          </Button>
        </View>
      </Card.Content>
    </Card>
  );
}
