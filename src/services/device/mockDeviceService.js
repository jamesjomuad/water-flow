import { DEVICE_CONFIG, PUMP_STATES } from '../../constants/deviceConfig';

const config = DEVICE_CONFIG.simulation;
const elevatedStop = DEVICE_CONFIG.elevatedTank.autoStopPercent;
const lowWaterThreshold = config.lowWaterThresholdPercent;

let state = createInitialState();
let listeners = new Set();
/*
 * `useSyncExternalStore` compares snapshots by identity, so `getSnapshot` has
 * to hand back the same object until the data actually changes. Building a
 * fresh one per call makes React see an endless stream of changes and warn
 * about an infinite loop. The cache is rebuilt only when `emit` runs, which is
 * the one place state changes are broadcast.
 */
let cachedSnapshot = null;
let intervalId = null;
let tickStartedAt = null;

function clampPercent(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function getGroundFloatSwitch(level) {
  if (level <= lowWaterThreshold) return 'low';
  if (level >= 95) return 'high';
  return 'mid';
}

function getElevatedFloatSwitch(level) {
  if (level >= elevatedStop) return 'stop';
  if (level >= 95) return 'high';
  if (level <= 10) return 'low';
  return 'mid';
}

function getSafetyLockout(nextState) {
  return Boolean(nextState.safetyLockout);
}

function derivePumpState(nextState) {
  if (getSafetyLockout(nextState)) return PUMP_STATES.SAFETY_LOCKOUT;
  if (nextState.pumpRunning) return PUMP_STATES.RUNNING;
  if (nextState.elevatedLevel >= elevatedStop) return PUMP_STATES.TANK_FULL;
  if (nextState.groundLevel <= lowWaterThreshold) return PUMP_STATES.LOW_WATER_PROTECTION;
  if (nextState.mode === 'automatic' && nextState.automationEnabled) {
    return PUMP_STATES.WAITING_FOR_SCHEDULE;
  }
  return PUMP_STATES.STOPPED;
}

function withDerived(nextState) {
  const groundLevel = clampPercent(nextState.groundLevel);
  const elevatedLevel = clampPercent(nextState.elevatedLevel);
  const pumpRunning =
    Boolean(nextState.pumpRunning) &&
    !nextState.safetyLockout &&
    elevatedLevel < elevatedStop &&
    groundLevel > lowWaterThreshold;

  const derived = {
    ...nextState,
    groundLevel,
    elevatedLevel,
    pumpRunning,
    groundFloat: getGroundFloatSwitch(groundLevel),
    elevatedFloat: getElevatedFloatSwitch(elevatedLevel),
  };

  return {
    ...derived,
    pumpState: derivePumpState(derived),
  };
}

function createInitialState() {
  return withDerived({
    groundLevel: config.initialGroundLevel,
    elevatedLevel: config.initialElevatedLevel,
    pumpRunning: config.initialPumpRunning,
    mode: config.initialMode,
    automationEnabled: true,
    operatorHold: false,
    connectionStatus: 'simulation',
    safetyLockout: false,
    runtimeSeconds: 0,
    nextSchedule: {
      label: 'Morning transfer',
      time: '06:30 AM',
      enabled: true,
    },
  });
}

function snapshot() {
  return {
    ...state,
    nextSchedule: state.nextSchedule ? { ...state.nextSchedule } : null,
  };
}

function emit() {
  cachedSnapshot = snapshot();
  listeners.forEach((listener) => listener(cachedSnapshot));
}

function stopInterval() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function ensureInterval() {
  if (intervalId || !state.pumpRunning) return;
  intervalId = setInterval(tick, config.tickMs);
}

function shouldAutoStart(nextState) {
  return (
    nextState.mode === 'automatic' &&
    nextState.automationEnabled &&
    !nextState.operatorHold &&
    !nextState.pumpRunning &&
    !nextState.safetyLockout &&
    nextState.elevatedLevel < elevatedStop &&
    nextState.groundLevel > lowWaterThreshold &&
    nextState.connectionStatus === 'simulation'
  );
}

function setState(patch) {
  const prevRunning = state.pumpRunning;
  let next = withDerived({ ...state, ...patch });

  if (shouldAutoStart(next)) {
    next = withDerived({ ...next, pumpRunning: true });
  }

  state = next;

  if (state.pumpRunning && !prevRunning) {
    tickStartedAt = Date.now();
    ensureInterval();
  }
  if (!state.pumpRunning) {
    tickStartedAt = null;
    stopInterval();
  }
  emit();
}

function tick() {
  if (!state.pumpRunning) {
    stopInterval();
    return;
  }

  const nextGround = state.groundLevel - config.transferPercentPerTick;
  const nextElevated = state.elevatedLevel + config.transferPercentPerTick;
  const nextRuntime = state.runtimeSeconds + Math.round(config.tickMs / 1000);

  let nextRunning = true;
  let safetyLockout = state.safetyLockout;

  if (nextElevated >= elevatedStop || nextGround <= lowWaterThreshold) {
    nextRunning = false;
  }

  state = withDerived({
    ...state,
    groundLevel: nextGround,
    elevatedLevel: nextElevated,
    runtimeSeconds: nextRuntime,
    pumpRunning: nextRunning,
    safetyLockout,
  });

  if (!state.pumpRunning) {
    tickStartedAt = null;
    stopInterval();
  }
  emit();
}

function canStart(nextState = state) {
  return (
    !nextState.safetyLockout &&
    nextState.elevatedLevel < elevatedStop &&
    nextState.groundLevel > lowWaterThreshold &&
    nextState.connectionStatus === 'simulation'
  );
}

export const mockDeviceService = {
  subscribe(listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        stopInterval();
      }
    };
  },

  getSnapshot() {
    if (!cachedSnapshot) cachedSnapshot = snapshot();
    return cachedSnapshot;
  },

  startPump() {
    if (!canStart()) {
      emit();
      return { ok: false, reason: 'safety' };
    }
    setState({ pumpRunning: true, safetyLockout: false, operatorHold: false });
    return { ok: true };
  },

  stopPump() {
    setState({ pumpRunning: false, operatorHold: true });
    return { ok: true };
  },

  setMode(mode) {
    if (mode !== 'automatic' && mode !== 'manual') return;
    setState({ mode, operatorHold: false });
  },

  setAutomationEnabled(enabled) {
    setState({ automationEnabled: Boolean(enabled), operatorHold: false });
  },

  adjustGroundLevel(level) {
    setState({ groundLevel: level });
  },

  adjustElevatedLevel(level) {
    setState({ elevatedLevel: level });
  },

  setSafetyLockout(active) {
    const nextLockout = Boolean(active);
    setState({
      safetyLockout: nextLockout,
      pumpRunning: nextLockout ? false : state.pumpRunning,
    });
  },

  resetSimulation() {
    stopInterval();
    tickStartedAt = null;
    state = createInitialState();
    emit();
  },
};

export function getCanStartPump(currentState = state) {
  return canStart(currentState);
}
