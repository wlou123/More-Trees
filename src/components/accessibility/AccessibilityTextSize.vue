<script setup>
import { watch } from 'vue'
import { useLocalStorage } from '../../composables/useLocalStorage'

const textSize = useLocalStorage('more_trees_text_size', 'default')

const textSizeOptions = [
  { value: 'default', label: 'A', accessibleLabel: 'Use default text size' },
  { value: 'large', label: 'A+', accessibleLabel: 'Use large text size' },
  { value: 'extra-large', label: 'A++', accessibleLabel: 'Use extra large text size' }
]

watch(
  textSize,
  value => {
    const validValue = textSizeOptions.some(option => option.value === value) ? value : 'default'
    document.documentElement.dataset.textSize = validValue
  },
  { immediate: true }
)
</script>

<template>
  <div class="btn-group text-size-control" role="group" aria-label="Text size">
    <button
      v-for="option in textSizeOptions"
      :key="option.value"
      type="button"
      class="btn btn-sm btn-outline-secondary text-size-button"
      :class="{ active: textSize === option.value }"
      :aria-label="option.accessibleLabel"
      :aria-pressed="textSize === option.value"
      @click="textSize = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.text-size-control {
  white-space: nowrap;
}

.text-size-button {
  min-width: 2.25rem;
  color: var(--color-primary-dark);
  border-color: var(--color-primary);
  font-weight: 700;
}

.text-size-button:hover,
.text-size-button.active {
  color: #ffffff;
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

</style>
