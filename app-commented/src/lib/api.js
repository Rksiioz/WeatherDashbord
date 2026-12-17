// Everything that talks to the network lives in this module.
// Components never call fetch() directly; they call searchCity() and
// getForecast() and receive plain JavaScript objects.

import { parseCurrent, parseDaily } from './weather.js'

// Relative paths only: the browser sends them to the same server that served
// the page. Vite (dev) or NGINX (container) forwards them to Open-Meteo.
const GEOCODING_PATH = '/api/geocoding'
const FORECAST_PATH = '/api/forecast'

// Exported so tests and UI text can rely on the same number.
export const FORECAST_DAYS = 5

// A dedicated error type for "the weather service did not give us data".
// Its message is already in Ukrainian and safe to show to the user, so the UI
// can check `e instanceof ApiError` and display e.message as is. Any other
// error (a bug) gets a generic message instead.
export class ApiError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ApiError'
  }
}

// Builds the city-search URL, e.g.
//   buildGeocodingUrl(' Львів ') ->
//   /api/geocoding?name=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2&count=5&language=uk&format=json
// URLSearchParams percent-encodes the values, so Cyrillic names and spaces
// are always valid inside a URL. language=uk asks Open-Meteo to return
// country and region names in Ukrainian.
export function buildGeocodingUrl(name, count = 5) {
  const params = new URLSearchParams({
    name: name.trim(),
    count: String(count),
    language: 'uk',
    format: 'json',
  })
  return `${GEOCODING_PATH}?${params}`
}

// Builds the forecast URL. One request returns both:
//   current - the values right now (temperature, "feels like", humidity,
//             wind, WMO weather code);
//   daily   - min/max temperature and weather code for each of 5 days.
// timezone=auto makes the API return dates in the city's own time zone,
// so "today" is the city's today, not UTC's.
// Temperatures always come in °C; conversion to °F happens in the browser
// (weather.js), so switching units needs no new request.
export function buildForecastUrl(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    timezone: 'auto',
    forecast_days: String(FORECAST_DAYS),
  })
  return `${FORECAST_PATH}?${params}`
}

// Shared fetch wrapper. It turns both kinds of failure into ApiError:
//   1. fetch() itself rejects (no network, DNS failure, request blocked);
//   2. the server answers with a non-2xx status (400, 502, ...).
// fetch() does NOT reject on HTTP errors, hence the explicit response.ok check.
async function getJson(url) {
  let response
  try {
    response = await fetch(url)
  } catch {
    throw new ApiError('Не вдалося з’єднатися із сервером погоди')
  }
  if (!response.ok) {
    throw new ApiError(`Сервер погоди відповів помилкою ${response.status}`)
  }
  return response.json()
}

// Searches cities by name and returns a short list of plain objects:
//   { id, name, country, region, latitude, longitude }
// Returns [] when nothing is found.
export async function searchCity(name) {
  // Open-Meteo returns nothing for 0–1 characters, so skip the request.
  if (name.trim().length < 2) return []
  const json = await getJson(buildGeocodingUrl(name))
  // When nothing matches, the API omits "results" entirely, so `?? []`
  // turns "no field" into an empty list. admin1 is the region (oblast/state).
  return (json.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country ?? '',
    region: r.admin1 ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

// Loads the forecast for a point and returns it already parsed:
//   { current: {...}, daily: [{...}, ...] }
export async function getForecast(lat, lon) {
  const json = await getJson(buildForecastUrl(lat, lon))
  return { current: parseCurrent(json), daily: parseDaily(json) }
}
