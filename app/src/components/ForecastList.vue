<script setup>
import { computed } from 'vue'
import { formatDay, formatTemp, weatherCodeToText } from '../lib/weather.js'

const props = defineProps({
  daily: { type: Array, required: true },
  unit: { type: String, default: 'C' },
})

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
    <h2 class="forecast__title">
      Прогноз на {{ days.length }} днів
    </h2>
    <ul class="forecast">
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
        <span class="forecast__temps">
          <strong>{{ formatTemp(day.max, unit) }}</strong>
          / {{ formatTemp(day.min, unit) }}
        </span>
      </li>
    </ul>
  </section>
</template>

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

.forecast__day {
  display: grid;
  grid-template-columns: 7.5rem 2rem 1fr auto;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 0;
}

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

@media (max-width: 480px) {
  .forecast__day {
    grid-template-columns: 1fr 2rem auto;
  }

  .forecast__text {
    display: none;
  }
}
</style>
