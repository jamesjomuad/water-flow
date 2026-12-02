import AsyncStorage from '@react-native-async-storage/async-storage';
import { CONFIG_STORAGE_KEY } from '../../constants/configuration';

let writeChain = Promise.resolve();

/**
 * Persists the configuration as one JSON document. Writes are serialised so a
 * save followed by a reset cannot land out of order.
 */
export const configurationStorage = {
  async load() {
    const raw = await AsyncStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  save(config) {
    const raw = JSON.stringify(config);
    writeChain = writeChain
      .catch(() => {})
      .then(() => AsyncStorage.setItem(CONFIG_STORAGE_KEY, raw));
    return writeChain;
  },
};
