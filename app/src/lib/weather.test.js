import { describe, expect, it } from 'vitest'
import { celsiusToFahrenheit, formatTemp, parseCurrent, parseDaily, weatherCodeToText } from './weather.js'
import forecastLviv from './__fixtures__/forecast-lviv.json'

describe('parsing a saved Open-Meteo response', () => {
  it('extracts current conditions', () => {
    expect(parseCurrent(forecastLviv)).toEqual({
      time: '2026-12-17T01:45',
      temperature: 2.1,
      apparentTemperature: -1.8,
      humidity: 88,
      windSpeed: 12.6,
      weatherCode: 3,
    })
  })

  it('turns the column arrays of the daily forecast into one object per day', () => {
    const days = parseDaily(forecastLviv)
    expect(days).toHaveLength(5)
    expect(days[0]).toEqual({ date: '2026-12-17', min: 1.3, max: 5.8, weatherCode: 3 })
    expect(days[4]).toEqual({ date: '2026-12-21', min: 3, max: 10, weatherCode: 51 })
  })
})

describe('weatherCodeToText', () => {
  it('translates known WMO codes and falls back for unknown ones', () => {
    expect(weatherCodeToText(0)).toEqual({ text: 'Ясно', icon: '☀️' })
    expect(weatherCodeToText(63).text).toBe('Дощ')
    expect(weatherCodeToText(95).text).toBe('Гроза')
    expect(weatherCodeToText(42)).toEqual({ text: 'Невідомо', icon: '❔' })
    expect(weatherCodeToText(undefined).text).toBe('Невідомо')
  })
})

describe('temperature units', () => {
  it('converts Celsius to Fahrenheit', () => {
    expect(celsiusToFahrenheit(0)).toBe(32)
    expect(celsiusToFahrenheit(100)).toBe(212)
    expect(celsiusToFahrenheit(-40)).toBe(-40)
  })

  it('formats and rounds temperatures without printing "-0"', () => {
    expect(formatTemp(2.1)).toBe('2°C')
    expect(formatTemp(2.5, 'C')).toBe('3°C')
    expect(formatTemp(-0.4)).toBe('0°C')
    expect(formatTemp(2.1, 'F')).toBe('36°F')
    expect(formatTemp(null)).toBe('—')
    expect(formatTemp(Number.NaN, 'F')).toBe('—')
  })
})
