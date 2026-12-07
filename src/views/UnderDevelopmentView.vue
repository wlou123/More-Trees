<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()

const pageTitle = computed(() => route.meta.title || 'Page')
const sectionCategory = computed(() => route.meta.category || 'More Trees')
</script>

<template>
  <div class="under-development-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          {{ sectionCategory }}
        </span>
        <h1>{{ pageTitle }}</h1>
        <p class="text-muted">Under Development</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container text-center py-5">
        <div class="clean-card p-5 mx-auto" style="max-width: 600px;">
          <div class="mb-3 text-secondary">
            <i class="bi bi-tools fs-1"></i>
          </div>
          <h2 class="h4 fw-bold text-success-dark mb-2">{{ pageTitle }}</h2>
          <p class="text-muted mb-0">
            Under Development
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}
</style>
