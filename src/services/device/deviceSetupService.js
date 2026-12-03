import { DeviceDiscoveryError, deviceDiscoveryService } from './deviceDiscoveryService';
import { createAbortError, isNetworkError } from './deviceHttp';
import { deviceConnectionService } from './deviceConnectionService';
import { ProvisioningError, provisioningService } from './provisioningService';

function wait(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }
    const timer = setTimeout(done, ms);
    function done() {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }
    function cancel() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      reject(createAbortError());
    }
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

function statusError(errorCode) {
  if (errorCode === 'invalid_credentials' || errorCode === 'ssid_not_found') {
    return new ProvisioningError(
      'invalid_credentials',
      'The ESP32 could not join that Wi-Fi network. Check the network name and password.'
    );
  }
  if (errorCode === 'timeout') {
    return new ProvisioningError(
      'router_timeout',
      'The ESP32 could not connect before the setup timed out.'
    );
  }
  return new ProvisioningError(
    'provisioning_failed',
    'The ESP32 reported that household Wi-Fi setup failed.'
  );
}

export function createDeviceSetupService({
  provisioning = provisioningService,
  discovery = deviceDiscoveryService,
  connection = deviceConnectionService,
  now = Date.now,
  waitFn = wait,
  timeoutMs = 90000,
  pollIntervalMs = 2500,
  discoveryIntervalMs = 10000,
} = {}) {
  async function verifyDiscoveredDevice({ signal, lastKnownIp, expectedDeviceId }) {
    const discovered = await discovery.discover({ signal, lastKnownIp, expectedDeviceId });
    return connection.verifyApiAvailability(discovered, { signal });
  }

  return {
    async checkSetupNetwork({ signal } = {}) {
      const status = await provisioning.getWifiStatus({ signal });
      if (status.state === 'setup') return { ready: true, state: 'setup' };
      if (status.state === 'connected') return { ready: true, state: 'connected' };
      if (status.state === 'connecting') {
        throw new ProvisioningError(
          'already_connecting',
          'The controller is already joining a Wi-Fi network. Wait a moment and check again.'
        );
      }
      throw new ProvisioningError(
        'setup_network_unavailable',
        'The WaterFlow setup network is not ready yet.'
      );
    },

    async discoverExistingDevice({ signal, lastKnownIp, expectedDeviceId, onStage } = {}) {
      onStage?.('discovering');
      return verifyDiscoveredDevice({ signal, lastKnownIp, expectedDeviceId });
    },

    async provisionAndDiscover({
      ssid,
      password,
      signal,
      lastKnownIp,
      expectedDeviceId,
      onStage,
    }) {
      onStage?.('credentials');
      await provisioning.submitCredentials({ ssid, password, signal });

      const deadline = now() + timeoutMs;
      let lastDiscoveryError = null;
      let lastDiscoveryAt = 0;
      let joinedRouter = false;

      while (now() < deadline) {
        if (signal?.aborted) throw createAbortError();

        try {
          const status = await provisioning.getWifiStatus({ signal });
          if (status.state === 'error') {
            throw statusError(status.errorCode);
          }
          if (status.state === 'connected') {
            joinedRouter = true;
            if (now() - lastDiscoveryAt >= discoveryIntervalMs) {
              lastDiscoveryAt = now();
              onStage?.('discovering');
              try {
                return await verifyDiscoveredDevice({
                  signal,
                  lastKnownIp,
                  expectedDeviceId,
                });
              } catch (error) {
                if (error?.code === 'cancelled') throw createAbortError();
                lastDiscoveryError = error;
              }
            }
          }
        } catch (error) {
          if (signal?.aborted || error?.name === 'AbortError') throw createAbortError();
          if (error instanceof ProvisioningError) throw error;
          if (!isNetworkError(error)) throw error;

          if (now() - lastDiscoveryAt >= discoveryIntervalMs) {
            lastDiscoveryAt = now();
            joinedRouter = true;
            onStage?.('discovering');
            try {
              return await verifyDiscoveredDevice({
                signal,
                lastKnownIp,
                expectedDeviceId,
              });
            } catch (discoveryError) {
              if (signal?.aborted || discoveryError?.code === 'cancelled') {
                throw createAbortError();
              }
              lastDiscoveryError = discoveryError;
            }
          }
        }

        onStage?.(joinedRouter ? 'discovering' : 'connecting');
        await waitFn(Math.min(pollIntervalMs, Math.max(0, deadline - now())), signal);
      }

      if (lastDiscoveryError instanceof DeviceDiscoveryError && lastDiscoveryError.code === 'unsupported') {
        throw lastDiscoveryError;
      }
      if (lastDiscoveryError?.code === 'incompatible_device') throw lastDiscoveryError;
      if (joinedRouter && lastDiscoveryError) throw lastDiscoveryError;
      throw new ProvisioningError(
        'router_timeout',
        'The controller did not confirm its Wi-Fi connection before the setup timed out.'
      );
    },
  };
}

export const deviceSetupService = createDeviceSetupService();
