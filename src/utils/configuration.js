import { createDefaultConfiguration } from '../constants/configuration';

const EPSILON = 1e-9;

function readNumber(section, field, label, { min, max, exclusiveMin = false }) {
  const raw = section?.[field];
  const text = raw === null || raw === undefined ? '' : String(raw).trim();

  if (text === '') {
    return { error: `Enter ${label}.` };
  }

  const value = Number(text);
  if (!Number.isFinite(value)) {
    return { error: `Enter ${label} as a number.` };
  }

  if (exclusiveMin ? value <= min : value < min) {
    return {
      error:
        max === undefined
          ? `The ${label} must be ${exclusiveMin ? 'greater than' : 'at least'} ${min}.`
          : `The ${label} must be between ${min} and ${max}.`,
    };
  }

  if (max !== undefined && value > max) {
    return { error: `The ${label} must be between ${min} and ${max}.` };
  }

  return { value };
}

function readName(section, field, label) {
  const value = String(section?.[field] ?? '').trim();
  if (!value) return { error: `Enter a name for the ${label}.` };
  if (value.length > 40) return { error: 'Use 40 characters or fewer.' };
  return { value };
}

/** The editable shape: every value is a string while the user is typing. */
export function configToDraft(config) {
  return {
    groundTank: {
      name: String(config?.groundTank?.name ?? ''),
      capacityLiters: String(config?.groundTank?.capacityLiters ?? ''),
      lowWaterCutoffPercent: String(
        config?.groundTank?.lowWaterCutoffPercent ?? ''
      ),
      lowWaterWarningPercent: String(
        config?.groundTank?.lowWaterWarningPercent ?? ''
      ),
    },
    elevatedTank: {
      name: String(config?.elevatedTank?.name ?? ''),
      capacityLiters: String(config?.elevatedTank?.capacityLiters ?? ''),
      targetStopPercent: String(config?.elevatedTank?.targetStopPercent ?? ''),
      highWaterWarningPercent: String(
        config?.elevatedTank?.highWaterWarningPercent ?? ''
      ),
    },
    pump: {
      name: String(config?.pump?.name ?? ''),
      voltageVolts: String(config?.pump?.voltageVolts ?? ''),
      powerWatts: String(config?.pump?.powerWatts ?? ''),
      currentAmps: String(config?.pump?.currentAmps ?? ''),
    },
  };
}

/**
 * Validates the editable draft and returns the parsed configuration.
 *
 * Safety rules are enforced here, not in the form component, so the same
 * checks protect a restored configuration and any future caller.
 */
