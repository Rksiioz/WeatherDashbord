import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, buildForecastUrl, buildGeocodingUrl, getForecast, searchCity } from './api.js'
import forecastLviv from './__fixtures__/forecast-lviv.json'
import geocodingOdesa from './__fixtures__/geocoding-odesa.json'

function mockFetch(body, status = 200) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('URL building', () => {
  it('encodes a Cyrillic city name and trims spaces', () => {
    const url = buildGeocodingUrl('  Львів ')
    expect(url).toBe('/api/geocoding?name=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2&count=5&language=uk&format=json')
  })

  it('requests current weather and a 5-day forecast for the given point', () => {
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
    const fetchMock = mockFetch(geocodingOdesa)
    const cities = await searchCity('Одеса')

    expect(fetchMock).toHaveBeenCalledWith(buildGeocodingUrl('Одеса'))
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
    const fetchMock = mockFetch({ generationtime_ms: 0.1 })
    expect(await searchCity('Л')).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()

    expect(await searchCity('Qwxzzqq')).toEqual([])
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})

describe('getForecast', () => {
  it('returns parsed current weather and daily forecast', async () => {
    const fetchMock = mockFetch(forecastLviv)
    const forecast = await getForecast(49.83826, 24.02324)

    expect(fetchMock).toHaveBeenCalledWith(buildForecastUrl(49.83826, 24.02324))
    expect(forecast.current.temperature).toBe(2.1)
    expect(forecast.daily).toHaveLength(5)
  })

  it('throws ApiError with the status code on an HTTP error', async () => {
    mockFetch({ error: true, reason: 'Invalid latitude' }, 400)
    const promise = getForecast(999, 0)
    await expect(promise).rejects.toBeInstanceOf(ApiError)
    await expect(promise).rejects.toThrow('400')
  })

  it('throws ApiError when the network is unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(getForecast(49.84, 24.02)).rejects.toThrow(ApiError)
  })
})
