import { View } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { Badge, Card, Text } from 'panelui-native';

const TONES = {
  info: { tile: 'bg-info-subtle', token: '--color-info' },
  primary: { tile: 'bg-primary/10', token: '--color-primary' },
  success: { tile: 'bg-success-subtle', token: '--color-success' },
};

/**
 * Shared shell for the three water system groups. It keeps the section
 * headings, icons, and body spacing identical without nesting one Card inside
 * another.
 */
export function ConfigurationSection({
  icon: Icon,
  tone = 'info',
  title,
  description,
  badge,
  children,
}) {
  const style = TONES[tone] || TONES.info;
  const iconColor = useCSSVariable(style.token);

  return (
    <Card>
      <Card.Header className="px-5 pb-3 pt-5">
        <View className="flex-row items-center gap-3">
          <View className={`rounded-xl p-2 ${style.tile}`}>
            <Icon size={18} color={iconColor} />
          </View>
          <View className="flex-1">
            <Card.Title>{title}</Card.Title>
            <Card.Description>{description}</Card.Description>
          </View>
          {badge ? (
            <Badge size="sm" variant="outline">
              {badge}
            </Badge>
          ) : null}
        </View>
      </Card.Header>

      <Card.Content className="gap-4 px-5 pb-5 pt-0">{children}</Card.Content>
    </Card>
  );
}
