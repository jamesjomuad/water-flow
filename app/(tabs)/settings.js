import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Item, PANEL_THEMES, Switch, Text, useThemeMode } from 'panelui-native';
import { useRouter } from 'expo-router';
import { Settings2 } from 'lucide-react-native';
import { ScreenHeader } from '../../src/components/common/ScreenHeader';
import { SystemHealthCard } from '../../src/components/dashboard/SystemHealthCard';
import { WaterSystemSettings } from '../../src/components/settings/WaterSystemSettings';
import { useDeviceStore } from '../../src/stores/deviceStore';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { family, mode, setFamily, toggleMode } = useThemeMode();
  const configuredDevice = useDeviceStore((state) => state.configuredDevice);
  const deviceConnected = useDeviceStore((state) => state.deviceConnected);

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{
        paddingTop: insets.top + 16,
        paddingBottom: 32,
        paddingHorizontal: 16,
        gap: 24,
      }}
    >
      <ScreenHeader
        icon={Settings2}
        title="Settings"
        badgeLabel="Local"
        description="Configure the local device, simulated water system, and theme."
      />

      <Card>
        <Card.Header>
          <Card.Title>WaterFlow controller</Card.Title>
          <Card.Description>
            {configuredDevice
              ? `${configuredDevice.name} · ${configuredDevice.ip} · ${
                  deviceConnected ? 'Verified connection' : 'Saved details; disconnected'
                }`
              : 'No physical ESP32 is connected. Simulation remains available.'}
          </Card.Description>
        </Card.Header>
        <Card.Footer>
          <Button
            variant="outline"
            fullWidth
            onPress={() => router.push('/onboarding')}
          >
            {configuredDevice ? 'Reconnect or change Wi-Fi' : 'Set up device'}
          </Button>
        </Card.Footer>
      </Card>

      <WaterSystemSettings />

      <View className="gap-3">
        <Text size="sm" weight="medium" muted className="uppercase tracking-wider">
          Theme
        </Text>

        {/* Built from PANEL_THEMES rather than a hardcoded list, so a family
            you write yourself appears here as soon as it is registered. */}
        <View className="flex-row gap-4">
          {PANEL_THEMES.map((entry) => {
            const selected = entry.id === family.id;
            return (
              <Pressable
                key={entry.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={entry.name}
                onPress={() => setFamily(entry.id)}
                className="items-center gap-2"
              >
                <View className={selected ? 'rounded-full border-2 border-ring p-0.5' : 'p-0.5'}>
                  <View
                    className="h-10 w-10 rounded-full border border-border"
                    style={{ backgroundColor: entry.swatch[mode === 'dark' ? 1 : 0] }}
                  />
                </View>
                <Text size="sm" muted={!selected}>
                  {entry.name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Card>
          {/* `toggleMode` keeps the current family, so someone in Moon dark
              who taps this lands in Moon light rather than default light. */}
          <Item>
            <Item.Content>
              <Item.Title>Dark mode</Item.Title>
              <Item.Description>Currently {mode}</Item.Description>
            </Item.Content>
            <Item.Actions>
              <Switch
                value={mode === 'dark'}
                onValueChange={toggleMode}
                accessibilityLabel="Dark mode"
                accessibilityHint={`Currently ${mode}`}
              />
            </Item.Actions>
          </Item>
        </Card>
      </View>

      <View className="gap-3">
        <Text size="sm" weight="medium" muted className="uppercase tracking-wider">
          System
        </Text>

        <SystemHealthCard />
      </View>

    </ScrollView>
  );
}
