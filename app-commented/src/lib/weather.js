// Pure functions that turn raw Open-Meteo data into what the UI shows.
// "Pure" means: no network, no DOM, no storage; the result depends only on
// the arguments. That is why they are easy to unit-test (weather.test.js).

// WMO weather interpretation codes, as documented by Open-Meteo.
// The API describes the sky with a number from the World Meteorological
// Organization's table; this map gives each code a Ukrainian text and an emoji.
// Codes missing here (the table has gaps, e.g. 4–44) fall back to "Невідомо".
const WMO_CODES = {
  0: ['Ясно', '☀️'],
  1: ['Переважно ясно', '🌤️'],
  2: ['Мінлива хмарність', '⛅'],
  3: ['Хмарно', '☁️'],
  45: ['Туман', '🌫️'],
  48: ['Туман з інеєм', '🌫️'],
  51: ['Слабка мряка', '🌦️'],
  53: ['Мряка', '🌦️'],
  55: ['Сильна мряка', '🌧️'],
  56: ['Крижана мряка', '🌧️'],
  57: ['Сильна крижана мряка', '🌧️'],
  61: ['Слабкий дощ', '🌦️'],
  63: ['Дощ', '🌧️'],
  65: ['Сильний дощ', '🌧️'],
  66: ['Крижаний дощ', '🌧️'],
  67: ['Сильний крижаний дощ', '🌧️'],
  71: ['Слабкий сніг', '🌨️'],
  73: ['Сніг', '🌨️'],
  75: ['Сильний сніг', '❄️'],
  77: ['Снігова крупа', '🌨️'],
  80: ['Слабка злива', '🌦️'],
  81: ['Злива', '🌧️'],
  82: ['Сильна злива', '🌧️'],
  85: ['Снігопад', '🌨️'],
  86: ['Сильний снігопад', '❄️'],
  95: ['Гроза', '⛈️'],
  96: ['Гроза з градом', '⛈️'],
  99: ['Гроза з сильним градом', '⛈️'],
}

// Returns { text, icon } for a WMO code. Unknown or missing codes
// (undefined, 42, ...) never crash the UI; they show "Невідомо ❔".
export function weatherCodeToText(code) {
  const entry = WMO_CODES[code]
  return entry ? { text: entry[0], icon: entry[1] } : { text: 'Невідомо', icon: '❔' }
}

// Picks the "current" block out of the API response and renames the fields
// to short camelCase names. The rest of the app never sees API field names,
// so if Open-Meteo renamed something, only this function would change.
export function parseCurrent(json) {
  const c = json.current
  return {
    time: c.time,
    temperature: c.temperature_2m,
    apparentTemperature: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    windSpeed: c.wind_speed_10m,
    weatherCode: c.weather_code,
  }
}

// The API returns the daily forecast "by column": one array per field,
//   { time: [d1, d2, ...], temperature_2m_min: [t1, t2, ...], ... }
// The UI needs it "by row": one object per day. This function zips the
// arrays together using the index of each date.
export function parseDaily(json) {
  const d = json.daily
  return d.time.map((date, i) => ({
    date,
    min: d.temperature_2m_min[i],
    max: d.temperature_2m_max[i],
    weatherCode: d.weather_code[i],
  }))
}

// °F = °C × 9/5 + 32.  Checks: 0 → 32, 100 → 212, -40 → -40.
export function celsiusToFahrenheit(c) {
  return (c * 9) / 5 + 32
}

// Formats a temperature given in °C for display in the chosen unit:
//   formatTemp(2.1) -> "2°C", formatTemp(2.1, 'F') -> "36°F".
// Missing values (null, undefined, NaN) become a dash instead of "NaN°C".
export function formatTemp(celsius, unit = 'C') {
  if (typeof celsius !== 'number' || Number.isNaN(celsius)) return '—'
  const value = unit === 'F' ? celsiusToFahrenheit(celsius) : celsius
  // `|| 0` turns -0 into 0 so we never print "-0°".
  // (Math.round(-0.4) is -0 in JavaScript, and -0 || 0 evaluates to 0.)
  return `${Math.round(value) || 0}°${unit}`
}

// Created once and reused: building an Intl formatter is relatively costly.
// Produces Ukrainian short dates such as "чт, 17 груд.". The exact spelling
// comes from the ICU data built into the browser / Node.js, which is why this
// function deliberately has no unit test (the text may differ between versions).
const dayFormat = new Intl.DateTimeFormat('uk-UA', { weekday: 'short', day: 'numeric', month: 'short' })

export function formatDay(isoDate) {
  // A bare "YYYY-MM-DD" is parsed as UTC; adding a time makes it local.
  // Without this, in time zones west of UTC "2026-12-17" would display as 16 December.
  return dayFormat.format(new Date(`${isoDate}T00:00`))
}
