import { mockSseTransport } from './mockSseTransport';

export const ESP32_EVENTS_ENDPOINT = '/api/events';

// Replace this selection with an EventSource-compatible ESP32 transport later.
export const deviceEventTransport = mockSseTransport;
