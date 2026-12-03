const PREVIEW_DEVICE = {
  deviceId: 'preview-controller',
  name: 'WaterFlow Preview Controller',
  apiVersion: 1,
  firmwareVersion: 'Preview',
  simulated: true,
};

function createAbortError() {
  const error = new Error('The operation was cancelled.');
  error.name = 'AbortError';
  return error;
}

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError());
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    }, ms);
    function cancel() {
      clearTimeout(timer);
      signal?.removeEventListener('abort', cancel);
      reject(createAbortError());
    }
    signal?.addEventListener('abort', cancel, { once: true });
  });
}

export function createMockDeviceSetupService({ delayMs = 250 } = {}) {
  return {
    async checkSetupNetwork() {
      return { ready: true, state: 'setup' };
    },

    async discoverExistingDevice({ signal, onStage } = {}) {
      onStage?.('discovering');
      await pause(delayMs, signal);
      return PREVIEW_DEVICE;
    },

    async provisionAndDiscover({ signal, onStage } = {}) {
      onStage?.('credentials');
      await pause(delayMs, signal);
      onStage?.('connecting');
      await pause(delayMs, signal);
      onStage?.('discovering');
      await pause(delayMs, signal);
      return PREVIEW_DEVICE;
    },
  };
}

export const mockDeviceSetupService = createMockDeviceSetupService();
