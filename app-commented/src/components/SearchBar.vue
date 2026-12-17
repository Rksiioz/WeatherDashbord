<!--
  SearchBar: the city search box.
  The user types a name and presses Enter or "Знайти". The component calls the
  API itself, shows its own hints and errors ("Місто ... не знайдено"), and when
  a city is chosen it emits a "select" event with that city to App.vue.
  Class names follow the BEM style: block "search", elements "search__form",
  "search__results" and so on.
-->

<script setup>
// ref() creates reactive state: when .value changes, Vue re-renders
// the parts of the template that use it.
import { ref } from 'vue'
import { ApiError, searchCity } from '../lib/api.js'

// The component reports the chosen city to its parent through the "select"
// event instead of loading the forecast itself. App.vue stays in charge of
// the forecast; this component only finds a city.
const emit = defineEmits(['select'])

// Component state:
//   query   - text in the input (two-way bound with v-model);
//   results - cities to choose from when the search found several;
//   loading - true while the request runs (disables the button);
//   message - hint or error text shown under the input.
const query = ref('')
const results = ref([])
const loading = ref(false)
const message = ref('')

// Called when the form is submitted (Enter key or the button).
async function onSubmit() {
  const name = query.value.trim()
  // Clear whatever the previous search showed.
  message.value = ''
  results.value = []
  // Same rule as in searchCity(): tell the user why nothing happens
  // instead of silently returning an empty result.
  if (name.length < 2) {
    message.value = 'Введіть щонайменше дві літери'
    return
  }
  loading.value = true
  try {
    const found = await searchCity(name)
    // Three outcomes: nothing found -> message; exactly one city -> pick it
    // right away; several -> show a list ("Одеса" exists in Ukraine and in
    // four US states).
    if (found.length === 0) message.value = `Місто «${name}» не знайдено`
    else if (found.length === 1) choose(found[0])
    else results.value = found
  // ApiError messages are written for users; any other error is a bug,
  // so a generic text is shown instead of a technical message.
  } catch (e) {
    message.value = e instanceof ApiError ? e.message : 'Під час пошуку сталася помилка'
  // finally runs after success and after an error, so the button is
  // always enabled again.
  } finally {
    loading.value = false
  }
}

// Hides the list, clears the input and passes the city up to App.vue.
function choose(city) {
  results.value = []
  query.value = ''
  emit('select', city)
}

// "Одеська Область, Україна". filter(Boolean) drops empty parts, so a city
// without a region does not get a stray comma.
function placeOf(city) {
  return [city.region, city.country].filter(Boolean).join(', ')
}
</script>

<template>
  <section class="search">
    <!-- @submit.prevent calls onSubmit and cancels the browser's default form
         submission (a full page reload). Using a real <form> makes the Enter key
         work without extra code. -->
    <form
      class="search__form"
      @submit.prevent="onSubmit"
    >
      <!-- Visually hidden label (class from style.css): invisible on screen, but
           screen readers announce "Назва міста" for the input. -->
      <label
        class="visually-hidden"
        for="city-input"
      >Назва міста</label>
      <!-- v-model keeps the input text and `query` in sync in both directions.
           autocomplete="off" hides the browser's own suggestion list. -->
      <input
        id="city-input"
        v-model="query"
        type="search"
        placeholder="Місто, наприклад Львів"
        autocomplete="off"
      >
      <!-- :disabled prevents a second request while one is still running. -->
      <button
        type="submit"
        :disabled="loading"
      >
        {{ loading ? 'Пошук…' : 'Знайти' }}
      </button>
    </form>

    <!-- role="alert": screen readers read the message as soon as it appears. -->
    <p
      v-if="message"
      class="search__message"
      role="alert"
    >
      {{ message }}
    </p>

    <!-- Rendered only when there is something to choose from (v-if). -->
    <ul
      v-if="results.length"
      class="search__results"
      aria-label="Знайдені міста"
    >
      <!-- :key gives Vue a stable identity for each item, so it can update the
           list without re-creating every element. -->
      <li
        v-for="city in results"
        :key="city.id"
      >
        <button
          type="button"
          @click="choose(city)"
        >
          <strong>{{ city.name }}</strong>
          <span>{{ placeOf(city) }}</span>
        </button>
      </li>
    </ul>
  </section>
</template>

<!-- scoped: Vue rewrites these selectors so they apply only to this
     component's elements. Colours and radius are CSS variables from style.css. -->
<style scoped>
.search__form {
  display: flex;
  gap: 0.5rem;
}

.search__form input {
  flex: 1;
  /* Lets the input shrink below its default width on narrow phone screens. */
  min-width: 0;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font: inherit;
}

.search__message {
  margin: 0.5rem 0 0;
  color: var(--error);
}

/* The list of found cities looks like a card attached under the input. */
.search__results {
  list-style: none;
  margin: 0.5rem 0 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--card);
  overflow: hidden;
}

.search__results li + li {
  border-top: 1px solid var(--border);
}

/* Each city is a full-width <button> (reachable with Tab and Enter),
   restyled to look like a list row instead of the blue default button. */
.search__results button {
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0.6rem 0.8rem;
  border: 0;
  border-radius: 0;
  background: none;
  color: inherit;
  text-align: left;
}

.search__results button:hover {
  background: var(--hover);
}

.search__results span {
  font-size: 0.875rem;
  color: var(--muted);
}
</style>
