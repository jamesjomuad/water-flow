import { Input, Text } from 'panelui-native';

/**
 * One labelled value in the water system form. Values stay as strings while
 * the user types, so invalid input is visible and can be explained instead of
 * being silently discarded by a numeric parser.
 */
export function ConfigurationField({
  label,
  description,
  unit,
  value,
  onChangeText,
  onBlur,
  errorMessage,
  keyboardType = 'default',
  autoCapitalize = 'words',
  maxLength = 40,
  placeholder,
  editable = true,
}) {
  return (
    <Input
      variant="filled"
      label={label}
      description={description}
      errorMessage={errorMessage}
      value={value}
      onChangeText={onChangeText}
      onBlur={onBlur}
      keyboardType={keyboardType}
      autoCapitalize={autoCapitalize}
      autoCorrect={false}
      maxLength={maxLength}
      placeholder={placeholder}
      editable={editable}
      isRequired
      endContent={
        unit ? (
          <Text size="sm" muted>
            {unit}
          </Text>
        ) : undefined
      }
      interactiveContent={false}
    />
  );
}
