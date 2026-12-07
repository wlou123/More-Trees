import { ref, watch } from 'vue'

const stateCache = new Map()

export function useLocalStorage(key, defaultValue) {
  if (stateCache.has(key)) {
    return stateCache.get(key)
  }

  // Initialize reactive state from localStorage or fallback to defaultValue
  const saved = localStorage.getItem(key)
  let initialValue = defaultValue
  if (saved !== null) {
    try {
      initialValue = JSON.parse(saved)
    } catch {
      initialValue = defaultValue
    }
  }
  const state = ref(initialValue)

  // Watch for changes and persist automatically to localStorage
  watch(
    state,
    (newValue) => {
      if (newValue === undefined || newValue === null) {
        localStorage.removeItem(key)
      } else {
        localStorage.setItem(key, JSON.stringify(newValue))
      }
    },
    { deep: true }
  )

  stateCache.set(key, state)
  return state
}
