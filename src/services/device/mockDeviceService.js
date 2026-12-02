import { ACTIVITY_LOG_CONFIG } from '../../constants/activityEvents';
import { DEVICE_CONFIG, PUMP_STATES } from '../../constants/deviceConfig';
import { configurationsEqual } from '../../utils/configuration';
import { activityService } from '../activity/activityService';
import { configurationService } from '../config/configurationService';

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

function getThresholds() {
  const config = configurationService.getConfig();
  return {
    elevatedStop: config.elevatedTank.targetStopPercent,
    lowWater: config.groundTank.lowWaterCutoffPercent,
  };
}

function clampPercent(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function getGroundFloatSwitch(level, lowWater) {
  if (level <= lowWater) return 'low';
  if (level >= 95) return 'high';
  return 'mid';
}

function getElevatedFloatSwitch(level, elevatedStop) {
  if (level >= elevatedStop) return 'stop';
  if (level >= 95) return 'high';
  if (level <= 10) return 'low';
  return 'mid';
}

function getSafetyLockout(nextState) {
  return Boolean(nextState.safetyLockout);
}

function derivePumpState(nextState, thresholds) {
  if (getSafetyLockout(nextState)) return PUMP_STATES.SAFETY_LOCKOUT;
  if (nextState.pumpRunning) return PUMP_STATES.RUNNING;
  if (nextState.elevatedLevel >= thresholds.elevatedStop) {
    return PUMP_STATES.TANK_FULL;
  }
  if (nextState.groundLevel <= thresholds.lowWater) {
    return PUMP_STATES.LOW_WATER_PROTECTION;
  }
  return PUMP_STATES.STOPPED;
}

function withDerived(nextState, thresholds = getThresholds()) {
  const groundLevel = clampPercent(nextState.groundLevel);
  const elevatedLevel = clampPercent(nextState.elevatedLevel);
  const pumpRunning =
    Boolean(nextState.pumpRunning) &&
    !nextState.safetyLockout &&
    elevatedLevel < thresholds.elevatedStop &&
    groundLevel > thresholds.lowWater;

  const derived = {
    ...nextState,
    groundLevel,
    elevatedLevel,
    pumpRunning,
    groundFloat: getGroundFloatSwitch(groundLevel, thresholds.lowWater),
    elevatedFloat: getElevatedFloatSwitch(elevatedLevel, thresholds.elevatedStop),
  };

  return {
    ...derived,
    pumpState: derivePumpState(derived, thresholds),
  };
}

function createInitialState() {
  const simulation = DEVICE_CONFIG.simulation;
  return withDerived({
    groundLevel: simulation.initialGroundLevel,
    elevatedLevel: simulation.initialElevatedLevel,
    pumpRunning: simulation.initialPumpRunning,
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

function describeStop(reason, thresholds = getThresholds()) {
  if (reason === 'target_reached') {
    return `Elevated tank reached ${thresholds.elevatedStop}% capacity.`;
  }
  if (reason === 'low_water_protection') {
    return `Ground tank reached the ${thresholds.lowWater}% low-water threshold.`;
  }
  if (reason === 'safety_lockout') {
    return 'Safety lockout stopped the transfer.';
  }
  if (reason === 'manual_stop') {
    return 'Pump stopped manually from the app.';
  }
  return 'Water transfer stopped.';
}

function getStopReason(prev, next, thresholds = getThresholds()) {
  if (next.safetyLockout && !prev.safetyLockout) return 'safety_lockout';
  if (
    prev.elevatedLevel < thresholds.elevatedStop &&
    next.elevatedLevel >= thresholds.elevatedStop
  ) {
    return 'target_reached';
  }
  if (
    prev.groundLevel > thresholds.lowWater &&
    next.groundLevel <= thresholds.lowWater
  ) {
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
  const thresholds = getThresholds();

  if (
    prev.elevatedLevel < thresholds.elevatedStop &&
    next.elevatedLevel >= thresholds.elevatedStop
  ) {
    logActivity('elevated_tank_target_reached', {
      description: `Elevated tank reached ${thresholds.elevatedStop}% capacity.`,
      reason: 'target_reached',
    });
  }

  if (
    prev.groundLevel > thresholds.lowWater &&
    next.groundLevel <= thresholds.lowWater
  ) {
    logActivity('ground_tank_low', {
      title: `Ground tank at ${thresholds.lowWater}%`,
      description: `Ground tank reached the configured ${thresholds.lowWater}% low-water threshold.`,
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
    const reason = getStopReason(prev, next, thresholds);
    logActivity(reason === 'manual_stop' ? 'pump_manually_stopped' : 'pump_stopped', {
      description: describeStop(reason, thresholds),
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
  intervalId = setInterval(tick, DEVICE_CONFIG.simulation.tickMs);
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

  const simulation = DEVICE_CONFIG.simulation;
  const thresholds = getThresholds();
  const prev = state;
  const nextGround = state.groundLevel - simulation.transferPercentPerTick;
  const nextElevated = state.elevatedLevel + simulation.transferPercentPerTick;
  const nextRuntime =
    state.runtimeSeconds + Math.round(simulation.tickMs / 1000);

  let nextRunning = true;
  let safetyLockout = state.safetyLockout;

  if (
    nextElevated >= thresholds.elevatedStop ||
    nextGround <= thresholds.lowWater
  ) {
    nextRunning = false;
  }

  state = withDerived(
    {
      ...state,
      groundLevel: nextGround,
      elevatedLevel: nextElevated,
      runtimeSeconds: nextRuntime,
      pumpRunning: nextRunning,
      safetyLockout,
    },
    thresholds
  );

  if (!state.pumpRunning) {
    tickStartedAt = null;
    stopInterval();
  }
  logTransitions(prev, state);
  emit();
}

function canStart(nextState = state) {
  const thresholds = getThresholds();
  return (
    !nextState.safetyLockout &&
    nextState.elevatedLevel < thresholds.elevatedStop &&
    nextState.groundLevel > thresholds.lowWater &&
    nextState.connectionStatus === 'simulation'
  );
}

/**
 * Applies a saved configuration to the running simulation. A stricter
 * threshold can stop an active transfer, and crossing a changed threshold is
 * recorded once. Configuration never starts the pump.
 */
function applyConfigurationChange(previousConfig) {
  const prev = state;
  const thresholds = getThresholds();
  state = withDerived({ ...state }, thresholds);

  if (prev.pumpRunning && !state.pumpRunning) {
    const reason = state.safetyLockout
      ? 'safety_lockout'
      : state.elevatedLevel >= thresholds.elevatedStop
        ? 'target_reached'
        : state.groundLevel <= thresholds.lowWater
          ? 'low_water_protection'
          : 'manual_stop';
    logActivity(reason === 'manual_stop' ? 'pump_manually_stopped' : 'pump_stopped', {
      description: describeStop(reason, thresholds),
      reason,
    });
  }

  const previousStop = previousConfig?.elevatedTank?.targetStopPercent;
  if (
    previousStop !== thresholds.elevatedStop &&
    state.elevatedLevel < previousStop &&
    state.elevatedLevel >= thresholds.elevatedStop
  ) {
    logActivity('elevated_tank_target_reached', {
      description: `Elevated tank reached the configured ${thresholds.elevatedStop}% stop level.`,
      reason: 'target_reached',
    });
  }

  const previousCutoff = previousConfig?.groundTank?.lowWaterCutoffPercent;
  if (
    previousCutoff !== thresholds.lowWater &&
    state.groundLevel > previousCutoff &&
    state.groundLevel <= thresholds.lowWater
  ) {
    logActivity('ground_tank_low', {
      title: `Ground tank at ${thresholds.lowWater}%`,
      description: `Ground tank reached the configured ${thresholds.lowWater}% low-water threshold.`,
      reason: 'low_water_threshold',
    });
    logActivity('low_water_protection_activated', {
      description: 'Low-water protection is active after the cutoff setting changed.',
      reason: 'low_water_threshold',
    });
  }

  if (!state.pumpRunning) {
    tickStartedAt = null;
    stopInterval();
  } else {
    ensureInterval();
  }
  emit();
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

let lastConfiguration = configurationService.getConfig();
configurationService.subscribe((snapshot) => {
  if (configurationsEqual(snapshot.config, lastConfiguration)) return;
  const previous = lastConfiguration;
  lastConfiguration = snapshot.config;
  applyConfigurationChange(previous);
});

export function getCanStartPump(currentState = state) {
  return canStart(currentState);
}
