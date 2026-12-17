<!--
  CurrentWeather: the big card with the weather right now.
  Pure display component: it receives everything through props and has no
  state of its own, no requests and no events.
-->

<script setup>
// computed() creates a derived value that is recalculated only when the
// data it depends on changes.
import { computed } from 'vue'
import { formatTemp, weatherCodeToText } from '../lib/weather.js'

// Inputs from App.vue:
//   city    - { name, region, country, ... } chosen in the search;
//   current - parsed current conditions from getForecast();
//   unit    - 'C' or 'F', chosen with the switch in the header.
// Changing `unit` re-renders the temperatures without a new request.
const props = defineProps({
  city: { type: Object, required: true },
  current: { type: Object, required: true },
  unit: { type: String, default: 'C' },
})

// WMO code -> { text, icon }, e.g. 3 -> "Хмарно" ☁️.
const condition = computed(() => weatherCodeToText(props.current.weatherCode))
// "Львівська Область, Україна"; empty parts are skipped.
const place = computed(() => [props.city.region, props.city.country].filter(Boolean).join(', '))
</script>

<template>
  <!-- "card" is the shared white box from style.css; "current" and the
       current__* classes belong to this component. -->
  <section class="card current">
    <h2 class="current__city">
      {{ city.name }}
    </h2>
    <p class="current__place">
      {{ place }}
    </p>

    <!-- Big icon and temperature side by side. formatTemp() converts °C to the
         chosen unit and rounds to whole degrees. -->
    <div class="current__main">
      <!-- aria-hidden: the emoji is decorative, the same information is in the
           text below, so screen readers skip it. -->
      <span
        class="current__icon"
        aria-hidden="true"
      >{{ condition.icon }}</span>
      <span class="current__temp">{{ formatTemp(current.temperature, unit) }}</span>
    </div>
    <p class="current__text">
      {{ condition.text }}
    </p>

    <!-- A description list (dl/dt/dd) is the semantic HTML element for
         label-value pairs. Wind speed comes from the API in km/h and is only
         rounded: it does not depend on the °C/°F switch. -->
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

<!-- Styles that apply to this component only. -->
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

/* Three equal columns for the three details. */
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
