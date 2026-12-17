// Recently viewed cities, kept in the browser's localStorage so they survive
// page reloads. Only the last MAX_RECENT cities are stored, newest first.
//
// Every function that touches storage takes it as a parameter, defaulting to
// the real localStorage. Tests pass a tiny in-memory object instead, so they
// run in plain Node.js without emulating a browser.

// Key under which the list is saved. The "weather." prefix avoids clashes
// with other data on the same origin.
const KEY = 'weather.recentCities'
export const MAX_RECENT = 5

// localStorage is user-controlled: it may hold data from an older app version
// or something typed in DevTools. Only objects that look like a city
// (a name and numeric coordinates) are accepted.
function isCity(c) {
  return (
    c !== null &&
    typeof c === 'object' &&
    typeof c.name === 'string' &&
    typeof c.latitude === 'number' &&
    typeof c.longitude === 'number'
  )
}

// Reads the saved list. Never throws: broken JSON, a non-array value or
// missing storage all result in an empty list, and malformed entries are
// dropped. A broken history must not break the whole app.
export function loadRecent(storage = globalThis.localStorage) {
  try {
    // getItem returns null when the key is absent; JSON.parse(null) is null,
    // which fails the Array.isArray check and gives [].
    const list = JSON.parse(storage.getItem(KEY))
    return Array.isArray(list) ? list.filter(isCity).slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

// Returns a NEW list with `city` at the front. If the city was already in the
// list (same id), the old entry is removed, so there are no duplicates.
// The list is cut to MAX_RECENT. The input array is not modified, which
// matters for Vue: assigning a new array to a ref triggers re-rendering.
export function addRecent(list, city) {
  const rest = list.filter((c) => c.id !== city.id)
  return [city, ...rest].slice(0, MAX_RECENT)
}

// Saves the list as JSON.
export function saveRecent(list, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage can be full or disabled (private mode); history is optional.
  }
}
