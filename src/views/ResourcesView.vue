<script setup>
import { computed, reactive, ref } from 'vue'

const apiBaseUrl = computed(() => `${window.location.origin}/api/v1`)

const endpoints = computed(() => [
  {
    id: 'event-list',
    title: 'List Planting Events',
    description: 'Retrieve all public planting events ordered by date.',
    path: '/events',
    example: `${apiBaseUrl.value}/events`
  },
  {
    id: 'event-detail',
    title: 'Get a Planting Event',
    description: 'Retrieve one public planting event using its event ID.',
    path: '/events/EVT-001',
    example: `${apiBaseUrl.value}/events/EVT-001`
  }
])

const activeRequest = ref('')
const endpointResults = reactive({})
const copyFeedback = ref('')

const copyEndpoint = async endpoint => {
  copyFeedback.value = ''
  try {
    await navigator.clipboard.writeText(endpoint.example)
    copyFeedback.value = `${endpoint.title} URL copied.`
  } catch {
    copyFeedback.value = 'Unable to copy the endpoint URL.'
  }
}

const tryEndpoint = async endpoint => {
  activeRequest.value = endpoint.id
  endpointResults[endpoint.id] = null

  try {
    const response = await fetch(endpoint.example, {
      headers: { Accept: 'application/json' }
    })
    const result = await response.json()

    if (!response.ok) {
      throw new Error(result.error?.message || `Request failed with status ${response.status}.`)
    }

    endpointResults[endpoint.id] = {
      success: true,
      content: JSON.stringify(result, null, 2)
    }
  } catch (error) {
    endpointResults[endpoint.id] = {
      success: false,
      content: error.message || 'Unable to retrieve API data.'
    }
  } finally {
    activeRequest.value = ''
  }
}
</script>

<template>
  <div class="resources-view">
    <section class="page-banner">
      <div class="container">
        <span
          class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold"
        >
          About Us
        </span>
        <h1>Resources</h1>
        <p>Use our public REST API to explore current tree planting events.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div class="clean-card shadow-sm p-4 mb-4">
          <h2 class="h4 fw-bold text-success-dark mb-2">More Trees Events API</h2>
          <p class="text-muted mb-3">
            These read-only endpoints return public event information from Firestore in JSON format.
            No authentication is required.
          </p>

          <div class="api-base-url">
            <span class="small fw-semibold text-muted d-block mb-1">Base URL</span>
            <code>{{ apiBaseUrl }}</code>
          </div>
        </div>

        <div v-if="copyFeedback" class="alert alert-info py-2" role="status" aria-live="polite">
          {{ copyFeedback }}
        </div>

        <div class="row g-4">
          <div v-for="endpoint in endpoints" :key="endpoint.id" class="col-12">
            <article class="clean-card shadow-sm p-4">
              <div
                class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-start gap-3 mb-3"
              >
                <div>
                  <div class="d-flex align-items-center gap-2 mb-2">
                    <span class="badge bg-success">GET</span>
                    <h2 class="h5 fw-bold text-success-dark mb-0">{{ endpoint.title }}</h2>
                  </div>
                  <p class="text-muted mb-0">{{ endpoint.description }}</p>
                </div>

                <div class="d-flex gap-2 flex-shrink-0">
                  <button
                    type="button"
                    class="btn btn-outline-secondary btn-sm"
                    @click="copyEndpoint(endpoint)"
                  >
                    <i class="bi bi-copy me-1" aria-hidden="true"></i>
                    Copy URL
                  </button>
                  <button
                    type="button"
                    class="btn btn-success btn-sm"
                    :disabled="activeRequest === endpoint.id"
                    @click="tryEndpoint(endpoint)"
                  >
                    <span
                      v-if="activeRequest === endpoint.id"
                      class="spinner-border spinner-border-sm me-1"
                      aria-hidden="true"
                    ></span>
                    <i v-else class="bi bi-play-fill me-1" aria-hidden="true"></i>
                    {{ activeRequest === endpoint.id ? 'Requesting...' : 'Try API' }}
                  </button>
                </div>
              </div>

              <div class="endpoint-url mb-3">
                <code>{{ endpoint.example }}</code>
              </div>

              <div>
                <span class="small fw-semibold text-muted d-block mb-1">Example request</span>
                <pre class="code-block mb-0"><code>curl -H "Accept: application/json" "{{ endpoint.example }}"</code></pre>
              </div>

              <div
                v-if="endpointResults[endpoint.id]"
                class="mt-3"
                :aria-live="endpointResults[endpoint.id].success ? 'polite' : 'assertive'"
              >
                <span
                  class="small fw-semibold d-block mb-1"
                  :class="endpointResults[endpoint.id].success ? 'text-success' : 'text-danger'"
                >
                  {{ endpointResults[endpoint.id].success ? 'Live response' : 'Request error' }}
                </span>
                <pre
                  class="code-block mb-0"
                  :class="{ 'code-block-error': !endpointResults[endpoint.id].success }"
                ><code>{{ endpointResults[endpoint.id].content }}</code></pre>
              </div>
            </article>
          </div>
        </div>

        <div class="clean-card shadow-sm p-4 mt-4">
          <h2 class="h5 fw-bold text-success-dark mb-2">Response Information</h2>
          <ul class="text-muted mb-0">
            <li>Successful requests return JSON with an HTTP 200 status.</li>
            <li>Unknown event IDs return an HTTP 404 status.</li>
            <li>Only GET requests are supported.</li>
            <li>No personal volunteer or registration information is exposed.</li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.api-base-url,
.endpoint-url {
  padding: 0.75rem;
  border: 1px solid var(--bs-border-color);
  border-radius: 0.375rem;
  background-color: var(--bs-light);
  overflow-x: auto;
}

.code-block {
  padding: 1rem;
  border-radius: 0.375rem;
  color: #e8f5ed;
  background-color: #173d2d;
  overflow-x: auto;
  white-space: pre-wrap;
  word-break: break-word;
}

.code-block-error {
  color: #842029;
  background-color: #f8d7da;
}
</style>
