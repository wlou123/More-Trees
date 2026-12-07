<script setup>
import { ref, computed } from 'vue'
import { useAuth } from '../composables/useAuth'
import { useEvents } from '../composables/useEvents'
import { useRegistrations } from '../composables/useRegistrations'

const { currentUser, isAuthenticated, isAdmin } = useAuth()
const { events } = useEvents()
const {
  registrations,
  isLoadingRegistrations,
  registrationsError,
  cancelRegistration: cancelFirestoreRegistration
} = useRegistrations('mine')
const cancelFeedback = ref({ message: '', type: 'success' })
const cancellingRegistrationId = ref('')

// Combine registrations with live event status and location data
const myRegisteredEvents = computed(() => {
  return registrations.value.map(registration => {
    const event = events.value.find(item => item.id === registration.eventId)
    return {
      ...registration,
      eventName: event?.name || registration.eventName,
      eventDate: event?.date || registration.eventDate,
      eventLocation: event
        ? `${event.location}, ${event.suburb}`
        : registration.eventLocation,
      eventStatus: event?.status || 'unknown'
    }
  })
})

// Cancel an individual event registration through a Cloud Function
const cancelRegistration = async event => {
  if (confirm(`Are you sure you want to cancel your sign-up for "${event.eventName}"?`)) {
    cancellingRegistrationId.value = event.id
    const result = await cancelFirestoreRegistration(event.id)
    cancellingRegistrationId.value = ''
    cancelFeedback.value = {
      message: result.message,
      type: result.success ? 'success' : 'danger'
    }
  }
}

const formatStatus = status => {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'
}
</script>

