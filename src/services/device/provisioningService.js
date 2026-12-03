import { DeviceHttpError, requestDeviceJson } from './deviceHttp';

export const DEFAULT_PROVISIONING_BASE_URL =
  process.env.EXPO_PUBLIC_WATERFLOW_SETUP_URL || 'http://192.168.4.1';

const WIFI_STATES = new Set(['setup', 'connecting', 'connected', 'error']);

export class ProvisioningError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ProvisioningError';
    this.code = code;
  }
}

function normalizeBaseUrl(baseUrl) {
  return baseUrl.replace(/\/+$/, '');
}

function getErrorCode(data) {
  return typeof data.errorCode === 'string' ? data.errorCode : '';
}

function mapProvisioningError(code) {
  if (code === 'invalid_credentials' || code === 'ssid_not_found') {
    return new ProvisioningError(
      'invalid_credentials',
      'The ESP32 could not join that Wi-Fi network. Check the network name and password.'
    );
  }
  if (code === 'timeout') {
    return new ProvisioningError(
      'router_timeout',
      'The ESP32 could not connect before the setup timed out.'
    );
  }
  return new ProvisioningError(
    'provisioning_failed',
    'The ESP32 could not connect to the household network.'
  );
}

export function createProvisioningService({
  baseUrl = DEFAULT_PROVISIONING_BASE_URL,
  requestJson = requestDeviceJson,
} = {}) {
  const setupUrl = normalizeBaseUrl(baseUrl);

  return {
    async getWifiStatus({ signal } = {}) {
      const data = await requestJson(`${setupUrl}/api/wifi/status`, { signal });
      if (
        data === null ||
        typeof data !== 'object' ||
        Array.isArray(data) ||
        !WIFI_STATES.has(data.state)
      ) {
        throw new DeviceHttpError(
          'invalid_response',
          'The ESP32 returned an unrecognized provisioning status.'
        );
      }

      if (data.state === 'error') {
        throw mapProvisioningError(getErrorCode(data));
      }

      return { state: data.state };
    },

    async submitCredentials({ ssid, password, signal }) {
      if (typeof ssid !== 'string' || !ssid.trim()) {
        throw new ProvisioningError('invalid_ssid', 'Enter the household Wi-Fi network name.');
      }
      if (typeof password !== 'string' || !password) {
        throw new ProvisioningError('invalid_password', 'Enter the household Wi-Fi password.');
      }

      let data;
      try {
        data = await requestJson(`${setupUrl}/api/wifi/config`, {
          method: 'POST',
          body: { ssid, password },
          signal,
        });
      } catch (error) {
        if (
          error instanceof DeviceHttpError &&
          (error.status === 400 || error.status === 401 || error.status === 422)
        ) {
          throw new ProvisioningError(
            'invalid_credentials',
            'The ESP32 rejected these Wi-Fi details. Check the network name and password.'
          );
        }
        throw error;
      }

      if (data === null || typeof data !== 'object' || data.accepted !== true) {
        throw new DeviceHttpError(
          'invalid_response',
          'The ESP32 did not confirm that it received the Wi-Fi details.'
        );
      }

      return { accepted: true };
    },
  };
}

export const provisioningService = createProvisioningService();
