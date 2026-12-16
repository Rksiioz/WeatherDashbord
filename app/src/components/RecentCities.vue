<script setup>
defineProps({
  cities: { type: Array, required: true },
})

const emit = defineEmits(['select'])
</script>

<template>
  <nav
    class="recent"
    aria-label="Останні міста"
  >
    <span class="recent__label">Нещодавні:</span>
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
