import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceHttpError, requestDeviceJson } from './deviceHttp';
import {
  isIpv4Address,
  SUPPORTED_DEVICE_API_VERSION,
} from './deviceDiscoveryService';

export const DEVICE_CONNECTION_STORAGE_KEY = 'waterflow.device-connection.v1';

function normalizeDevice(device) {
  if (
    !device ||
    typeof device.deviceId !== 'string' ||
    !device.deviceId.trim() ||
    typeof device.name !== 'string' ||
    !device.name.trim() ||
    !isIpv4Address(device.ip) ||
    device.apiVersion !== SUPPORTED_DEVICE_API_VERSION ||
    typeof device.firmwareVersion !== 'string' ||
    !device.firmwareVersion.trim()
  ) {
    throw new DeviceHttpError(
      'invalid_device',
      'Device details are incomplete or use an unsupported API version.'
    );
  }

  return {
    deviceId: device.deviceId,
    name: device.name,
    ip: device.ip,
    apiVersion: device.apiVersion,
    firmwareVersion: device.firmwareVersion,
    baseUrl: `http://${device.ip}`,
    configuredAt:
      typeof device.configuredAt === 'string' ? device.configuredAt : new Date().toISOString(),
  };
}

export function createDeviceConnectionService({
  storage = AsyncStorage,
  requestJson = requestDeviceJson,
} = {}) {
  return {
    async load() {
      const stored = await storage.getItem(DEVICE_CONNECTION_STORAGE_KEY);
      if (stored === null) return null;

      let parsed;
      try {
        parsed = JSON.parse(stored);
      } catch {
        throw new DeviceHttpError(
          'invalid_saved_device',
          'Saved controller details are damaged. Set up the device again.'
        );
      }
      return normalizeDevice(parsed);
    },

    async verifyApiAvailability(device, { signal } = {}) {
      const normalized = normalizeDevice(device);
      const health = await requestJson(`${normalized.baseUrl}/api/health`, { signal });
      if (
        health === null ||
        typeof health !== 'object' ||
        Array.isArray(health) ||
        (health.online !== true && health.status !== 'ok') ||
        (health.apiVersion !== undefined &&
          health.apiVersion !== SUPPORTED_DEVICE_API_VERSION)
      ) {
        throw new DeviceHttpError(
          'unhealthy_device',
          'The WaterFlow controller did not pass its health check.'
        );
      }
      return normalized;
    },

    async save(device) {
      const normalized = normalizeDevice(device);
      const { baseUrl, ...storedDevice } = normalized;
      await storage.setItem(DEVICE_CONNECTION_STORAGE_KEY, JSON.stringify(storedDevice));
      return normalized;
    },
  };
}

export const deviceConnectionService = createDeviceConnectionService();
