// WMO weather interpretation codes, as documented by Open-Meteo.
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

export function weatherCodeToText(code) {
  const entry = WMO_CODES[code]
  return entry ? { text: entry[0], icon: entry[1] } : { text: 'Невідомо', icon: '❔' }
}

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

export function parseDaily(json) {
  const d = json.daily
  return d.time.map((date, i) => ({
    date,
    min: d.temperature_2m_min[i],
    max: d.temperature_2m_max[i],
    weatherCode: d.weather_code[i],
  }))
}

export function celsiusToFahrenheit(c) {
  return (c * 9) / 5 + 32
}

export function formatTemp(celsius, unit = 'C') {
  if (typeof celsius !== 'number' || Number.isNaN(celsius)) return '—'
  const value = unit === 'F' ? celsiusToFahrenheit(celsius) : celsius
  // `|| 0` turns -0 into 0 so we never print "-0°".
  return `${Math.round(value) || 0}°${unit}`
}

const dayFormat = new Intl.DateTimeFormat('uk-UA', { weekday: 'short', day: 'numeric', month: 'short' })

export function formatDay(isoDate) {
  // A bare "YYYY-MM-DD" is parsed as UTC; adding a time makes it local.
  return dayFormat.format(new Date(`${isoDate}T00:00`))
}
