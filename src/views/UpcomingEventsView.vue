<script setup>
import EventMap from '../components/events/EventMap.vue'
import { useEvents } from '../composables/useEvents'

const { events, isLoadingEvents, eventsError } = useEvents()
</script>

<template>
  <div class="upcoming-events-view">
    <section class="page-banner">
      <div class="container">
        <span
          class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold"
        >
          <i class="bi bi-geo-alt me-1"></i> Volunteer
        </span>
        <h1>Upcoming Planting Events</h1>
        <p>Explore planting sites across Melbourne and plan your trip to the event.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div v-if="isLoadingEvents" class="clean-card text-center text-muted py-5" role="status">
          <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
          Loading planting events from Firestore...
        </div>
        <div v-else-if="eventsError" class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-triangle-fill me-2"></i>{{ eventsError }}
        </div>
        <div v-else-if="events.length === 0" class="clean-card text-center py-5">
          <i class="bi bi-calendar-x fs-1 text-muted d-block mb-2"></i>
          <h2 class="h5 fw-bold">No planting events are available</h2>
          <p class="text-muted mb-0">Please check back after the event catalog has been published.</p>
        </div>
        <EventMap v-else :events="events" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}
</style>
