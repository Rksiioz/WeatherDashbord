<script setup>
import { computed } from 'vue'
import { formatTemp, weatherCodeToText } from '../lib/weather.js'

const props = defineProps({
  city: { type: Object, required: true },
  current: { type: Object, required: true },
  unit: { type: String, default: 'C' },
})

const condition = computed(() => weatherCodeToText(props.current.weatherCode))
const place = computed(() => [props.city.region, props.city.country].filter(Boolean).join(', '))
</script>

<template>
  <section class="card current">
    <h2 class="current__city">
      {{ city.name }}
    </h2>
    <p class="current__place">
      {{ place }}
    </p>

    <div class="current__main">
      <span
        class="current__icon"
        aria-hidden="true"
      >{{ condition.icon }}</span>
      <span class="current__temp">{{ formatTemp(current.temperature, unit) }}</span>
    </div>
    <p class="current__text">
      {{ condition.text }}
    </p>

    <dl class="current__details">
      <div>
        <dt>Відчувається як</dt>
        <dd>{{ formatTemp(current.apparentTemperature, unit) }}</dd>
      </div>
      <div>
        <dt>Вологість</dt>
        <dd>{{ current.humidity }} %</dd>
      </div>
      <div>
        <dt>Вітер</dt>
        <dd>{{ Math.round(current.windSpeed) }} км/год</dd>
      </div>
    </dl>
  </section>
</template>

<style scoped>
.current__city {
  margin: 0;
  font-size: 1.5rem;
}

.current__place {
  margin: 0;
  color: var(--muted);
}

.current__main {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.current__icon {
  font-size: 3rem;
  line-height: 1;
}

.current__temp {
  font-size: 3rem;
  font-weight: 600;
}

.current__text {
  margin: 0.25rem 0 0;
}

.current__details {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin: 1rem 0 0;
}

.current__details dt {
  font-size: 0.8rem;
  color: var(--muted);
}

.current__details dd {
  margin: 0;
  font-weight: 600;
}
</style>
