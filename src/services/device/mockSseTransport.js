import {
  mockDeviceSimulator,
  registerMockSseErrorHandler,
} from './mockDeviceSimulator';

const RECONNECT_DELAY_MS = 2000;

class MockSseEventSource {
  constructor() {
    this.readyState = 0;
    this.onopen = null;
    this.onerror = null;
    this.listeners = new Map();
    this.retryTimer = null;
    this.closed = false;
    this.unregisterErrorHandler = registerMockSseErrorHandler(() => {
      this.simulateConnectionError();
    });
    this.connect();
  }

  addEventListener(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
    if (this.listeners.get(type)?.size === 0) this.listeners.delete(type);
  }

  connect() {
    if (this.closed || this.retryTimer) return;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.closed) return;
      this.readyState = 1;
      this.onopen?.({ type: 'open' });
      mockDeviceSimulator.start((envelope) => {
        if (this.readyState !== 1) return;
        const event = {
          type: envelope.type,
          data: JSON.stringify(envelope),
          lastEventId: String(envelope.id),
        };
        this.listeners.get(envelope.type)?.forEach((listener) => listener(event));
      });
    }, 0);
  }

  simulateConnectionError() {
    if (this.closed || this.readyState !== 1) return;
    this.readyState = 0;
    mockDeviceSimulator.disconnect();
    this.onerror?.({ type: 'error' });
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      this.connect();
    }, RECONNECT_DELAY_MS);
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    this.readyState = 2;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.unregisterErrorHandler?.();
    mockDeviceSimulator.stop();
    this.listeners.clear();
    this.onopen = null;
    this.onerror = null;
  }
}

export const mockSseTransport = {
  kind: 'simulated',

  createEventSource() {
    return new MockSseEventSource();
  },

  simulateConnectionError() {
    mockDeviceSimulator.simulateConnectionError();
  },
};
