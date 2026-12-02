import { createDefaultConfiguration } from '../../constants/configuration';
import {
  configToDraft,
  configurationsEqual,
  normalizeStoredConfiguration,
  validateConfigurationDraft,
} from '../../utils/configuration';
import { configurationStorage } from './configStorage';

/**
 * The single boundary for water system configuration.
 *
 * The app only talks to this service, so replacing local persistence with the
 * ESP32 configuration API later means changing this module, not the screens or
 * the pump safety engine.
 */

let current = createDefaultConfiguration();
let loaded = false;
let error = null;
let loadingPromise = null;
let cachedSnapshot = null;
const listeners = new Set();

function buildSnapshot() {
  return { config: current, loaded, error };
}

function emit() {
  cachedSnapshot = buildSnapshot();
  listeners.forEach((listener) => listener(cachedSnapshot));
}

export const configurationService = {
  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getSnapshot() {
    if (!cachedSnapshot) cachedSnapshot = buildSnapshot();
    return cachedSnapshot;
  },

  getConfig() {
    return current;
  },

  load() {
    if (loaded) return Promise.resolve(current);
    if (loadingPromise) return loadingPromise;

    loadingPromise = configurationStorage
      .load()
      .then((stored) => {
        current = normalizeStoredConfiguration(stored);
        error = null;
      })
      .catch(() => {
        current = createDefaultConfiguration();
        error = 'Saved configuration could not be read. Defaults are in use.';
      })
      .finally(() => {
        loaded = true;
        loadingPromise = null;
        emit();
      });

    return loadingPromise.then(() => current);
  },

  async save(next) {
    const validation = validateConfigurationDraft(configToDraft(next));
    if (!validation.valid) {
      return {
        ok: false,
        error: 'The configuration is not valid. Review the highlighted fields.',
      };
    }

    if (configurationsEqual(validation.values, current)) {
      return { ok: true, config: current };
    }

    try {
      await configurationStorage.save(validation.values);
      current = validation.values;
      error = null;
      loaded = true;
      emit();
      return { ok: true, config: current };
    } catch {
      error = 'Configuration could not be saved. Check device storage and try again.';
      emit();
      return { ok: false, error };
    }
  },

  async resetToDefaults() {
    const defaults = createDefaultConfiguration();
    try {
      await configurationStorage.save(defaults);
      current = defaults;
      error = null;
      loaded = true;
      emit();
      return { ok: true, config: current };
    } catch {
      error = 'Defaults could not be saved. Check device storage and try again.';
      emit();
      return { ok: false, error };
    }
  },
};
