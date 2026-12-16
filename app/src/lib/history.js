const KEY = 'weather.recentCities'
export const MAX_RECENT = 5

function isCity(c) {
  return (
    c !== null &&
    typeof c === 'object' &&
    typeof c.name === 'string' &&
    typeof c.latitude === 'number' &&
    typeof c.longitude === 'number'
  )
}

export function loadRecent(storage = globalThis.localStorage) {
  try {
    const list = JSON.parse(storage.getItem(KEY))
    return Array.isArray(list) ? list.filter(isCity).slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

export function addRecent(list, city) {
  const rest = list.filter((c) => c.id !== city.id)
  return [city, ...rest].slice(0, MAX_RECENT)
}

export function saveRecent(list, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(list))
  } catch {
    // Storage can be full or disabled (private mode); history is optional.
  }
}
