<!--
  App: the root component. It owns the application state and connects
  the pieces:
    SearchBar / RecentCities  -> emit "select" with a city
    selectCity()              -> saves history, loads the forecast
    CurrentWeather / ForecastList <- display the result
  It also renders the four screen states: loading, error, data and empty,
  and the °C/°F switch.
-->

<script setup>
// onMounted - run code once the component is on the page;
// ref       - reactive state;
// watch     - run code whenever a ref changes.
import { onMounted, ref, watch } from 'vue'
import CurrentWeather from './components/CurrentWeather.vue'
import ForecastList from './components/ForecastList.vue'
import RecentCities from './components/RecentCities.vue'
import SearchBar from './components/SearchBar.vue'
import { ApiError, getForecast } from './lib/api.js'
import { addRecent, loadRecent, saveRecent } from './lib/history.js'
import { loadUnit, saveUnit } from './lib/settings.js'

// Application state:
//   unit     - 'C' or 'F', restored from localStorage;
//   recent   - recently viewed cities, restored from localStorage;
//   city     - the city currently shown (null before the first choice);
//   forecast - { current, daily } from getForecast(), or null;
//   loading  - a forecast request is running;
//   error    - message to show when the forecast could not be loaded.
const unit = ref(loadUnit())
const recent = ref(loadRecent())
const city = ref(null)
const forecast = ref(null)
const loading = ref(false)
const error = ref('')

// Counter of forecast requests; see the comment in selectCity().
let lastRequest = 0

// Every time the unit changes (button click), remember it for next visit.
watch(unit, (value) => saveUnit(value))

// Called with a city from SearchBar, RecentCities or the retry button.
async function selectCity(selected) {
  city.value = selected
  // Clear the old forecast right away, so the new city's name is never
  // shown next to the previous city's weather while loading.
  forecast.value = null
  error.value = ''
  loading.value = true
  // Move the city to the front of the history and persist it.
  recent.value = addRecent(recent.value, selected)
  saveRecent(recent.value)

  // If the user picks another city before this response arrives,
  // the older response must not overwrite the newer one.
  // Each call gets its own number. When the response arrives, it is used
  // only if no newer request was started in the meantime
  // (request === lastRequest). Otherwise a slow answer for city A could
  // overwrite the answer for city B that the user picked later.
  const request = ++lastRequest
  try {
    const result = await getForecast(selected.latitude, selected.longitude)
    if (request === lastRequest) forecast.value = result
  // ApiError carries a user-friendly Ukrainian message; anything else gets
  // a generic one.
  } catch (e) {
    if (request === lastRequest) {
      error.value = e instanceof ApiError ? e.message : 'Не вдалося отримати прогноз'
    }
  } finally {
    if (request === lastRequest) loading.value = false
  }
}

// On page load, show the weather for the most recent city right away,
// so a returning user does not have to search again.
onMounted(() => {
  if (recent.value.length) selectCity(recent.value[0])
})
</script>

<template>
  <!-- Page layout: header with the title and unit switch, then the content. -->
  <!-- Unit switch: two buttons in a group. aria-pressed tells assistive
       technology which one is active; CSS uses the same attribute for the
       blue highlight. Clicking sets `unit`, and the watch above saves it. -->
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
      <!-- Both components emit "select"; one handler serves both. -->
      <SearchBar @select="selectCity" />
      <RecentCities
        v-if="recent.length"
        :cities="recent"
        @select="selectCity"
      />

      <!-- Exactly one of the four states below is rendered
           (v-if / v-else-if / v-else): loading, error, forecast, or empty.
           aria-live="polite" lets screen readers announce the loading text. -->
      <p
        v-if="loading"
        class="status"
        aria-live="polite"
      >
        Завантаження прогнозу…
      </p>
      <!-- Error state with a retry button that repeats the request for the same city. -->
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
      <!-- <template> groups two components under one condition without adding
           an extra element to the page. -->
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
      <!-- Empty state: first visit, nothing searched yet. -->
      <p
        v-else
        class="status"
      >
        Знайдіть місто, щоб побачити поточну погоду й прогноз на 5 днів.
      </p>
    </main>

    <!-- Data source credit. Open-Meteo publishes its data under the CC BY 4.0
         licence, which requires attribution. rel="noopener" stops the opened
         tab from accessing this page through window.opener. -->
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

<!-- Layout styles of the root component. -->
<style scoped>
/* Content column centred on wide screens (max 40rem, about 640 px). */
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

/* The two unit buttons are joined into one segmented control: square
   inner corners, rounded outer corners, no double border in the middle. */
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

/* The active unit is highlighted using the same attribute that
   screen readers use, so the look and the semantics cannot disagree. */
.units button[aria-pressed='true'] {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

/* Vertical stack with an even gap between blocks. */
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

/* Small muted line at the bottom of the page. */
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
