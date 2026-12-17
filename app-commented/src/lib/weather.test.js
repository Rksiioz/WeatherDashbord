// Unit tests for weather.js: parsing, WMO codes, unit conversion, formatting.
// These functions are pure, so no mocks are needed: call, compare, done.

import { describe, expect, it } from 'vitest'
import { celsiusToFahrenheit, formatTemp, parseCurrent, parseDaily, weatherCodeToText } from './weather.js'
// A real forecast response for Lviv, saved on 2026-12-17. The expected values
// below are copied from this file, so the test checks the real data structure.
import forecastLviv from './__fixtures__/forecast-lviv.json'

describe('parsing a saved Open-Meteo response', () => {
  it('extracts current conditions', () => {
    // toEqual compares objects field by field (deep equality).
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
    // First and last day are enough to prove the arrays were zipped by index.
    expect(days[0]).toEqual({ date: '2026-12-17', min: 1.3, max: 5.8, weatherCode: 3 })
    expect(days[4]).toEqual({ date: '2026-12-21', min: 3, max: 10, weatherCode: 51 })
  })
})

describe('weatherCodeToText', () => {
  it('translates known WMO codes and falls back for unknown ones', () => {
    expect(weatherCodeToText(0)).toEqual({ text: 'Ясно', icon: '☀️' })
    expect(weatherCodeToText(63).text).toBe('Дощ')
    expect(weatherCodeToText(95).text).toBe('Гроза')
    // 42 is not in the WMO table; undefined simulates a missing field.
    expect(weatherCodeToText(42)).toEqual({ text: 'Невідомо', icon: '❔' })
    expect(weatherCodeToText(undefined).text).toBe('Невідомо')
  })
})

describe('temperature units', () => {
  it('converts Celsius to Fahrenheit', () => {
    // Three reference points: freezing, boiling, and -40 where both scales meet.
    // Removing "+ 32" from the formula makes this test (and the next) fail;
    // that regression is used for test scenario 2 in the report.
    expect(celsiusToFahrenheit(0)).toBe(32)
    expect(celsiusToFahrenheit(100)).toBe(212)
    expect(celsiusToFahrenheit(-40)).toBe(-40)
  })

  it('formats and rounds temperatures without printing "-0"', () => {
    expect(formatTemp(2.1)).toBe('2°C')
    expect(formatTemp(2.5, 'C')).toBe('3°C') // Math.round rounds .5 up
    expect(formatTemp(-0.4)).toBe('0°C') // not "-0°C"
    expect(formatTemp(2.1, 'F')).toBe('36°F') // 2.1 °C = 35.78 °F
    expect(formatTemp(null)).toBe('—')
    expect(formatTemp(Number.NaN, 'F')).toBe('—')
  })
})
