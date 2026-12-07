<script setup>
import { ref, computed } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import DatePicker from 'primevue/datepicker'
import { FilterMatchMode } from '@primevue/core/api'
import { useRegistrations } from '../composables/useRegistrations'

const props = defineProps({
  registrations: {
    type: Array,
    default: () => []
  }
})

const registeredVolunteers = computed(() => props.registrations)
const { cancelRegistration } = useRegistrations('none')
const cancellingRegistrationId = ref('')
const actionFeedback = ref({ message: '', type: 'success' })

// Calculate total number of registered volunteers
const totalVolunteers = computed(() => registeredVolunteers.value.length)

// Calculate count of unique project locations
const uniqueEventsCount = computed(() => {
  const events = registeredVolunteers.value.map(v => v.eventName).filter(Boolean)
  return new Set(events).size
})

// Get full name of the latest registrant
const latestRegistration = computed(() => {
  if (registeredVolunteers.value.length === 0) return 'No registrations yet'
  return registeredVolunteers.value[0].fullName
})

const createFilters = () => ({
  global: { value: null, matchMode: FilterMatchMode.CONTAINS },
  volunteerSearch: { value: null, matchMode: FilterMatchMode.CONTAINS },
  phoneNumber: { value: null, matchMode: FilterMatchMode.CONTAINS },
  eventSearch: { value: null, matchMode: FilterMatchMode.CONTAINS },
  dateOfBirthDate: { value: null, matchMode: FilterMatchMode.DATE_IS },
  registeredOnDate: { value: null, matchMode: FilterMatchMode.DATE_IS },
  status: { value: null, matchMode: FilterMatchMode.EQUALS }
})

// Filter configuration for Volunteer Roster DataTable
const filters = ref(createFilters())

const clearFilters = () => {
  filters.value = createFilters()
}

// Cancel a registration and restore the event place
const removeRegistration = async recordId => {
  if (confirm('Are you sure you want to cancel this volunteer registration?')) {
    cancellingRegistrationId.value = recordId
    const result = await cancelRegistration(recordId)
    cancellingRegistrationId.value = ''
    actionFeedback.value = {
      message: result.message,
      type: result.success ? 'success' : 'danger'
    }
  }
}

const formatStatus = status => {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'
}

// Format date string for user display
const formatDate = (isoString) => {
  if (!isoString) return '-'
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  } catch {
    return isoString
  }
}

// Convert stored date values for calendar filtering
const parseDate = (dateValue) => {
  if (!dateValue) return null
  const date = new Date(dateValue)
  return Number.isNaN(date.getTime()) ? null : date
}

// Add searchable values for combined and formatted columns
const volunteerTableRows = computed(() => {
  return registeredVolunteers.value.map(volunteer => ({
    ...volunteer,
    volunteerSearch: `${volunteer.fullName || ''} ${volunteer.email || ''}`.trim(),
    eventSearch: `${volunteer.eventName || ''} ${volunteer.eventDate || ''}`.trim(),
    registeredOnSearch: formatDate(volunteer.registeredAt),
    dateOfBirthDate: parseDate(volunteer.dateOfBirth),
    registeredOnDate: parseDate(volunteer.registeredAt)
  }))
})
</script>

