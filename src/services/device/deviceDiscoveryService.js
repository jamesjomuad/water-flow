import { DeviceHttpError, requestDeviceJson } from './deviceHttp';

export const WATERFLOW_MDNS_URL = 'http://waterflow.local';
export const SUPPORTED_DEVICE_API_VERSION = 1;

export class DeviceDiscoveryError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'DeviceDiscoveryError';
    this.code = code;
  }
}

export function isIpv4Address(value) {
  if (typeof value !== 'string') return false;
  const parts = value.split('.');
  return (
    parts.length === 4 &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) >= 0 && Number(part) <= 255) &&
    value !== '0.0.0.0' &&
    value !== '255.255.255.255'
  );
}

function parseDevice(data) {
  if (
    data === null ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    (data.type !== undefined && data.type !== 'waterflow_device') ||
    typeof data.deviceId !== 'string' ||
    !data.deviceId.trim() ||
    typeof data.name !== 'string' ||
    !data.name.trim() ||
    !isIpv4Address(data.ip) ||
    data.apiVersion !== SUPPORTED_DEVICE_API_VERSION ||
    typeof data.firmwareVersion !== 'string' ||
    !data.firmwareVersion.trim()
  ) {
    throw new DeviceHttpError(
      'incompatible_device',
      'The response is not a compatible WaterFlow controller.'
    );
  }

  return {
    deviceId: data.deviceId,
    name: data.name,
    ip: data.ip,
    apiVersion: data.apiVersion,
    firmwareVersion: data.firmwareVersion,
  };
}

async function verifyCandidate(baseUrl, { signal, requestJson, expectedDeviceId }) {
  const rawDevice = await requestJson(`${baseUrl}/api/device`, { signal });
  const device = parseDevice(rawDevice);
  if (expectedDeviceId && device.deviceId !== expectedDeviceId) {
    throw new DeviceHttpError(
      'incompatible_device',
      'A different controller responded than the one previously configured.'
    );
  }
  return { ...device, baseUrl: `http://${device.ip}` };
}

async function unsupportedUdpDiscovery() {
  return { supported: false };
}

export function createDeviceDiscoveryService({
  requestJson = requestDeviceJson,
  udpDiscovery = unsupportedUdpDiscovery,
} = {}) {
  return {
    async discover({ signal, lastKnownIp, expectedDeviceId } = {}) {
      const udpResult = await udpDiscovery({ signal });
      let incompatibleDeviceFound = false;
      if (udpResult?.supported && isIpv4Address(udpResult.device?.ip)) {
        try {
          return await verifyCandidate(`http://${udpResult.device.ip}`, {
            signal,
            requestJson,
            expectedDeviceId,
          });
        } catch {
          if (signal?.aborted) throw new DeviceDiscoveryError('cancelled', 'Discovery was cancelled.');
        }
      }

      try {
        return await verifyCandidate(WATERFLOW_MDNS_URL, {
          signal,
          requestJson,
          expectedDeviceId,
        });
      } catch (error) {
        if (signal?.aborted) {
          throw new DeviceDiscoveryError('cancelled', 'Discovery was cancelled.');
        }
        if (error?.code === 'incompatible_device') incompatibleDeviceFound = true;
      }

      if (isIpv4Address(lastKnownIp)) {
        try {
          return await verifyCandidate(`http://${lastKnownIp}`, {
            signal,
            requestJson,
            expectedDeviceId,
          });
        } catch (error) {
          if (signal?.aborted) {
            throw new DeviceDiscoveryError('cancelled', 'Discovery was cancelled.');
          }
          if (error?.code === 'incompatible_device') incompatibleDeviceFound = true;
        }
      }

      if (incompatibleDeviceFound) {
        throw new DeviceDiscoveryError(
          'incompatible_device',
          'A device responded, but its identity does not match the configured WaterFlow controller.'
        );
      }

      if (!udpResult?.supported) {
        throw new DeviceDiscoveryError(
          'unsupported',
          'Automatic LAN discovery is limited in Expo Go. A development build with a supported discovery module may be required.'
        );
      }

      throw new DeviceDiscoveryError(
        'not_found',
        'The controller was not found. Make sure the phone and controller are on the same Wi-Fi network.'
      );
    },
  };
}

export const deviceDiscoveryService = createDeviceDiscoveryService();
