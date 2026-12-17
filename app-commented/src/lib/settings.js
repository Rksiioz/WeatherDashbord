// Remembers the temperature unit chosen by the user (°C or °F) in localStorage.
// Same idea as history.js: storage is a parameter so tests can replace it.

const KEY = 'weather.unit'
// The only values the app understands.
const UNITS = ['C', 'F']

// Returns the saved unit, or 'C' if nothing valid is saved
// (first visit, value "K" written by hand, storage unavailable...).
export function loadUnit(storage = globalThis.localStorage) {
  try {
    const unit = storage.getItem(KEY)
    return UNITS.includes(unit) ? unit : 'C'
  } catch {
    return 'C'
  }
}

// Saves the unit. Called from App.vue every time the user switches units.
export function saveUnit(unit, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, unit)
  } catch {
    // Not critical: the default unit is used next time.
  }
}
