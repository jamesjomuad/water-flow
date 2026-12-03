import { AppState } from 'react-native';
import { activityService } from './activity/activityService';
import { configurationService } from './config/configurationService';
import { deviceEventService } from './device/deviceEventService';
import { deviceEventTransport } from './device/deviceTransport';
import { useActivityStore } from '../stores/activityStore';
import { useConfigStore } from '../stores/configStore';
import { useDeviceStore } from '../stores/deviceStore';

/**
 * Starts the transport and mirrors activity/configuration services into their
 * stores. Device events are dispatched by `deviceEventService`.
 *
 * The bridge is started by the root layout and stopped on unmount or when the
 * app leaves the foreground.
 */

let stopBridge = null;

export function startStoreBridge() {
  if (stopBridge) return stopBridge;

  const syncActivity = (snapshot) => {
    useActivityStore.getState().syncSnapshot(snapshot);
  };
  const syncConfig = (snapshot) => {
    useConfigStore.getState().syncSnapshot(snapshot);
  };

  syncActivity(activityService.getSnapshot());
  syncConfig(configurationService.getSnapshot());

  void useDeviceStore.getState().hydrateConfiguredDevice();
  void useDeviceStore.getState().hydrateOnboardingStatus();
  const unsubscribeActivity = activityService.subscribe(syncActivity);
  const unsubscribeConfig = configurationService.subscribe(syncConfig);
  useConfigStore.getState().hydrate();

  deviceEventService.start(deviceEventTransport);
  const appStateSubscription = AppState.addEventListener('change', (nextState) => {
    if (nextState === 'active') {
      deviceEventService.start(deviceEventTransport);
    } else {
      deviceEventService.stop();
    }
  });

  stopBridge = () => {
    appStateSubscription.remove();
    unsubscribeActivity();
    unsubscribeConfig();
    deviceEventService.stop();
    stopBridge = null;
  };
  return stopBridge;
}
