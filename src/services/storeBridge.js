import { activityService } from './activity/activityService';
import { configurationService } from './config/configurationService';
import { mockDeviceService } from './device/mockDeviceService';
import { useActivityStore } from '../stores/activityStore';
import { useConfigStore } from '../stores/configStore';
import { useDeviceStore } from '../stores/deviceStore';
import { useTankStore } from '../stores/tankStore';

/**
 * The one place the simulation engine and the activity log push into the
 * Zustand stores.
 *
 * Stores never subscribe to services themselves, and the services know nothing
 * about Zustand, so neither side can import the other in a cycle. Call this
 * once from the root layout; the simulation then keeps running for the whole
 * app session, exactly as it did while the dashboard owned the subscription.
 */

let started = false;

export function startStoreBridge() {
  if (started) return;
  started = true;

  const syncDevice = (snapshot) => {
    useDeviceStore.getState().syncSnapshot(snapshot);
    useTankStore.getState().syncSnapshot(snapshot);
  };
  const syncActivity = (snapshot) => {
    useActivityStore.getState().syncSnapshot(snapshot);
  };
  const syncConfig = (snapshot) => {
    useConfigStore.getState().syncSnapshot(snapshot);
  };

  syncDevice(mockDeviceService.getSnapshot());
  syncActivity(activityService.getSnapshot());
  syncConfig(configurationService.getSnapshot());

  mockDeviceService.subscribe(syncDevice);
  activityService.subscribe(syncActivity);
  configurationService.subscribe(syncConfig);
  useConfigStore.getState().hydrate();
}
