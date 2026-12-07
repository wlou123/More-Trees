<script setup>
import { ref, computed } from 'vue'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import DatePicker from 'primevue/datepicker'
import { FilterMatchMode } from '@primevue/core/api'
import { useAuth } from '../composables/useAuth'
import { useEvents } from '../composables/useEvents'
import { useLocalStorage } from '../composables/useLocalStorage'
import { useRegistrations } from '../composables/useRegistrations'
import AdminEmailComposer from '../components/admin/AdminEmailComposer.vue'
import AdminEventChart from '../components/admin/AdminEventChart.vue'
import AdminEventManager from '../components/admin/AdminEventManager.vue'
import RegisteredTable from './RegisteredTable.vue'
import {
  exportVolunteerInformationCsv,
  exportVolunteerInformationPdf,
} from '../utils/exportVolunteerInformation'

const { currentUser, usersList, isAuthReady, deleteUser } = useAuth()
const { events, isLoadingEvents, eventsError } = useEvents()
const {
  registrations: registeredVolunteers,
  isLoadingRegistrations,
  registrationsError,
} = useRegistrations('admin')
const donationHistory = useLocalStorage('more_trees_donations', [])

const actionFeedback = ref({ message: '', type: 'success' })
const deletingUserId = ref(null)
const processedUserRows = ref([])
const hasProcessedUserRows = ref(false)
const isExporting = ref(false)

const totalVolunteersCount = computed(() => registeredVolunteers.value.length)
const totalEventsCount = computed(() => {
  return events.value.filter((event) => event.status === 'open').length
})
const totalDonationsCount = computed(() => donationHistory.value.length)
const totalUsersCount = computed(() => usersList.value.length)
const administratorAccountsCount = computed(() => {
  return usersList.value.filter((user) => user.role === 'admin').length
})
const volunteerAccountsCount = computed(() => {
  return usersList.value.filter((user) => user.role === 'volunteer').length
})
const userTypeSummary = computed(() => {
  const administratorLabel = administratorAccountsCount.value === 1
    ? 'Administrator'
    : 'Administrators'
  const volunteerLabel = volunteerAccountsCount.value === 1 ? 'Volunteer' : 'Volunteers'
  return `${administratorAccountsCount.value} ${administratorLabel} · ${volunteerAccountsCount.value} ${volunteerLabel}`
})

const createUserFilters = () => ({
  accountSearch: { value: null, matchMode: FilterMatchMode.CONTAINS },
  role: { value: null, matchMode: FilterMatchMode.EQUALS },
  id: { value: null, matchMode: FilterMatchMode.CONTAINS },
  joinedOnDate: { value: null, matchMode: FilterMatchMode.DATE_IS },
})

// Filter configuration for User Accounts DataTable
const userFilters = ref(createUserFilters())

