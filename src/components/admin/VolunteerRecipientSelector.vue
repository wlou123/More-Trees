<script setup>
import { computed, ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  users: {
    type: Array,
    default: () => []
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  disabled: {
    type: Boolean,
    default: false
  },
  maximumRecipients: {
    type: Number,
    default: 50
  },
  errorMessage: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue'])

const searchQuery = ref('')
const selectionNotice = ref('')

const volunteerOptions = computed(() => {
  return props.users
    .filter(user => user.role === 'volunteer' && user.id && user.email)
    .map(user => {
      const fullName =
        user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Volunteer'

      return {
        id: user.id,
        fullName,
        email: user.email,
        searchText: `${fullName} ${user.email}`.toLowerCase()
      }
    })
    .sort((first, second) => first.fullName.localeCompare(second.fullName))
})

const filteredVolunteers = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) return volunteerOptions.value
  return volunteerOptions.value.filter(volunteer => volunteer.searchText.includes(query))
})

const selectedIds = computed(() => new Set(props.modelValue))
const selectedCount = computed(() => props.modelValue.length)
const allFilteredSelected = computed(() => {
  return (
    filteredVolunteers.value.length > 0 &&
    filteredVolunteers.value.every(volunteer => selectedIds.value.has(volunteer.id))
  )
})

const updateSelection = recipientIds => {
  selectionNotice.value = ''
  emit('update:modelValue', recipientIds)
}

const toggleVolunteer = volunteerId => {
  if (props.disabled) return

  if (selectedIds.value.has(volunteerId)) {
    updateSelection(props.modelValue.filter(recipientId => recipientId !== volunteerId))
    return
  }

  if (selectedCount.value >= props.maximumRecipients) {
    selectionNotice.value = `You can select up to ${props.maximumRecipients} volunteers.`
    return
  }

  updateSelection([...props.modelValue, volunteerId])
}

const selectFilteredVolunteers = () => {
  if (props.disabled) return

  const combinedIds = [
    ...props.modelValue,
    ...filteredVolunteers.value.map(volunteer => volunteer.id)
  ]
  const uniqueIds = [...new Set(combinedIds)]

  if (uniqueIds.length > props.maximumRecipients) {
    selectionNotice.value = `Only the first ${props.maximumRecipients} volunteers were selected.`
  } else {
    selectionNotice.value = ''
  }

  emit('update:modelValue', uniqueIds.slice(0, props.maximumRecipients))
}

const clearSelection = () => updateSelection([])

watch(
  volunteerOptions,
  options => {
    const validIds = new Set(options.map(volunteer => volunteer.id))
    const nextSelection = props.modelValue.filter(recipientId => validIds.has(recipientId))

    if (nextSelection.length !== props.modelValue.length) {
      emit('update:modelValue', nextSelection)
    }
  },
  { deep: true }
)
</script>

<template>
  <div
    class="recipient-selector"
    :class="{ 'recipient-selector-invalid': errorMessage }"
    :aria-invalid="Boolean(errorMessage)"
    aria-describedby="emailRecipientHelp emailRecipientError"
  >
    <div class="d-flex flex-column flex-sm-row align-items-sm-center gap-2 mb-2">
      <div class="input-group input-group-sm flex-grow-1">
        <span class="input-group-text bg-white" aria-hidden="true">
          <i class="bi bi-search"></i>
        </span>
        <input
          v-model="searchQuery"
          type="search"
          class="form-control"
          placeholder="Search volunteers by name or email"
          aria-label="Search registered volunteers"
          :disabled="disabled || isLoading"
        />
      </div>

      <div class="d-flex gap-2 flex-shrink-0">
        <button
          type="button"
          class="btn btn-outline-success btn-sm"
          :disabled="disabled || isLoading || filteredVolunteers.length === 0 || allFilteredSelected"
          @click="selectFilteredVolunteers"
        >
          Select All
        </button>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="disabled || selectedCount === 0"
          @click="clearSelection"
        >
          Clear
        </button>
      </div>
    </div>

    <div class="d-flex justify-content-between align-items-center mb-2 small text-muted">
      <span>{{ filteredVolunteers.length }} registered volunteers shown</span>
      <span class="fw-semibold text-success-dark">
        {{ selectedCount }} / {{ maximumRecipients }} selected
      </span>
    </div>

    <div v-if="isLoading" class="recipient-list text-center text-muted py-4" role="status">
      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
      Loading registered volunteers...
    </div>

    <div v-else-if="volunteerOptions.length === 0" class="recipient-list text-center text-muted py-4">
      No registered volunteer accounts are available.
    </div>

    <div v-else-if="filteredVolunteers.length === 0" class="recipient-list text-center text-muted py-4">
      No volunteers match your search.
    </div>

    <div v-else class="recipient-list" role="group" aria-label="Registered volunteer recipients">
      <label
        v-for="volunteer in filteredVolunteers"
        :key="volunteer.id"
        class="recipient-option d-flex align-items-start gap-3"
        :class="{ 'recipient-option-selected': selectedIds.has(volunteer.id) }"
      >
        <input
          type="checkbox"
          class="form-check-input mt-1 flex-shrink-0"
          :checked="selectedIds.has(volunteer.id)"
          :disabled="disabled"
          @change="toggleVolunteer(volunteer.id)"
        />
        <span class="min-w-0">
          <span class="d-block fw-semibold text-dark text-truncate">{{ volunteer.fullName }}</span>
          <span class="d-block small text-muted text-truncate">{{ volunteer.email }}</span>
        </span>
      </label>
    </div>

    <div v-if="selectionNotice" class="form-text text-warning-emphasis mt-2" role="status">
      {{ selectionNotice }}
    </div>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.recipient-selector {
  border: 1px solid var(--bs-border-color);
  border-radius: 0.5rem;
  padding: 0.75rem;
  background-color: #fff;
}

.recipient-selector-invalid {
  border-color: var(--bs-danger);
}

.recipient-list {
  max-height: 260px;
  overflow-y: auto;
  border: 1px solid var(--bs-border-color);
  border-radius: 0.375rem;
}

.recipient-option {
  padding: 0.75rem;
  cursor: pointer;
  border-bottom: 1px solid var(--bs-border-color);
}

.recipient-option:last-child {
  border-bottom: 0;
}

.recipient-option:hover,
.recipient-option-selected {
  background-color: var(--color-mint-light);
}

.recipient-option:focus-within {
  outline: 2px solid var(--bs-success);
  outline-offset: -2px;
}

.min-w-0 {
  min-width: 0;
}
</style>
