import { ACTIVITY_LOG_CONFIG } from '../../constants/activityEvents';
import { DEVICE_CONFIG, PUMP_STATES } from '../../constants/deviceConfig';
import { activityService } from '../activity/activityService';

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
    connectionStatus: 'simulation',
    safetyLockout: false,
    runtimeSeconds: 0,
  });
}

function snapshot() {
  return { ...state };
}

/** Device state captured with every recorded event. */
function deviceMetadata(extra = {}) {
  return {
    groundTankLevel: state.groundLevel,
    elevatedTankLevel: state.elevatedLevel,
    pumpStatus: state.pumpRunning ? 'running' : 'stopped',
    ...extra,
  };
}

function logActivity(type, { title, description, reason = null, metadata } = {}) {
  activityService.addEvent({
    type,
    title,
    description,
    reason,
    metadata: deviceMetadata(metadata),
  });
}

function describeStop(reason) {
  if (reason === 'target_reached') {
    return `Elevated tank reached ${elevatedStop}% capacity.`;
  }
  if (reason === 'low_water_protection') {
    return `Ground tank reached the ${lowWaterThreshold}% low-water threshold.`;
  }
  if (reason === 'safety_lockout') {
    return 'Safety lockout stopped the transfer.';
  }
  if (reason === 'manual_stop') {
    return 'Pump stopped manually from the app.';
  }
  return 'Water transfer stopped.';
}

function getStopReason(prev, next) {
  if (next.safetyLockout && !prev.safetyLockout) return 'safety_lockout';
  if (prev.elevatedLevel < elevatedStop && next.elevatedLevel >= elevatedStop) {
    return 'target_reached';
  }
  if (prev.groundLevel > lowWaterThreshold && next.groundLevel <= lowWaterThreshold) {
    return 'low_water_protection';
  }
  return 'manual_stop';
}

/**
 * Records only meaningful transitions. Logging twice for the same transition
 * cannot happen here because every caller drives a distinct state change, and
 * the threshold checks compare the previous state with the next one.
 */
function logTransitions(prev, next) {
  if (prev.elevatedLevel < elevatedStop && next.elevatedLevel >= elevatedStop) {
    logActivity('elevated_tank_target_reached', {
      description: `Elevated tank reached ${elevatedStop}% capacity.`,
      reason: 'target_reached',
    });
  }

  if (prev.groundLevel > lowWaterThreshold && next.groundLevel <= lowWaterThreshold) {
    logActivity('ground_tank_low', {
      title: `Ground tank at ${lowWaterThreshold}%`,
      description: `Ground tank reached the configured ${lowWaterThreshold}% low-water threshold.`,
      reason: 'low_water_threshold',
    });
    logActivity('low_water_protection_activated', {
      description: 'Low-water protection stopped the pump to protect it from running dry.',
      reason: 'low_water_threshold',
    });
  }

  if (!prev.safetyLockout && next.safetyLockout) {
    logActivity('safety_lockout_activated', {
      description: 'Safety lockout is active. Pump control is blocked until it is cleared.',
      reason: 'lockout_engaged',
    });
  }

  for (const milestone of ACTIVITY_LOG_CONFIG.milestoneLevels) {
    if (prev.elevatedLevel < milestone && next.elevatedLevel >= milestone) {
      logActivity('elevated_tank_level_milestone', {
        title: `Elevated tank reached ${milestone}%`,
        description: `Elevated tank level passed ${milestone}%.`,
        reason: 'milestone_reached',
        metadata: { milestone },
      });
    }
    if (prev.groundLevel > milestone && next.groundLevel <= milestone) {
      logActivity('ground_tank_level_milestone', {
        title: `Ground tank reached ${milestone}%`,
        description: `Ground tank level dropped to ${milestone}%.`,
        reason: 'milestone_reached',
        metadata: { milestone },
      });
    }
  }

  if (!prev.pumpRunning && next.pumpRunning) {
    logActivity('pump_manually_started', {
      description: 'Pump started manually from the app. Safety conditions were checked first.',
      reason: 'manual_start',
    });
  }

  if (prev.pumpRunning && !next.pumpRunning) {
    const reason = getStopReason(prev, next);
    logActivity(reason === 'manual_stop' ? 'pump_manually_stopped' : 'pump_stopped', {
      description: describeStop(reason),
      reason,
    });
  }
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

function setState(patch) {
  const prev = state;
  const prevRunning = prev.pumpRunning;

  state = withDerived({ ...state, ...patch });

  if (state.pumpRunning && !prevRunning) {
    tickStartedAt = Date.now();
    ensureInterval();
  }
  if (!state.pumpRunning) {
    tickStartedAt = null;
    stopInterval();
  }
  logTransitions(prev, state);
  emit();
}

function tick() {
  if (!state.pumpRunning) {
    stopInterval();
    return;
  }

  const prev = state;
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
  logTransitions(prev, state);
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
    setState({ pumpRunning: true, safetyLockout: false });
    return { ok: true };
  },

  stopPump() {
    setState({ pumpRunning: false });
    return { ok: true };
  },

  adjustGroundLevel(level) {
    setState({ groundLevel: level });
  },

  adjustElevatedLevel(level) {
    setState({ elevatedLevel: level });
  },

  setSafetyLockout(active) {
    const nextLockout = Boolean(active);
    if (nextLockout === state.safetyLockout) return;
    setState({
      safetyLockout: nextLockout,
      pumpRunning: nextLockout ? false : state.pumpRunning,
    });
  },

  resetSimulation() {
    stopInterval();
    tickStartedAt = null;
    state = createInitialState();
    logActivity('simulation_reset', {
      description: 'Simulated tank levels and pump status returned to their starting values.',
      reason: 'simulation_reset',
    });
    emit();
  },
};

/**
 * Logged once per app launch so the history starts with the session it belongs
 * to. `globalThis` keeps Metro's fast refresh from writing it again on every
 * module reload during development.
 */
if (!globalThis.__waterflowSimulationStarted) {
  globalThis.__waterflowSimulationStarted = true;
  logActivity('simulation_started', {
    description: 'Simulation mode started. No physical hardware is connected.',
    reason: 'app_start',
  });
}

export function getCanStartPump(currentState = state) {
  return canStart(currentState);
}
