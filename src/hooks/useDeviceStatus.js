import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { mockDeviceService, getCanStartPump } from '../services/device/mockDeviceService';

export function useDeviceStatus() {
  const state = useSyncExternalStore(
    mockDeviceService.subscribe,
    mockDeviceService.getSnapshot,
    mockDeviceService.getSnapshot
  );

  const startPump = useCallback(() => mockDeviceService.startPump(), []);
  const stopPump = useCallback(() => mockDeviceService.stopPump(), []);
  const resetSimulation = useCallback(() => mockDeviceService.resetSimulation(), []);
  const adjustGroundLevel = useCallback(
    (value) => mockDeviceService.adjustGroundLevel(value),
    []
  );
  const adjustElevatedLevel = useCallback(
    (value) => mockDeviceService.adjustElevatedLevel(value),
    []
  );
  const setMode = useCallback((mode) => mockDeviceService.setMode(mode), []);
  const setAutomationEnabled = useCallback(
    (enabled) => mockDeviceService.setAutomationEnabled(enabled),
    []
  );
  const setSafetyLockout = useCallback(
    (active) => mockDeviceService.setSafetyLockout(active),
    []
  );

  const canStart = useMemo(() => getCanStartPump(state), [state]);

  useEffect(() => {
    return () => {
      // Subscription cleanup handled by useSyncExternalStore; service stops interval when last listener leaves.
    };
  }, []);

  return {
    ...state,
    canStart,
    startPump,
    stopPump,
    resetSimulation,
    adjustGroundLevel,
    adjustElevatedLevel,
    setMode,
    setAutomationEnabled,
    setSafetyLockout,
  };
}
