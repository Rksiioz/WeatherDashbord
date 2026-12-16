import { parseCurrent, parseDaily } from './weather.js'

const GEOCODING_PATH = '/api/geocoding'
const FORECAST_PATH = '/api/forecast'

export const FORECAST_DAYS = 5

export class ApiError extends Error {
  constructor(message) {
    super(message)
    this.name = 'ApiError'
  }
}

export function buildGeocodingUrl(name, count = 5) {
  const params = new URLSearchParams({
    name: name.trim(),
    count: String(count),
    language: 'uk',
    format: 'json',
  })
  return `${GEOCODING_PATH}?${params}`
}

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

export async function searchCity(name) {
  // Open-Meteo returns nothing for 0–1 characters, so skip the request.
  if (name.trim().length < 2) return []
  const json = await getJson(buildGeocodingUrl(name))
  return (json.results ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    country: r.country ?? '',
    region: r.admin1 ?? '',
    latitude: r.latitude,
    longitude: r.longitude,
  }))
}

export async function getForecast(lat, lon) {
  const json = await getJson(buildForecastUrl(lat, lon))
  return { current: parseCurrent(json), daily: parseDaily(json) }
}
