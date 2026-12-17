<!--
  ForecastList: the 5-day forecast card, one row per day.
  Display only: receives the parsed daily forecast and the unit through props.
-->

<script setup>
// computed() caches a derived value until its inputs change.
import { computed } from 'vue'
import { formatDay, formatTemp, weatherCodeToText } from '../lib/weather.js'

// daily - array of { date, min, max, weatherCode } from parseDaily();
// unit  - 'C' or 'F'.
const props = defineProps({
  daily: { type: Array, required: true },
  unit: { type: String, default: 'C' },
})

// Prepares everything the template needs for each day in one place:
// the formatted date ("чт, 17 груд.") and the WMO text and icon. The
// spread operator (...) copies the day's fields and adds the new ones.
const days = computed(() =>
  props.daily.map((day) => ({
    ...day,
    label: formatDay(day.date),
    ...weatherCodeToText(day.weatherCode),
  })),
)
</script>

<template>
  <section class="card">
    <!-- The number of days comes from the data, not a hard-coded "5". -->
    <h2 class="forecast__title">
      Прогноз на {{ days.length }} днів
    </h2>
    <ul class="forecast">
      <!-- Each date is unique, so it is a good :key for the row. -->
      <li
        v-for="day in days"
        :key="day.date"
        class="forecast__day"
      >
        <span class="forecast__date">{{ day.label }}</span>
        <span
          class="forecast__icon"
          aria-hidden="true"
        >{{ day.icon }}</span>
        <span class="forecast__text">{{ day.text }}</span>
        <!-- Maximum in bold, then minimum: "8°C / 1°C". -->
        <span class="forecast__temps">
          <strong>{{ formatTemp(day.max, unit) }}</strong>
          / {{ formatTemp(day.min, unit) }}
        </span>
      </li>
    </ul>
  </section>
</template>

<!-- Styles that apply to this component only. -->
<style scoped>
.forecast__title {
  margin: 0 0 0.5rem;
  font-size: 1.1rem;
}

.forecast {
  list-style: none;
  margin: 0;
  padding: 0;
}

/* CSS grid row: date | icon | description | temperatures.
   The description column (1fr) takes whatever width is left. */
.forecast__day {
  display: grid;
  grid-template-columns: 7.5rem 2rem 1fr auto;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
}

/* Adjacent sibling selector: a separator line between rows, but not
   above the first one. */
.forecast__day + .forecast__day {
  border-top: 1px solid var(--border);
}

.forecast__icon {
  font-size: 1.4rem;
  text-align: center;
}

.forecast__text {
  color: var(--muted);
}

.forecast__temps {
  white-space: nowrap;
}

/* On narrow screens (phones) the text description is hidden and the
   grid has three columns; the icon still shows the weather. */
@media (max-width: 480px) {
  .forecast__day {
    grid-template-columns: 1fr 2rem auto;
  }

  .forecast__text {
    display: none;
  }
}
</style>
