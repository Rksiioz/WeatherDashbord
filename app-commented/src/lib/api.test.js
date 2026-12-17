// Unit tests for api.js (run with `npm test`).
// The real Open-Meteo API is never called: the global fetch() is replaced by
// a fake (a "mock") that returns saved responses from __fixtures__/. Tests are
// therefore fast, work offline and do not depend on today's weather.

// Vitest API:
//   describe - groups related tests;   it - one test case;
//   expect   - assertions;             vi - mocking helpers;
//   afterEach - runs after every test (cleanup).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, buildForecastUrl, buildGeocodingUrl, getForecast, searchCity } from './api.js'
// Real API responses saved as JSON files (Vite can import JSON directly).
import forecastLviv from './__fixtures__/forecast-lviv.json'
import geocodingOdesa from './__fixtures__/geocoding-odesa.json'

// Replaces the global fetch() with a fake that resolves to a minimal
// Response-like object: { ok, status, json() }. That is all getJson() in
// api.js uses. Returns the fake so tests can check how it was called.
function mockFetch(body, status = 200) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

// Restore the real fetch after each test so tests cannot affect each other.
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('URL building', () => {
  it('encodes a Cyrillic city name and trims spaces', () => {
    // The exact string is compared: spaces are trimmed and "Львів" is
    // percent-encoded as UTF-8 bytes.
    const url = buildGeocodingUrl('  Львів ')
    expect(url).toBe('/api/geocoding?name=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2&count=5&language=uk&format=json')
  })

  it('requests current weather and a 5-day forecast for the given point', () => {
    // new URL() needs an absolute URL, so a dummy origin is added; then the
    // query parameters are read back one by one (searchParams decodes them).
    const params = new URL(buildForecastUrl(49.84, 24.02), 'http://x').searchParams
    expect(params.get('latitude')).toBe('49.84')
    expect(params.get('longitude')).toBe('24.02')
    expect(params.get('current')).toContain('weather_code')
    expect(params.get('daily')).toBe('weather_code,temperature_2m_max,temperature_2m_min')
    expect(params.get('forecast_days')).toBe('5')
    expect(params.get('timezone')).toBe('auto')
  })
})

describe('searchCity', () => {
  it('returns every matching city with its region and country', async () => {
    // The fixture is the real answer for "Одеса": 1 city in Ukraine, 4 in the USA.
    const fetchMock = mockFetch(geocodingOdesa)
    const cities = await searchCity('Одеса')

    // The request went to the URL built by buildGeocodingUrl...
    expect(fetchMock).toHaveBeenCalledWith(buildGeocodingUrl('Одеса'))
    // ...and the raw API objects were mapped to our short format.
    expect(cities).toHaveLength(5)
    expect(cities[0]).toEqual({
      id: 698740,
      name: 'Одеса',
      country: 'Україна',
      region: 'Одеська Область',
      latitude: 46.48572,
      longitude: 30.74383,
    })
  })

  it('does not call the API for a one-letter query and handles "nothing found"', async () => {
    // This body (no "results" field) is what Open-Meteo really returns
    // when nothing matches.
    const fetchMock = mockFetch({ generationtime_ms: 0.1 })
    expect(await searchCity('Л')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()

    expect(await searchCity('Qwxzzqq')).toEqual([])
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})

describe('getForecast', () => {
  it('returns parsed current weather and daily forecast', async () => {
    // Success path: fetch -> JSON -> parseCurrent/parseDaily.
    const fetchMock = mockFetch(forecastLviv)
    const forecast = await getForecast(49.83826, 24.02324)

    expect(fetchMock).toHaveBeenCalledWith(buildForecastUrl(49.83826, 24.02324))
    expect(forecast.current.temperature).toBe(2.1)
    expect(forecast.daily).toHaveLength(5)
  })

  it('throws ApiError with the status code on an HTTP error', async () => {
    // HTTP 400 is what Open-Meteo answers for an impossible latitude.
    mockFetch({ error: true, reason: 'Invalid latitude' }, 400)
    const promise = getForecast(999, 0)
    // Both checks use the same rejected promise: right type, and the
    // status code is part of the message shown to the user.
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toThrow('400')
  })

  it('throws ApiError when the network is unavailable', async () => {
    // A real browser's fetch() rejects with TypeError when offline.
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(getForecast(49.84, 24.02)).rejects.toThrow(ApiError)
  })
})