// Format ISO date strings
const formatDate = (isoString) => {
  if (!isoString) return '-'
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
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
const userTableRows = computed(() => {
  return usersList.value.map((user) => ({
    ...user,
    accountSearch:
      `${user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim()} ${user.email || ''}`.trim(),
    joinedOnDate: parseDate(user.createdAt),
  }))
})

// Keep the complete filtered and sorted table result for export.
const handleUserTableValueChange = (rows) => {
  processedUserRows.value = rows
  hasProcessedUserRows.value = true
}

const volunteerExportRows = computed(() => {
  const tableRows = hasProcessedUserRows.value ? processedUserRows.value : userTableRows.value
  const eventNames = new Map(events.value.map((event) => [event.id, event.name]))

  return tableRows
    .filter((user) => user.role === 'volunteer')
    .map((user) => {
      const registeredEvents = registeredVolunteers.value
        .filter((registration) => {
          return registration.userId === user.id && registration.status === 'confirmed'
        })
        .map((registration) => eventNames.get(registration.eventId) || registration.eventName)
        .filter(Boolean)

      return {
        accountId: user.id,
        fullName: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        email: user.email || '',
        role: 'Volunteer',
        joinedOn: formatDate(user.createdAt),
        registeredEvents: [...new Set(registeredEvents)].sort().join('; ') || 'None',
      }
    })
})

const exportDisabled = computed(() => {
  return (
    !isAuthReady.value ||
    isLoadingEvents.value ||
    isLoadingRegistrations.value ||
    Boolean(registrationsError.value) ||
    isExporting.value ||
    volunteerExportRows.value.length === 0
  )
})

const exportButtonTitle = computed(() => {
  if (!isAuthReady.value || isLoadingEvents.value || isLoadingRegistrations.value) {
    return 'Loading volunteer information.'
  }
  if (registrationsError.value) return 'Unable to load registration data for export.'
  if (volunteerExportRows.value.length === 0) {
    return 'No volunteer information available to export.'
  }
  return 'Export filtered volunteer information'
})

const handleVolunteerExport = async (format) => {
  if (exportDisabled.value) return

  isExporting.value = true
  try {
    if (format === 'csv') {
      exportVolunteerInformationCsv(volunteerExportRows.value)
    } else {
      await exportVolunteerInformationPdf(volunteerExportRows.value)
    }
    actionFeedback.value = {
      message: `Volunteer information exported successfully as ${format.toUpperCase()}.`,
      type: 'success',
    }
  } catch {
    actionFeedback.value = {
      message: 'Unable to export volunteer information.',
      type: 'danger',
    }
  } finally {
    isExporting.value = false
  }
}

// Delete user handler
const handleDeleteUser = async (user) => {
  const userName =
    user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
  if (
    confirm(
      `Are you sure you want to delete the volunteer account for "${userName}" (${user.email})? This action cannot be undone.`,
    )
  ) {
    deletingUserId.value = user.id
    const result = await deleteUser(user.id)
    deletingUserId.value = null
    actionFeedback.value = {
      message: result.message,
      type: result.success ? 'success' : 'danger',
    }
  }
}
</script>

<template>
  <div class="admin-portal-view">
    <section class="page-banner">
      <div class="container">
        <span
          class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold"
        >
          <i class="bi bi-shield-check me-1"></i> System Administration
        </span>
        <h1>Admin Portal</h1>
        <p>Manage volunteer rosters, user accounts, and email communications.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <!-- Admin Profile Info Card -->
        <div
          class="clean-card p-4 mb-4 shadow-sm d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3"
        >
          <div class="d-flex align-items-center gap-3">
            <div
              class="bg-success text-white rounded-circle d-flex align-items-center justify-content-center"
              style="width: 48px; height: 48px"
            >
              <i class="bi bi-person-badge fs-4"></i>
            </div>
            <div>
              <h2 class="h5 fw-bold text-dark mb-0">
                {{ currentUser?.fullName || 'Administrator' }}
              </h2>
              <span class="text-muted small">{{ currentUser?.email }} &bull; </span>
              <span class="badge bg-success">Admin Access</span>
            </div>
          </div>
          <div>
            <span class="text-muted small">Access Level: <strong>Full Management</strong></span>
          </div>
        </div>

        <!-- Feedback Alert Banner -->
        <div
          v-if="actionFeedback.message"
          class="alert alert-dismissible fade show mb-4 border-0 shadow-sm"
          :class="actionFeedback.type === 'success' ? 'alert-success' : 'alert-danger'"
          role="alert"
        >
          <div class="d-flex align-items-center gap-2">
            <i
              class="bi fs-5"
              :class="
                actionFeedback.type === 'success'
                  ? 'bi-check-circle-fill text-success'
                  : 'bi-exclamation-triangle-fill text-danger'
              "
            ></i>
            <div>{{ actionFeedback.message }}</div>
          </div>
          <button
            type="button"
            class="btn-close"
            @click="actionFeedback.message = ''"
            aria-label="Close"
          ></button>
        </div>

        <!-- Metric Summary Cards -->
        <div class="row g-3 mb-4">
          <div class="col-6 col-lg-3">
            <div class="clean-card p-3 text-center">
              <div class="text-muted small mb-1">Event Registrations</div>
              <div class="h3 fw-bold text-success-dark mb-0">{{ totalVolunteersCount }}</div>
            </div>
          </div>
          <div class="col-6 col-lg-3">
            <div class="clean-card p-3 text-center">
              <div class="text-muted small mb-1">Active Events</div>
              <div class="h3 fw-bold text-success-dark mb-0">{{ totalEventsCount }}</div>
            </div>
          </div>
          <div class="col-6 col-lg-3">
            <div class="clean-card p-3 text-center">
              <div class="text-muted small mb-1">User Accounts</div>
              <div class="h3 fw-bold text-success-dark mb-0">{{ totalUsersCount }}</div>
              <div class="text-muted small mt-1">{{ userTypeSummary }}</div>
            </div>
          </div>
          <div class="col-6 col-lg-3">
            <div class="clean-card p-3 text-center">
              <div class="text-muted small mb-1">Sponsorship Receipts</div>
              <div class="h3 fw-bold text-success-dark mb-0">{{ totalDonationsCount }}</div>
            </div>
          </div>
        </div>

        <AdminEventChart
          :events="events"
          :is-loading="isLoadingEvents"
          :error-message="eventsError"
        />

        <AdminEventManager />

        <AdminEmailComposer />

        <!-- Volunteer Accounts Management Section -->
        <div class="clean-card shadow-sm p-4 mb-4">
          <div
            class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom"
          >
            <div>
              <h2 id="volunteerAccountsHeading" class="h4 fw-bold text-success-dark mb-1">
                <i class="bi bi-person-gear me-2" aria-hidden="true"></i> Volunteer Accounts Management
              </h2>
              <p class="text-muted small mb-0">View and manage registered volunteer accounts.</p>
            </div>

            <!-- Export Controls -->
            <div class="d-flex align-items-center">
              <div class="dropdown">
                <button
                  type="button"
                  class="btn btn-outline-success btn-sm dropdown-toggle text-nowrap"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                  :disabled="exportDisabled"
                  :title="exportButtonTitle"
                >
                  <span
                    v-if="isExporting"
                    class="spinner-border spinner-border-sm me-1"
                    aria-hidden="true"
                  ></span>
                  <i v-else class="bi bi-download me-1"></i>
                  Export
                </button>
                <ul class="dropdown-menu dropdown-menu-end shadow-sm">
                  <li>
                    <button
                      type="button"
                      class="dropdown-item"
                      @click="handleVolunteerExport('csv')"
                    >
                      <i class="bi bi-filetype-csv me-2 text-success"></i>
                      Export as CSV
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      class="dropdown-item"
                      @click="handleVolunteerExport('pdf')"
                    >
                      <i class="bi bi-file-earmark-pdf me-2 text-danger"></i>
                      Export as PDF
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <!-- Users DataTable -->
          <div
            class="datatable-responsive-container"
            role="region"
            aria-labelledby="volunteerAccountsHeading"
            tabindex="0"
          >
            <div class="column-filter-grid account-filter-grid">
              <div>
                <label class="visually-hidden" for="accountUserFilter"
                  >Filter by name or email</label
                >
                <input
                  id="accountUserFilter"
                  v-model="userFilters['accountSearch'].value"
                  type="text"
                  class="form-control form-control-sm column-filter-input"
                  placeholder="Name or email"
                />
              </div>
              <div>
                <label class="visually-hidden" for="accountRoleFilter">Filter by role</label>
                <select
                  id="accountRoleFilter"
                  v-model="userFilters['role'].value"
                  class="form-select form-select-sm column-filter-select"
                >
                  <option :value="null">All roles</option>
                  <option value="admin">Administrator</option>
                  <option value="volunteer">Volunteer</option>
                </select>
              </div>
              <div>
                <label class="visually-hidden" for="accountIdFilter">Filter by account ID</label>
                <input
                  id="accountIdFilter"
                  v-model="userFilters['id'].value"
                  type="text"
                  class="form-control form-control-sm column-filter-input"
                  placeholder="Account ID"
                />
              </div>
              <div>
                <label class="visually-hidden" for="accountJoinedDateFilter"
                  >Filter by joined date</label
                >
                <DatePicker
                  v-model="userFilters['joinedOnDate'].value"
                  inputId="accountJoinedDateFilter"
                  inputClass="form-control form-control-sm"
                  class="column-date-filter"
                  placeholder="Joined date"
                  dateFormat="dd M yy"
                  showIcon
                  showButtonBar
                  fluid
                />
              </div>
              <div aria-hidden="true"></div>
            </div>
            <DataTable
              :value="userTableRows"
              v-model:filters="userFilters"
              :paginator="true"
              :rows="10"
              :rowsPerPageOptions="[5, 10]"
              dataKey="id"
              tableStyle="min-width: 50rem"
              stripedRows
              class="p-datatable-sm"
              @value-change="handleUserTableValueChange"
            >
              <template #empty>
                <div class="text-center py-4 text-muted">
                  <i class="bi bi-person-x fs-2 d-block mb-2 text-secondary"></i>
                  No user accounts found.
                </div>
              </template>

              <!-- Account Name & Email Column -->
              <Column
                field="fullName"
                filterField="accountSearch"
                header="Account User"
                sortable
                style="width: 34%"
              >
                <template #body="{ data }">
                  <div class="fw-semibold text-dark">
                    {{ data.fullName || `${data.firstName || ''} ${data.lastName || ''}` }}
                  </div>
                  <small class="text-muted">{{ data.email }}</small>
                </template>
              </Column>

              <!-- Role Column -->
              <Column field="role" header="Role" sortable style="width: 18%">
                <template #body="{ data }">
                  <span
                    class="badge px-2 py-1"
                    :class="
                      data.role === 'admin' ? 'bg-danger text-white' : 'bg-success text-white'
                    "
                  >
                    {{ data.role === 'admin' ? 'Administrator' : 'Volunteer' }}
                  </span>
                </template>
              </Column>

              <!-- Account ID Column -->
              <Column field="id" header="Account ID" style="width: 17%">
                <template #body="{ data }">
                  <span class="font-monospace small text-muted">{{ data.id }}</span>
                </template>
              </Column>

              <!-- Date Created Column -->
              <Column
                field="createdAt"
                filterField="joinedOnDate"
                header="Joined On"
                sortable
                style="width: 20%"
              >
                <template #body="{ data }">
                  <small class="text-muted">{{ formatDate(data.createdAt) }}</small>
                </template>
              </Column>

              <!-- Actions Column -->
              <Column header="Action" style="width: 11%; text-align: center">
                <template #body="{ data }">
                  <span
                    v-if="data.role === 'admin'"
                    class="badge bg-secondary-subtle text-secondary border px-2 py-1 small"
                  >
                    Protected
                  </span>
                  <button
                    v-else
                    type="button"
                    class="btn btn-outline-danger btn-sm delete-btn"
                    title="Delete Volunteer Account"
                    aria-label="Delete Volunteer Account"
                    :disabled="deletingUserId === data.id"
                    @click="handleDeleteUser(data)"
                  >
                    <span
                      v-if="deletingUserId === data.id"
                      class="spinner-border spinner-border-sm"
                      aria-hidden="true"
                    ></span>
                    <i v-else class="bi bi-trash"></i>
                  </button>
                </template>
              </Column>
            </DataTable>
          </div>
        </div>

        <!-- Volunteer Roster Management (Event Signups) -->
        <RegisteredTable :registrations="registeredVolunteers" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.column-filter-input,
.column-filter-select {
  width: 100%;
}

.column-filter-grid {
  display: grid;
  gap: 0.5rem;
  align-items: center;
  min-width: 50rem;
  padding: 0.75rem 0.5rem;
  border-radius: 0.5rem 0.5rem 0 0;
}

.account-filter-grid {
  grid-template-columns: minmax(0, 34fr) minmax(0, 18fr) minmax(0, 17fr) minmax(0, 20fr) minmax(
      0,
      11fr
    );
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