export function validateConfigurationDraft(draft) {
  const errors = {};

  const groundName = readName(draft?.groundTank, 'name', 'ground tank');
  if (groundName.error) errors['groundTank.name'] = groundName.error;

  const groundCapacity = readNumber(
    draft?.groundTank,
    'capacityLiters',
    'ground tank capacity in liters',
    { min: 0, exclusiveMin: true }
  );
  if (groundCapacity.error) {
    errors['groundTank.capacityLiters'] = groundCapacity.error;
  }

  const groundCutoff = readNumber(
    draft?.groundTank,
    'lowWaterCutoffPercent',
    'low-water cutoff percentage',
    { min: 0, max: 100 }
  );
  if (groundCutoff.error) {
    errors['groundTank.lowWaterCutoffPercent'] = groundCutoff.error;
  }

  const groundWarning = readNumber(
    draft?.groundTank,
    'lowWaterWarningPercent',
    'low-water warning percentage',
    { min: 0, max: 100 }
  );
  if (groundWarning.error) {
    errors['groundTank.lowWaterWarningPercent'] = groundWarning.error;
  }

  const elevatedName = readName(
    draft?.elevatedTank,
    'name',
    'elevated tank'
  );
  if (elevatedName.error) errors['elevatedTank.name'] = elevatedName.error;

  const elevatedCapacity = readNumber(
    draft?.elevatedTank,
    'capacityLiters',
    'elevated tank capacity in liters',
    { min: 0, exclusiveMin: true }
  );
  if (elevatedCapacity.error) {
    errors['elevatedTank.capacityLiters'] = elevatedCapacity.error;
  }

  const elevatedStop = readNumber(
    draft?.elevatedTank,
    'targetStopPercent',
    'target stop percentage',
    { min: 0, max: 100 }
  );
  if (elevatedStop.error) {
    errors['elevatedTank.targetStopPercent'] = elevatedStop.error;
  }

  const elevatedWarning = readNumber(
    draft?.elevatedTank,
    'highWaterWarningPercent',
    'high-water warning percentage',
    { min: 0, max: 100 }
  );
  if (elevatedWarning.error) {
    errors['elevatedTank.highWaterWarningPercent'] = elevatedWarning.error;
  }

  const pumpName = readName(draft?.pump, 'name', 'pump');
  if (pumpName.error) errors['pump.name'] = pumpName.error;

  const pumpVoltage = readNumber(
    draft?.pump,
    'voltageVolts',
    'rated voltage in volts',
    { min: 0, exclusiveMin: true }
  );
  if (pumpVoltage.error) errors['pump.voltageVolts'] = pumpVoltage.error;

  const pumpPower = readNumber(
    draft?.pump,
    'powerWatts',
    'rated power in watts',
    { min: 0, exclusiveMin: true }
  );
  if (pumpPower.error) errors['pump.powerWatts'] = pumpPower.error;

  const pumpCurrent = readNumber(
    draft?.pump,
    'currentAmps',
    'rated current in amps',
    { min: 0, exclusiveMin: true }
  );
  if (pumpCurrent.error) errors['pump.currentAmps'] = pumpCurrent.error;

  if (
    groundCutoff.value !== undefined &&
    elevatedStop.value !== undefined &&
    groundCutoff.value >= elevatedStop.value
  ) {
    errors['groundTank.lowWaterCutoffPercent'] =
      'The ground tank cutoff must be lower than the elevated tank stop level.';
  }

  if (
    groundCutoff.value !== undefined &&
    groundWarning.value !== undefined &&
    groundWarning.value < groundCutoff.value
  ) {
    errors['groundTank.lowWaterWarningPercent'] =
      'The warning must be at or above the ground tank cutoff.';
  }

  if (
    elevatedStop.value !== undefined &&
    elevatedWarning.value !== undefined &&
    elevatedWarning.value > elevatedStop.value
  ) {
    errors['elevatedTank.highWaterWarningPercent'] =
      'The warning must be at or below the elevated tank stop level.';
  }

  const values =
    Object.keys(errors).length === 0
      ? {
          groundTank: {
            name: groundName.value,
            capacityLiters: groundCapacity.value,
            lowWaterCutoffPercent: groundCutoff.value,
            lowWaterWarningPercent: groundWarning.value,
          },
          elevatedTank: {
            name: elevatedName.value,
            capacityLiters: elevatedCapacity.value,
            targetStopPercent: elevatedStop.value,
            highWaterWarningPercent: elevatedWarning.value,
          },
          pump: {
            name: pumpName.value,
            voltageVolts: pumpVoltage.value,
            powerWatts: pumpPower.value,
            currentAmps: pumpCurrent.value,
          },
        }
      : null;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values,
  };
}

function numberMatches(draftValue, configValue) {
  const text = String(draftValue ?? '').trim();
  if (text === '') return false;
  return Math.abs(Number(text) - configValue) < EPSILON;
}

/** True when the draft still differs from the saved configuration. */
export function draftMatchesConfig(draft, config) {
  const ground = config?.groundTank || {};
  const elevated = config?.elevatedTank || {};
  const pump = config?.pump || {};

  return (
    String(draft?.groundTank?.name ?? '').trim() === ground.name &&
    numberMatches(draft?.groundTank?.capacityLiters, ground.capacityLiters) &&
    numberMatches(
      draft?.groundTank?.lowWaterCutoffPercent,
      ground.lowWaterCutoffPercent
    ) &&
    numberMatches(
      draft?.groundTank?.lowWaterWarningPercent,
      ground.lowWaterWarningPercent
    ) &&
    String(draft?.elevatedTank?.name ?? '').trim() === elevated.name &&
    numberMatches(
      draft?.elevatedTank?.capacityLiters,
      elevated.capacityLiters
    ) &&
    numberMatches(
      draft?.elevatedTank?.targetStopPercent,
      elevated.targetStopPercent
    ) &&
    numberMatches(
      draft?.elevatedTank?.highWaterWarningPercent,
      elevated.highWaterWarningPercent
    ) &&
    String(draft?.pump?.name ?? '').trim() === pump.name &&
    numberMatches(draft?.pump?.voltageVolts, pump.voltageVolts) &&
    numberMatches(draft?.pump?.powerWatts, pump.powerWatts) &&
    numberMatches(draft?.pump?.currentAmps, pump.currentAmps)
  );
}

/** Exact comparison for saved configuration objects. */
export function configurationsEqual(a, b) {
  return draftMatchesConfig(configToDraft(a), b) && sameNumbers(a, b);
}

