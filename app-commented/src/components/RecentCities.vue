<!--
  RecentCities: a row of buttons with the last searched cities.
  Clicking one emits "select" with that city, exactly like SearchBar does,
  so App.vue handles both the same way.
-->

<script setup>
// cities - the list kept by App.vue (loaded from localStorage on start).
// The component only displays it; App.vue updates and saves it.
defineProps({
  cities: { type: Array, required: true },
})

// Same event name as in SearchBar, so the parent can reuse one handler.
const emit = defineEmits(['select'])
</script>

<template>
  <!-- <nav> with a label: screen readers announce it as the "Останні міста"
       navigation region. -->
  <nav
    class="recent"
    aria-label="Останні міста"
  >
    <span class="recent__label">Нещодавні:</span>
    <!-- One button per city; the newest city is first. -->
    <button
      v-for="city in cities"
      :key="city.id"
      type="button"
      class="recent__city"
      @click="emit('select', city)"
    >
      {{ city.name }}
    </button>
  </nav>
</template>

<!-- Styles that apply to this component only. -->
<style scoped>
.recent {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.recent__label {
  font-size: 0.875rem;
  color: var(--muted);
}

/* Pill-shaped buttons (border-radius: 999px makes the ends fully round). */
.recent__city {
  padding: 0.25rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--card);
  color: inherit;
  font-size: 0.875rem;
}

.recent__city:hover {
  background: var(--hover);
}
</style>
