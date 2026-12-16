const KEY = 'weather.unit'
const UNITS = ['C', 'F']

export function loadUnit(storage = globalThis.localStorage) {
  try {
    const unit = storage.getItem(KEY)
    return UNITS.includes(unit) ? unit : 'C'
  } catch {
    return 'C'
  }
}

export function saveUnit(unit, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, unit)
  } catch {
    // Not critical: the default unit is used next time.
  }
}
