<script setup>
import { onMounted, ref, watch } from 'vue'
import CurrentWeather from './components/CurrentWeather.vue'
import ForecastList from './components/ForecastList.vue'
import RecentCities from './components/RecentCities.vue'
import SearchBar from './components/SearchBar.vue'
import { ApiError, getForecast } from './lib/api.js'
import { addRecent, loadRecent, saveRecent } from './lib/history.js'
import { loadUnit, saveUnit } from './lib/settings.js'

const unit = ref(loadUnit())
const recent = ref(loadRecent())
const city = ref(null)
const forecast = ref(null)
const loading = ref(false)
const error = ref('')

let lastRequest = 0

watch(unit, (value) => saveUnit(value))

async function selectCity(selected) {
  city.value = selected
  forecast.value = null
  error.value = ''
  loading.value = true
  recent.value = addRecent(recent.value, selected)
  saveRecent(recent.value)

  // If the user picks another city before this response arrives,
  // the older response must not overwrite the newer one.
  const request = ++lastRequest
  try {
    const result = await getForecast(selected.latitude, selected.longitude)
    if (request === lastRequest) forecast.value = result
  } catch (e) {
    if (request === lastRequest) {
      error.value = e instanceof ApiError ? e.message : 'Не вдалося отримати прогноз'
    }
  } finally {
    if (request === lastRequest) loading.value = false
  }
}

onMounted(() => {
  if (recent.value.length) selectCity(recent.value[0])
})
</script>

<template>
  <div class="page">
    <header class="header">
      <h1 class="header__title">
        Погодна панель
      </h1>
      <div
        class="units"
        role="group"
        aria-label="Одиниці температури"
      >
        <button
          v-for="u in ['C', 'F']"
          :key="u"
          type="button"
          :aria-pressed="unit === u"
          @click="unit = u"
        >
          °{{ u }}
        </button>
      </div>
    </header>

    <main class="content">
      <SearchBar @select="selectCity" />
      <RecentCities
        v-if="recent.length"
        :cities="recent"
        @select="selectCity"
      />

      <p
        v-if="loading"
        class="status"
        aria-live="polite"
      >
        Завантаження прогнозу…
      </p>
      <div
        v-else-if="error"
        class="status status--error"
        role="alert"
      >
        <p>{{ error }}</p>
        <button
          type="button"
          @click="selectCity(city)"
        >
          Спробувати ще раз
        </button>
      </div>
      <template v-else-if="forecast">
        <CurrentWeather
          :city="city"
          :current="forecast.current"
          :unit="unit"
        />
        <ForecastList
          :daily="forecast.daily"
          :unit="unit"
        />
      </template>
      <p
        v-else
        class="status"
      >
        Знайдіть місто, щоб побачити поточну погоду й прогноз на 5 днів.
      </p>
    </main>

    <footer class="footer">
      Дані про погоду:
      <a
        href="https://open-meteo.com/"
        target="_blank"
        rel="noopener"
      >Open-Meteo.com</a>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 40rem;
  margin: 0 auto;
  padding: 1rem;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1rem;
}

.header__title {
  margin: 0;
  font-size: 1.5rem;
}

.units {
  display: flex;
}

.units button {
  border-radius: 0;
  background: var(--card);
  color: inherit;
  border: 1px solid var(--border);
}

.units button:first-child {
  border-radius: var(--radius) 0 0 var(--radius);
}

.units button:last-child {
  border-radius: 0 var(--radius) var(--radius) 0;
  border-left: 0;
}

.units button[aria-pressed='true'] {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.status {
  margin: 0;
  padding: 1rem;
  text-align: center;
  color: var(--muted);
}

.status--error {
  color: var(--error);
}

.status--error p {
  margin: 0 0 0.5rem;
}

.footer {
  margin-top: 2rem;
  text-align: center;
  font-size: 0.8rem;
  color: var(--muted);
}

.footer a {
  color: var(--accent);
}
</style>
