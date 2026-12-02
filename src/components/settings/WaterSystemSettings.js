import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, View } from 'react-native';
import {
  Alert,
  Button,
  Dialog,
  Separator,
  Text,
  toast,
} from 'panelui-native';
import {
  ArrowUpToLine,
  Container,
  Gauge,
  RotateCcw,
  Save,
} from 'lucide-react-native';
import { PUMP_RUNTIME_NOTE } from '../../constants/configuration';
import { useConfigStore } from '../../stores/configStore';
import { validateConfigurationDraft } from '../../utils/configuration';
import { ConfigurationField } from './ConfigurationField';
import { ConfigurationSection } from './ConfigurationSection';

function fieldKey(section, field) {
  return `${section}.${field}`;
}

export function WaterSystemSettings() {
  const draft = useConfigStore((state) => state.draft);
  const loaded = useConfigStore((state) => state.loaded);
  const saving = useConfigStore((state) => state.saving);
  const error = useConfigStore((state) => state.error);
  const isDirty = useConfigStore((state) => state.isDirty);
  const updateDraftValue = useConfigStore((state) => state.updateDraftValue);
  const discardDraft = useConfigStore((state) => state.discardDraft);
  const saveDraft = useConfigStore((state) => state.saveDraft);
  const resetToDefaults = useConfigStore((state) => state.resetToDefaults);

  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const validation = useMemo(
    () => validateConfigurationDraft(draft),
    [draft]
  );
  const editable = loaded && !saving;

  const markTouched = useCallback((section, field) => {
    setTouched((previous) => ({
      ...previous,
      [fieldKey(section, field)]: true,
    }));
  }, []);

  const errorFor = useCallback(
    (section, field) => {
      const key = fieldKey(section, field);
      return submitted || touched[key] ? validation.errors[key] : undefined;
    },
    [submitted, touched, validation.errors]
  );

  const handleChange = useCallback(
    (section, field) => (value) => {
      updateDraftValue(section, field, value);
    },
    [updateDraftValue]
  );

  const handleBlur = useCallback(
    (section, field) => () => {
      markTouched(section, field);
    },
    [markTouched]
  );

  const clearFormFeedback = useCallback(() => {
    setTouched({});
    setSubmitted(false);
  }, []);

  const handleSave = useCallback(async () => {
    setSubmitted(true);

    if (!validation.valid) {
      const firstError = validation.errors[Object.keys(validation.errors)[0]];
      toast.show({
        variant: 'destructive',
        label: 'Check your settings',
        description: firstError,
      });
      return;
    }

    const result = await saveDraft();

    if (!result.ok) {
      toast.show({
        variant: 'destructive',
        label: 'Configuration not saved',
        description: result.error,
      });
      return;
    }

    if (result.unchanged) {
      toast.show({
        variant: 'info',
        label: 'No changes to save',
        description: 'The saved configuration already matches these values.',
      });
      return;
    }

    clearFormFeedback();
    toast.show({
      variant: 'success',
      label: 'Configuration saved',
      description:
        'Dashboard, simulation, and pump safety now use the updated values.',
    });
  }, [clearFormFeedback, saveDraft, validation]);

  const handleDiscard = useCallback(() => {
    discardDraft();
    clearFormFeedback();
    setDiscardOpen(false);
    toast.show({
      variant: 'info',
      label: 'Changes discarded',
      description: 'The saved configuration is back in the form.',
    });
  }, [clearFormFeedback, discardDraft]);

  const handleReset = useCallback(async () => {
    setResetOpen(false);
    const result = await resetToDefaults();

    if (!result.ok) {
      toast.show({
        variant: 'destructive',
        label: 'Defaults not restored',
        description: result.error,
      });
      return;
    }

    clearFormFeedback();
    toast.show({
      variant: 'success',
      label: 'Defaults restored',
      description:
        'Ground tank, elevated tank, and pump settings are back to their defaults.',
    });
  }, [clearFormFeedback, resetToDefaults]);

  useEffect(() => {
    if (!isDirty || discardOpen) return undefined;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setDiscardOpen(true);
        return true;
      }
    );

    return () => subscription.remove();
  }, [discardOpen, isDirty]);

  const validationMessages =
    submitted && !validation.valid ? Object.values(validation.errors) : [];

  return (
    <View className="gap-4">
      <View className="gap-1">
        <Text size="sm" weight="medium" muted className="uppercase tracking-wider">
          Water System
        </Text>
        <Text size="sm" muted>
          Capacities, safety thresholds, and pump ratings used throughout the
          app.
        </Text>
      </View>

      {!loaded ? (
        <Alert variant="info">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Loading saved settings</Alert.Title>
            <Alert.Description>
              Fields unlock when the saved configuration has been read.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {isDirty ? (
        <Alert variant="warning">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Unsaved changes</Alert.Title>
            <Alert.Description>
              Save or discard before leaving this screen. Your draft stays here
              while you switch tabs.
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {error ? (
        <Alert variant="destructive">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Configuration storage</Alert.Title>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      <ConfigurationSection
        icon={Container}
        tone="info"
        title="Ground Tank"
        description="Source tank and low-water protection."
        badge="Safety"
      >
        <ConfigurationField
          label="Tank name"
          description="Shown on the Dashboard and in activity records."
          value={draft.groundTank.name}
          onChangeText={handleChange('groundTank', 'name')}
          onBlur={handleBlur('groundTank', 'name')}
          errorMessage={errorFor('groundTank', 'name')}
          editable={editable}
        />

        <ConfigurationField
          label="Capacity"
          unit="L"
          description="Used for the liter readout on the Dashboard."
          value={draft.groundTank.capacityLiters}
          onChangeText={handleChange('groundTank', 'capacityLiters')}
          onBlur={handleBlur('groundTank', 'capacityLiters')}
          errorMessage={errorFor('groundTank', 'capacityLiters')}
          keyboardType="number-pad"
          autoCapitalize="none"
          placeholder="1000"
          editable={editable}
        />

        <Separator />

        <Text size="xs" muted className="uppercase tracking-wider">
          Low-water safety
        </Text>

        <ConfigurationField
          label="Cutoff threshold"
          unit="%"
          description="The pump cannot start or keep running at or below this level."
          value={draft.groundTank.lowWaterCutoffPercent}
          onChangeText={handleChange('groundTank', 'lowWaterCutoffPercent')}
          onBlur={handleBlur('groundTank', 'lowWaterCutoffPercent')}
          errorMessage={errorFor('groundTank', 'lowWaterCutoffPercent')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="20"
          editable={editable}
        />

        <ConfigurationField
          label="Warning threshold"
          unit="%"
          description="The Dashboard shows a low-water warning at or below this level."
          value={draft.groundTank.lowWaterWarningPercent}
          onChangeText={handleChange('groundTank', 'lowWaterWarningPercent')}
          onBlur={handleBlur('groundTank', 'lowWaterWarningPercent')}
          errorMessage={errorFor('groundTank', 'lowWaterWarningPercent')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="30"
          editable={editable}
        />
      </ConfigurationSection>

      <ConfigurationSection
        icon={ArrowUpToLine}
        tone="primary"
        title="Elevated Tank"
        description="Destination tank and overflow protection."
        badge="Safety"
      >
        <ConfigurationField
          label="Tank name"
          description="Shown on the Dashboard and in activity records."
          value={draft.elevatedTank.name}
          onChangeText={handleChange('elevatedTank', 'name')}
          onBlur={handleBlur('elevatedTank', 'name')}
          errorMessage={errorFor('elevatedTank', 'name')}
          editable={editable}
        />

        <ConfigurationField
          label="Capacity"
          unit="L"
          description="Used for the liter readout on the Dashboard."
          value={draft.elevatedTank.capacityLiters}
          onChangeText={handleChange('elevatedTank', 'capacityLiters')}
          onBlur={handleBlur('elevatedTank', 'capacityLiters')}
          errorMessage={errorFor('elevatedTank', 'capacityLiters')}
          keyboardType="number-pad"
          autoCapitalize="none"
          placeholder="1000"
          editable={editable}
        />

        <Separator />

        <Text size="xs" muted className="uppercase tracking-wider">
          Overflow protection
        </Text>

        <ConfigurationField
          label="Target stop level"
          unit="%"
          description="The pump always stops at this level. Lowering it cannot disable overflow protection."
          value={draft.elevatedTank.targetStopPercent}
          onChangeText={handleChange('elevatedTank', 'targetStopPercent')}
          onBlur={handleBlur('elevatedTank', 'targetStopPercent')}
          errorMessage={errorFor('elevatedTank', 'targetStopPercent')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="90"
          editable={editable}
        />

        <ConfigurationField
          label="High-water warning"
          unit="%"
          description="The Dashboard shows a near-full warning at or above this level."
          value={draft.elevatedTank.highWaterWarningPercent}
          onChangeText={handleChange('elevatedTank', 'highWaterWarningPercent')}
          onBlur={handleBlur('elevatedTank', 'highWaterWarningPercent')}
          errorMessage={errorFor('elevatedTank', 'highWaterWarningPercent')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="80"
          editable={editable}
        />
      </ConfigurationSection>

      <ConfigurationSection
        icon={Gauge}
        tone="success"
        title="Pump"
        description="Hardware ratings for the transfer pump."
        badge="Simulated"
      >
        <ConfigurationField
          label="Pump name"
          description="Shown on the Dashboard pump card."
          value={draft.pump.name}
          onChangeText={handleChange('pump', 'name')}
          onBlur={handleBlur('pump', 'name')}
          errorMessage={errorFor('pump', 'name')}
          editable={editable}
        />

        <Text size="xs" muted className="uppercase tracking-wider">
          Hardware specifications
        </Text>

        <ConfigurationField
          label="Rated voltage"
          unit="V DC"
          description="Nameplate rating. It does not control pump operation."
          value={draft.pump.voltageVolts}
          onChangeText={handleChange('pump', 'voltageVolts')}
          onBlur={handleBlur('pump', 'voltageVolts')}
          errorMessage={errorFor('pump', 'voltageVolts')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="24"
          editable={editable}
        />

        <ConfigurationField
          label="Rated power"
          unit="W"
          description="Nameplate rating. It does not control pump operation."
          value={draft.pump.powerWatts}
          onChangeText={handleChange('pump', 'powerWatts')}
          onBlur={handleBlur('pump', 'powerWatts')}
          errorMessage={errorFor('pump', 'powerWatts')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="120"
          editable={editable}
        />

        <ConfigurationField
          label="Rated current"
          unit="A"
          description="Nameplate rating. It does not control pump operation."
          value={draft.pump.currentAmps}
          onChangeText={handleChange('pump', 'currentAmps')}
          onBlur={handleBlur('pump', 'currentAmps')}
          errorMessage={errorFor('pump', 'currentAmps')}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          placeholder="5"
          editable={editable}
        />

        <Separator />

        <Text size="xs" muted className="uppercase tracking-wider">
          Operational protection
        </Text>

        <Alert variant="info">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>No maximum runtime setting</Alert.Title>
            <Alert.Description>{PUMP_RUNTIME_NOTE}</Alert.Description>
          </Alert.Content>
        </Alert>
      </ConfigurationSection>

      {validationMessages.length > 0 ? (
        <Alert variant="destructive">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>Fix these settings</Alert.Title>
            {validationMessages.map((message) => (
              <Text key={message} size="sm">
                {message}
              </Text>
            ))}
          </Alert.Content>
        </Alert>
      ) : null}

      <View className="gap-3">
        <View className="flex-row items-center gap-2">
          <Button
            className="flex-1"
            onPress={handleSave}
            loading={saving}
            disabled={!isDirty || saving || !loaded}
            startContent={<Save size={16} />}
            accessibilityLabel="Save water system configuration"
          >
            Save changes
          </Button>
          {isDirty ? (
            <Button
              variant="outline"
              onPress={() => setDiscardOpen(true)}
              disabled={saving}
              accessibilityLabel="Discard unsaved configuration changes"
            >
              Discard
            </Button>
          ) : null}
        </View>

        <Button
          variant="ghost"
          onPress={() => setResetOpen(true)}
          disabled={saving || !loaded}
          startContent={<RotateCcw size={14} />}
          accessibilityLabel="Reset water system configuration to defaults"
        >
          Reset to defaults
        </Button>
      </View>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <Dialog.Content>
          <Dialog.Title>Reset water system settings?</Dialog.Title>
          <Dialog.Description>
            Ground tank, elevated tank, and pump settings return to their
            built-in defaults. Saved values are replaced and the Dashboard
            updates immediately.
          </Dialog.Description>
          <Dialog.Footer>
            <Button variant="outline" onPress={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onPress={handleReset}
              loading={saving}
              disabled={saving}
            >
              Reset defaults
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>

      <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <Dialog.Content>
          <Dialog.Title>Discard unsaved changes?</Dialog.Title>
          <Dialog.Description>
            Your edited values have not been saved. The form will return to the
            saved configuration.
          </Dialog.Description>
          <Dialog.Footer>
            <Button variant="outline" onPress={() => setDiscardOpen(false)}>
              Keep editing
            </Button>
            <Button variant="destructive" onPress={handleDiscard}>
              Discard
            </Button>
          </Dialog.Footer>
        </Dialog.Content>
      </Dialog>
    </View>
  );
}
