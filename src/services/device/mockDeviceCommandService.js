import { mockDeviceSimulator } from './mockDeviceSimulator';

export const mockDeviceCommandService = {
  startPump() {
    return mockDeviceSimulator.startPump();
  },

  stopPump() {
    return mockDeviceSimulator.stopPump();
  },
};
