import { create } from 'zustand';
import { createDefaultConfiguration } from '../constants/configuration';
import { activityService } from '../services/activity/activityService';
import { configurationService } from '../services/config/configurationService';
import {
  configToDraft,
  configurationsEqual,
  draftMatchesConfig,
  summarizeConfigurationChange,
  validateConfigurationDraft,
} from '../utils/configuration';

const initialConfig = configurationService.getConfig() || createDefaultConfiguration();

function logConfigurationEvent(type, sections, description) {
  activityService.addEvent({
    type,
    title:
      type === 'configuration_reset'
        ? 'Configuration reset'
        : 'Configuration updated',
    description,
    reason: type === 'configuration_reset' ? 'configuration_reset' : 'configuration_saved',
    metadata: { sections },
  });
}

export const useConfigStore = create((set, get) => ({
  config: initialConfig,
  draft: configToDraft(initialConfig),
  loaded: false,
  saving: false,
  error: null,
  isDirty: false,

  hydrate() {
    return configurationService.load().then((config) => {
      get().syncSnapshot(configurationService.getSnapshot());
      return config;
    });
  },

  syncSnapshot(snapshot) {
    const configChanged = !configurationsEqual(snapshot.config, get().config);

    set((state) => ({
      config: snapshot.config,
      loaded: snapshot.loaded,
      error: snapshot.error ?? null,
      ...(configChanged
        ? { draft: configToDraft(snapshot.config), isDirty: false }
        : {}),
    }));
  },

  updateDraftValue(section, field, value) {
    const draft = {
      ...get().draft,
      [section]: {
        ...get().draft[section],
        [field]: value,
      },
    };

    set({
      draft,
      isDirty: !draftMatchesConfig(draft, get().config),
    });
  },

  discardDraft() {
    set({
      draft: configToDraft(get().config),
      isDirty: false,
    });
  },

  validateDraft() {
    return validateConfigurationDraft(get().draft);
  },

  async saveDraft() {
    const previous = get().config;
    const validation = validateConfigurationDraft(get().draft);

    if (!validation.valid) {
      return { ok: false, validation };
    }

    if (!get().isDirty) {
      return { ok: true, unchanged: true };
    }

    set({ saving: true, error: null });
    const result = await configurationService.save(validation.values);

    if (!result.ok) {
      set({ saving: false, error: result.error });
      return result;
    }

    const sections = summarizeConfigurationChange(previous, result.config);
    if (sections.length > 0) {
      logConfigurationEvent(
        'configuration_updated',
        sections,
        'Water system configuration updated from Settings.'
      );
    }

    set({
      config: result.config,
      draft: configToDraft(result.config),
      saving: false,
      isDirty: false,
      error: null,
    });

    return { ...result, sections };
  },

  async resetToDefaults() {
    const previous = get().config;
    set({ saving: true, error: null });
    const result = await configurationService.resetToDefaults();

    if (!result.ok) {
      set({ saving: false, error: result.error });
      return result;
    }

    const sections = summarizeConfigurationChange(previous, result.config);
    if (sections.length > 0) {
      logConfigurationEvent(
        'configuration_reset',
        sections,
        'Water system configuration reset to defaults from Settings.'
      );
    }

    set({
      config: result.config,
      draft: configToDraft(result.config),
      saving: false,
      isDirty: false,
      error: null,
    });

    return { ...result, sections };
  },
}));
