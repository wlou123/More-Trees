<script setup>
import { useEvents } from '../../composables/useEvents'

const {
  events,
  isLoadingEvents,
  eventsError
} = useEvents()
</script>

<template>
  <section class="clean-card shadow-sm p-4 mb-4" aria-labelledby="eventManagementHeading">
    <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom">
      <div>
        <h2 id="eventManagementHeading" class="h4 fw-bold text-success-dark mb-1">
          <i class="bi bi-calendar2-check me-2"></i> Event Management
        </h2>
        <p class="text-muted small mb-0">
          Monitor fixed event capacity and confirmed registrations in real time.
        </p>
      </div>
    </div>

    <div v-if="eventsError" class="alert alert-danger" role="alert">
      {{ eventsError }}
    </div>

    <div v-else-if="isLoadingEvents" class="text-center text-muted py-4" role="status">
      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
      Loading events from Firestore...
    </div>

    <div v-else-if="events.length === 0" class="text-center py-4">
      <i class="bi bi-calendar-x fs-1 text-muted d-block mb-2"></i>
      <h3 class="h6 fw-bold">No Firestore events were found</h3>
      <p class="text-muted small mb-0">Contact the system administrator to restore the fixed event catalog.</p>
    </div>

    <div v-else class="table-responsive">
      <table class="table table-hover align-middle mb-0">
        <caption class="visually-hidden">Planting events and their current registration status</caption>
        <thead>
          <tr>
            <th scope="col">Event</th>
            <th scope="col">Date</th>
            <th scope="col" class="text-center">Capacity</th>
            <th scope="col" class="text-center">Confirmed</th>
            <th scope="col" class="text-center">Remaining</th>
            <th scope="col">Current Status</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="event in events" :key="event.id">
            <td>
              <div class="fw-semibold text-dark">{{ event.name }}</div>
              <small class="text-muted">{{ event.id }}</small>
            </td>
            <td>{{ event.date }}</td>
            <td class="text-center">{{ event.capacity }}</td>
            <td class="text-center">{{ event.confirmedCount }}</td>
            <td class="text-center fw-semibold">{{ event.spotsLeft }}</td>
            <td>
              <span
                class="badge border text-capitalize"
                :class="event.status === 'open'
                  ? 'bg-success-subtle text-success border-success-subtle'
                  : 'bg-secondary-subtle text-secondary border-secondary-subtle'"
              >
                {{ event.status }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}
</style>