<template>
  <div class="registered-table-wrapper clean-card shadow-sm p-4 mt-5">
    <div
      v-if="actionFeedback.message"
      class="alert alert-dismissible fade show py-2 px-3"
      :class="actionFeedback.type === 'success' ? 'alert-success' : 'alert-danger'"
      role="alert"
    >
      {{ actionFeedback.message }}
      <button
        type="button"
        class="btn-close"
        aria-label="Close"
        @click="actionFeedback.message = ''"
      ></button>
    </div>

    <div class="row g-3 mb-4">
      <div class="col-12 col-sm-6 col-lg-4">
        <div class="p-3 bg-light rounded border d-flex align-items-center gap-3">
          <div class="bg-success text-white rounded p-2 fs-4 lh-1">
            <i class="bi bi-people-fill"></i>
          </div>
          <div>
            <div class="text-muted small">Total Registrations</div>
            <div class="h5 fw-bold text-success-dark mb-0">{{ totalVolunteers }} Volunteers</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-sm-6 col-lg-4">
        <div class="p-3 bg-light rounded border d-flex align-items-center gap-3">
          <div class="bg-primary text-white rounded p-2 fs-4 lh-1">
            <i class="bi bi-geo-alt-fill"></i>
          </div>
          <div>
            <div class="text-muted small">Active Project Sites</div>
            <div class="h5 fw-bold text-dark mb-0">{{ uniqueEventsCount }} Locations</div>
          </div>
        </div>
      </div>

      <div class="col-12 col-lg-4">
        <div class="p-3 bg-light rounded border d-flex align-items-center gap-3">
          <div class="bg-warning text-dark rounded p-2 fs-4 lh-1">
            <i class="bi bi-clock-history"></i>
          </div>
          <div>
            <div class="text-muted small">Latest Sign-up</div>
            <div class="h5 fw-bold text-dark mb-0 text-truncate" style="max-width: 180px;">
              {{ latestRegistration }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Search bar for registered volunteers -->
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom">
      <div>
        <h3 id="volunteerRosterHeading" class="h4 fw-bold text-success-dark mb-0">
          <i class="bi bi-table me-2" aria-hidden="true"></i> Volunteer Roster
        </h3>
      </div>

      <!-- Search Controls -->
      <div class="d-flex flex-column flex-sm-row gap-2 align-items-sm-center">
        <div class="search-input-box">
          <div class="input-group input-group-sm">
            <span class="input-group-text bg-white"><i class="bi bi-search text-muted"></i></span>
            <input
              type="text"
              class="form-control"
              placeholder="Search volunteers or events..."
              aria-label="Search all volunteer roster columns"
              v-model="filters['global'].value"
            />
          </div>
        </div>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm text-nowrap"
          @click="clearFilters"
        >
          <i class="bi bi-funnel me-1"></i> Clear Filters
        </button>
      </div>
    </div>

    <!-- DataTable -->
    <div
      class="datatable-responsive-container"
      role="region"
      aria-labelledby="volunteerRosterHeading"
      tabindex="0"
    >
      <div class="column-filter-grid volunteer-filter-grid">
        <div>
          <label class="visually-hidden" for="volunteerNameFilter">Filter by name or email</label>
          <input
            id="volunteerNameFilter"
            v-model="filters['volunteerSearch'].value"
            type="text"
            class="form-control form-control-sm column-filter-input"
            placeholder="Name or email"
          />
        </div>
        <div>
          <label class="visually-hidden" for="volunteerPhoneFilter">Filter by phone number</label>
          <input
            id="volunteerPhoneFilter"
            v-model="filters['phoneNumber'].value"
            type="text"
            class="form-control form-control-sm column-filter-input"
            placeholder="Phone number"
          />
        </div>
        <div>
          <label class="visually-hidden" for="volunteerEventFilter">Filter by assigned event</label>
          <input
            id="volunteerEventFilter"
            v-model="filters['eventSearch'].value"
            type="text"
            class="form-control form-control-sm column-filter-input"
            placeholder="Assigned event"
          />
        </div>
        <div>
          <label class="visually-hidden" for="volunteerBirthDateFilter">Filter by date of birth</label>
          <DatePicker
            v-model="filters['dateOfBirthDate'].value"
            inputId="volunteerBirthDateFilter"
            inputClass="form-control form-control-sm"
            class="column-date-filter"
            placeholder="Date of birth"
            dateFormat="dd M yy"
            showIcon
            showButtonBar
            fluid
          />
        </div>
        <div>
          <label class="visually-hidden" for="volunteerRegisteredDateFilter">Filter by registration date</label>
          <DatePicker
            v-model="filters['registeredOnDate'].value"
            inputId="volunteerRegisteredDateFilter"
            inputClass="form-control form-control-sm"
            class="column-date-filter"
            placeholder="Registered date"
            dateFormat="dd M yy"
            showIcon
            showButtonBar
            fluid
          />
        </div>
        <div>
          <label class="visually-hidden" for="volunteerStatusFilter">Filter by status</label>
          <select
            id="volunteerStatusFilter"
            v-model="filters['status'].value"
            class="form-select form-select-sm column-filter-select"
          >
            <option :value="null">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
        <div aria-hidden="true"></div>
      </div>
      <DataTable
        :value="volunteerTableRows"
        v-model:filters="filters"
        :globalFilterFields="[
          'volunteerSearch',
          'phoneNumber',
          'eventSearch',
          'dateOfBirth',
          'registeredOnSearch',
          'status'
        ]"
        :paginator="true"
        :rows="10"
        :rowsPerPageOptions="[5, 10]"
        dataKey="id"
        tableStyle="min-width: 72rem"
        stripedRows
        class="p-datatable-sm"
      >
        <template #empty>
          <div class="text-center py-4 text-muted">
            <i class="bi bi-inbox fs-2 d-block mb-2 text-secondary"></i>
            No Firestore volunteer registrations were found.
          </div>
        </template>

        <!-- Full Name Column with Sorting -->
        <Column
          field="fullName"
          filterField="volunteerSearch"
          header="Volunteer Name"
          sortable
          style="width: 20%"
        >
          <template #body="{ data }">
            <div class="fw-semibold text-dark">{{ data.fullName }}</div>
            <small class="text-muted">{{ data.email }}</small>
          </template>
        </Column>

        <!-- Phone Number Column -->
        <Column field="phoneNumber" header="Phone Number" style="width: 15%">
          <template #body="{ data }">
            <span class="font-monospace small">{{ data.phoneNumber }}</span>
          </template>
        </Column>

        <!-- Event Name & Date Column with Sorting -->
        <Column
          field="eventName"
          filterField="eventSearch"
          header="Assigned Event"
          sortable
          style="width: 23%"
        >
          <template #body="{ data }">
            <div class="fw-medium text-success-dark">{{ data.eventName }}</div>
            <small class="text-muted">
              <i class="bi bi-calendar-event me-1"></i>{{ data.eventDate || 'TBD' }}
            </small>
          </template>
        </Column>

        <!-- Date of Birth Column with Sorting -->
        <Column
          field="dateOfBirth"
          filterField="dateOfBirthDate"
          header="Date of Birth"
          sortable
          style="width: 13%"
        >
          <template #body="{ data }">
            <span>{{ data.dateOfBirth }}</span>
          </template>
        </Column>

        <!-- Registration Timestamp Column with Sorting -->
        <Column
          field="registeredAt"
          filterField="registeredOnDate"
          header="Registered On"
          sortable
          style="width: 13%"
        >
          <template #body="{ data }">
            <small class="text-muted">{{ formatDate(data.registeredAt) }}</small>
          </template>
        </Column>

        <!-- Status Column -->
        <Column field="status" header="Status" style="width: 10%">
          <template #body="{ data }">
            <span
              class="badge border px-2 py-1"
              :class="data.status === 'confirmed'
                ? 'bg-success-subtle text-success border-success-subtle'
                : 'bg-secondary-subtle text-secondary border-secondary-subtle'"
            >
              {{ formatStatus(data.status) }}
            </span>
          </template>
        </Column>

        <!-- Action Column (Cancel / Delete) -->
        <Column header="Action" style="width: 6%; text-align: center">
          <template #body="{ data }">
            <button
              v-if="data.status === 'confirmed'"
              type="button"
              class="btn btn-outline-danger btn-sm rounded-circle delete-btn"
              title="Cancel Registration"
              aria-label="Cancel Registration"
              :disabled="cancellingRegistrationId === data.id"
              @click="removeRegistration(data.id)"
            >
              <span
                v-if="cancellingRegistrationId === data.id"
                class="spinner-border spinner-border-sm"
                aria-hidden="true"
              ></span>
              <i v-else class="bi bi-x-lg"></i>
            </button>
            <span v-else class="text-muted" aria-label="No action available">&mdash;</span>
          </template>
        </Column>
      </DataTable>
    </div>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.search-input-box {
  min-width: 260px;
}

.column-filter-input,
.column-filter-select {
  width: 100%;
}

.column-filter-grid {
  display: grid;
  gap: 0.5rem;
  align-items: center;
  padding: 0.75rem 0.5rem;
  border-radius: 0.5rem 0.5rem 0 0;
}

.volunteer-filter-grid {
  grid-template-columns:
    minmax(0, 20fr) minmax(0, 15fr) minmax(0, 23fr) minmax(0, 13fr)
    minmax(0, 13fr) minmax(0, 10fr) minmax(0, 6fr);
  min-width: 72rem;
}

.column-filter-grid > * {
  min-width: 0;
}

:deep(.column-date-filter .p-datepicker-input) {
  min-width: 0;
}

.delete-btn {
  width: 32px;
  height: 32px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.datatable-responsive-container {
  overflow-x: auto;
}
</style>