function sameNumbers(a, b) {
  return (
    a?.groundTank?.capacityLiters === b?.groundTank?.capacityLiters &&
    a?.groundTank?.lowWaterCutoffPercent ===
      b?.groundTank?.lowWaterCutoffPercent &&
    a?.groundTank?.lowWaterWarningPercent ===
      b?.groundTank?.lowWaterWarningPercent &&
    a?.elevatedTank?.capacityLiters === b?.elevatedTank?.capacityLiters &&
    a?.elevatedTank?.targetStopPercent ===
      b?.elevatedTank?.targetStopPercent &&
    a?.elevatedTank?.highWaterWarningPercent ===
      b?.elevatedTank?.highWaterWarningPercent &&
    a?.pump?.voltageVolts === b?.pump?.voltageVolts &&
    a?.pump?.powerWatts === b?.pump?.powerWatts &&
    a?.pump?.currentAmps === b?.pump?.currentAmps
  );
}

function safeNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function safeName(value, fallback) {
  const text = String(value ?? '').trim();
  return text ? text.slice(0, 40) : fallback;
}

/**
 * Merges stored data with defaults and rejects anything that fails the same
 * validation the form uses. Invalid saved data cannot weaken pump safety.
 */
export function normalizeStoredConfiguration(raw) {
  const defaults = createDefaultConfiguration();
  if (!raw || typeof raw !== 'object') return defaults;

  const draft = configToDraft({
    groundTank: {
      name: safeName(raw.groundTank?.name, defaults.groundTank.name),
      capacityLiters: safeNumber(
        raw.groundTank?.capacityLiters,
        defaults.groundTank.capacityLiters
      ),
      lowWaterCutoffPercent: safeNumber(
        raw.groundTank?.lowWaterCutoffPercent,
        defaults.groundTank.lowWaterCutoffPercent
      ),
      lowWaterWarningPercent: safeNumber(
        raw.groundTank?.lowWaterWarningPercent,
        defaults.groundTank.lowWaterWarningPercent
      ),
    },
    elevatedTank: {
      name: safeName(raw.elevatedTank?.name, defaults.elevatedTank.name),
      capacityLiters: safeNumber(
        raw.elevatedTank?.capacityLiters,
        defaults.elevatedTank.capacityLiters
      ),
      targetStopPercent: safeNumber(
        raw.elevatedTank?.targetStopPercent,
        defaults.elevatedTank.targetStopPercent
      ),
      highWaterWarningPercent: safeNumber(
        raw.elevatedTank?.highWaterWarningPercent,
        defaults.elevatedTank.highWaterWarningPercent
      ),
    },
    pump: {
      name: safeName(raw.pump?.name, defaults.pump.name),
      voltageVolts: safeNumber(
        raw.pump?.voltageVolts,
        defaults.pump.voltageVolts
      ),
      powerWatts: safeNumber(raw.pump?.powerWatts, defaults.pump.powerWatts),
      currentAmps: safeNumber(
        raw.pump?.currentAmps,
        defaults.pump.currentAmps
      ),
    },
  });

  const validation = validateConfigurationDraft(draft);
  return validation.valid ? validation.values : defaults;
}

export function summarizeConfigurationChange(previous, next) {
  const sections = [];
  if (
    previous?.groundTank?.name !== next?.groundTank?.name ||
    previous?.groundTank?.capacityLiters !== next?.groundTank?.capacityLiters ||
    previous?.groundTank?.lowWaterCutoffPercent !==
      next?.groundTank?.lowWaterCutoffPercent ||
    previous?.groundTank?.lowWaterWarningPercent !==
      next?.groundTank?.lowWaterWarningPercent
  ) {
    sections.push('ground tank');
  }
  if (
    previous?.elevatedTank?.name !== next?.elevatedTank?.name ||
    previous?.elevatedTank?.capacityLiters !==
      next?.elevatedTank?.capacityLiters ||
    previous?.elevatedTank?.targetStopPercent !==
      next?.elevatedTank?.targetStopPercent ||
    previous?.elevatedTank?.highWaterWarningPercent !==
      next?.elevatedTank?.highWaterWarningPercent
  ) {
    sections.push('elevated tank');
  }
  if (
    previous?.pump?.name !== next?.pump?.name ||
    previous?.pump?.voltageVolts !== next?.pump?.voltageVolts ||
    previous?.pump?.powerWatts !== next?.pump?.powerWatts ||
    previous?.pump?.currentAmps !== next?.pump?.currentAmps
  ) {
    sections.push('pump');
  }
  return sections;
}