<template>
  <div class="profile-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Member Dashboard
        </span>
        <h1>Personal Information</h1>
        <p>Manage your account information and review your volunteer activity registrations.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div v-if="!isAuthenticated" class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div class="clean-card text-center p-5 shadow-sm">
              <i class="bi bi-person-x fs-1 text-muted mb-3 d-block"></i>
              <h3 class="h5 fw-bold text-dark mb-2">Sign-in Required</h3>
              <p class="text-muted mb-4">Please log in to your account to view personal information and registered events.</p>
              <router-link to="/login?redirect=/profile" class="btn btn-forest-primary px-4 fw-bold">
                Log In Now
              </router-link>
            </div>
          </div>
        </div>

        <div v-else class="row g-4 justify-content-center">
          <!-- User Profile Card -->
          <div class="col-12 col-lg-5">
            <div class="clean-card p-4 shadow-sm h-100">
              <div class="text-center pb-4 border-bottom mb-4">
                <div
                  class="d-inline-flex align-items-center justify-content-center bg-success text-white rounded-circle fs-2 fw-bold mb-3 shadow-sm"
                  style="width: 72px; height: 72px;"
                >
                  {{ (currentUser.firstName?.[0] || 'U').toUpperCase() }}
                </div>
                <h2 class="h4 fw-bold text-success-dark mb-1">
                  {{ currentUser.firstName }} {{ currentUser.lastName }}
                </h2>
                <span
                  class="badge px-3 py-1"
                  :class="isAdmin ? 'bg-danger text-white' : 'bg-success text-white'"
                >
                  {{ isAdmin ? 'Administrator' : 'Volunteer Member' }}
                </span>
              </div>

              <!-- Profile Details List -->
              <div class="d-flex flex-column gap-3">
                <div class="p-3 bg-light rounded border">
                  <span class="text-muted small d-block">First Name</span>
                  <strong class="text-dark">{{ currentUser.firstName || '-' }}</strong>
                </div>

                <div class="p-3 bg-light rounded border">
                  <span class="text-muted small d-block">Last Name</span>
                  <strong class="text-dark">{{ currentUser.lastName || '-' }}</strong>
                </div>

                <div class="p-3 bg-light rounded border">
                  <span class="text-muted small d-block">Email Address</span>
                  <strong class="text-dark">{{ currentUser.email || '-' }}</strong>
                </div>

                <div class="p-3 bg-light rounded border">
                  <span class="text-muted small d-block">Account Role</span>
                  <strong class="text-capitalize text-success-dark">{{ currentUser.role }}</strong>
                </div>
              </div>
            </div>
          </div>

          <!-- Registered Volunteer Activities -->
          <div class="col-12 col-lg-7">
            <div class="clean-card p-4 shadow-sm h-100">
              <div class="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <h3 class="h5 fw-bold text-success-dark mb-0">
                  <i class="bi bi-calendar-event me-2"></i> My Registered Activities
                </h3>
                <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-2 py-1">
                  {{ myRegisteredEvents.length }} Activity(s)
                </span>
              </div>

              <!-- Action Feedback Banner -->
              <div
                v-if="cancelFeedback.message"
                class="alert alert-dismissible fade show d-flex align-items-center justify-content-between py-2 px-3 mb-3 small shadow-sm"
                :class="cancelFeedback.type === 'success' ? 'alert-success' : 'alert-danger'"
                role="alert"
              >
                <div class="d-flex align-items-center gap-2">
                  <i
                    class="bi"
                    :class="cancelFeedback.type === 'success'
                      ? 'bi-check-circle-fill text-success'
                      : 'bi-exclamation-triangle-fill text-danger'"
                  ></i>
                  <div>{{ cancelFeedback.message }}</div>
                </div>
                <button
                  type="button"
                  class="btn-close"
                  @click="cancelFeedback.message = ''"
                  aria-label="Close"
                ></button>
              </div>

              <div v-if="isLoadingRegistrations" class="text-center text-muted py-5" role="status">
                <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                Loading your registrations...
              </div>

              <div v-else-if="registrationsError" class="alert alert-danger" role="alert">
                {{ registrationsError }}
              </div>

              <!-- Empty State when no events registered -->
              <div v-else-if="myRegisteredEvents.length === 0" class="text-center py-5">
                <i class="bi bi-calendar-x text-muted fs-1 mb-2 d-block"></i>
                <h4 class="h6 fw-bold text-secondary mb-2">No Registered Events Found</h4>
                <p class="text-muted small mb-4">
                  You haven't signed up for any community planting events yet. Join an event to help green Melbourne!
                </p>
                <router-link to="/volunteer/register#registration-form" class="btn btn-forest-primary btn-sm px-4 fw-bold">
                  Sign Up for an Event
                </router-link>
              </div>

              <!-- Registered Events List -->
              <div v-else class="d-flex flex-column gap-3">
                <div
                  v-for="event in myRegisteredEvents"
                  :key="event.id"
                  class="p-3 bg-white rounded border shadow-sm"
                >
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h4 class="h6 fw-bold text-success-dark mb-1">{{ event.eventName }}</h4>
                      <span class="badge bg-success-subtle text-success border border-success-subtle">
                        {{ formatStatus(event.status) }}
                      </span>
                      <span
                        v-if="event.eventStatus !== 'open'"
                        class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-1"
                      >
                        Event {{ formatStatus(event.eventStatus) }}
                      </span>
                    </div>

                    <!-- Cancel Registration Button -->
                    <button
                      v-if="event.status === 'confirmed'"
                      type="button"
                      class="btn btn-outline-danger btn-sm cancel-btn d-inline-flex align-items-center gap-1"
                      title="Cancel this registration"
                      aria-label="Cancel this registration"
                      :disabled="cancellingRegistrationId === event.id"
                      @click="cancelRegistration(event)"
                    >
                      <span
                        v-if="cancellingRegistrationId === event.id"
                        class="spinner-border spinner-border-sm"
                        aria-hidden="true"
                      ></span>
                      <i v-else class="bi bi-x-lg"></i>
                      <span class="small">{{ cancellingRegistrationId === event.id ? 'Cancelling' : 'Cancel' }}</span>
                    </button>
                  </div>

                  <div class="text-muted small mb-2">
                    <div><i class="bi bi-calendar3 me-1"></i> Date: <strong>{{ event.eventDate }}</strong></div>
                    <div><i class="bi bi-geo-alt me-1"></i> Location: {{ event.eventLocation }}</div>
                  </div>

                  <div class="pt-2 border-top d-flex justify-content-between align-items-center text-muted" style="font-size: 0.75rem;">
                    <span>Registration ID: <code>{{ event.id }}</code></span>
                    <span>Phone: {{ event.phoneNumber }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.cancel-btn {
  font-size: 0.8rem;
  padding: 0.25rem 0.6rem;
}
</style>
