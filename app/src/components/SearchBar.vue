<script setup>
import { ref } from 'vue'
import { ApiError, searchCity } from '../lib/api.js'

const emit = defineEmits(['select'])

const query = ref('')
const results = ref([])
const loading = ref(false)
const message = ref('')

async function onSubmit() {
  const name = query.value.trim()
  message.value = ''
  results.value = []
  if (name.length < 2) {
    message.value = 'Введіть щонайменше дві літери'
    return
  }
  loading.value = true
  try {
    const found = await searchCity(name)
    if (found.length === 0) message.value = `Місто «${name}» не знайдено`
    else if (found.length === 1) choose(found[0])
    else results.value = found
  } catch (e) {
    message.value = e instanceof ApiError ? e.message : 'Під час пошуку сталася помилка'
  } finally {
    loading.value = false
  }
}

function choose(city) {
  results.value = []
  query.value = ''
  emit('select', city)
}

function placeOf(city) {
  return [city.region, city.country].filter(Boolean).join(', ')
}
</script>

<template>
  <section class="search">
    <form
      class="search__form"
      @submit.prevent="onSubmit"
    >
      <label
        class="visually-hidden"
        for="city-input"
      >Назва міста</label>
      <input
        id="city-input"
        v-model="query"
        type="search"
        placeholder="Місто, наприклад Львів"
        autocomplete="off"
      >
      <button
        type="submit"
        :disabled="loading"
      >
        {{ loading ? 'Пошук…' : 'Знайти' }}
      </button>
    </form>

    <p
      v-if="message"
      class="search__message"
      role="alert"
    >
      {{ message }}
    </p>

    <ul
      v-if="results.length"
      class="search__results"
      aria-label="Знайдені міста"
    >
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

<style scoped>
.search__form {
  display: flex;
  gap: 0.5rem;
}

.search__form input {
  flex: 1;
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
