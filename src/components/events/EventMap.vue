<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

const props = defineProps({
  events: {
    type: Array,
    required: true
  }
})

const mapboxToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN
const melbourneCenter = [144.9631, -37.8136]
const melbourneBounds = '144.4,-38.6,145.8,-37.3'

const mapContainer = ref(null)
const mapReady = ref(false)
const mapError = ref('')
const eventSearch = ref('')
const selectedEventId = ref(props.events[0]?.id || '')
const originQuery = ref('')
const originResults = ref([])
const selectedOrigin = ref(null)
const searchFeedback = ref('')
const routeFeedback = ref('')
const isSearching = ref(false)
const isLocating = ref(false)
const isRouting = ref(false)
const travelMode = ref('driving')
const routeSummary = ref(null)
const routeSteps = ref([])

const travelModes = [
  { value: 'driving', label: 'Driving', icon: 'bi-car-front' },
  { value: 'walking', label: 'Walking', icon: 'bi-person-walking' },
  { value: 'cycling', label: 'Cycling', icon: 'bi-bicycle' }
]

const eventMarkers = new Map()
let map = null
let originMarker = null
let searchController = null
let routeController = null

const filteredEvents = computed(() => {
  const query = eventSearch.value.trim().toLowerCase()
  if (!query) return props.events

  return props.events.filter(event => {
    return [event.name, event.location, event.suburb, event.difficulty]
      .some(value => String(value || '').toLowerCase().includes(query))
  })
})

const selectedEvent = computed(() => {
  return props.events.find(event => event.id === selectedEventId.value) || null
})

const formatEventDate = dateValue => {
  if (!dateValue) return 'Date to be confirmed'
  const date = new Date(`${dateValue}T00:00:00`)
  return new Intl.DateTimeFormat('en-AU', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date)
}

const formatDistance = metres => {
  if (metres < 1000) return `${Math.round(metres)} m`
  return `${(metres / 1000).toFixed(1)} km`
}

const formatDuration = seconds => {
  const totalMinutes = Math.max(1, Math.round(seconds / 60))
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (!hours) return `${minutes} min`
  return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`
}

const getTravelModeLabel = value => {
  return travelModes.find(mode => mode.value === value)?.label || value
}

const formatStatus = status => {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : 'Unknown'
}

const createPopupContent = event => {
  const content = document.createElement('div')
  content.className = 'event-popup-content'

  const heading = document.createElement('h3')
  heading.className = 'event-popup-title'
  heading.textContent = event.name

  const location = document.createElement('p')
  location.textContent = `${event.location}, ${event.suburb}`

  const schedule = document.createElement('p')
  schedule.textContent = `${formatEventDate(event.date)} | ${event.time}`

  const availability = document.createElement('p')
  availability.textContent = `${event.spotsLeft} volunteer spots remaining`

  const status = document.createElement('p')
  status.textContent = `Status: ${formatStatus(event.status)}`

  content.append(heading, location, schedule, availability, status)
  return content
}

const updateMarkerSelection = () => {
  eventMarkers.forEach(({ element }, eventId) => {
    element.classList.toggle('is-selected', eventId === selectedEventId.value)
    element.setAttribute('aria-pressed', String(eventId === selectedEventId.value))
  })
}

const removeRoute = () => {
  routeController?.abort()
  routeController = null
  routeSummary.value = null
  routeSteps.value = []
  routeFeedback.value = ''

  if (!map || !map.isStyleLoaded()) return
  if (map.getLayer('event-route')) map.removeLayer('event-route')
  if (map.getSource('event-route')) map.removeSource('event-route')
}

const selectEvent = (event, showPopup = true) => {
  const destinationChanged = selectedEventId.value !== event.id
  selectedEventId.value = event.id
  updateMarkerSelection()

  if (destinationChanged) removeRoute()
  if (!mapReady.value) return

  map.flyTo({ center: event.coordinates, zoom: 13, essential: true })
  if (showPopup) eventMarkers.get(event.id)?.marker.getPopup()?.addTo(map)
}

const fitEvents = events => {
  if (!mapReady.value || !events.length) return
  const bounds = new mapboxgl.LngLatBounds()
  events.forEach(event => bounds.extend(event.coordinates))
  map.fitBounds(bounds, { padding: 70, maxZoom: 13, duration: 700 })
}

const clearEventSearch = () => {
  eventSearch.value = ''
  fitEvents(props.events)
}

const clearEventMarkers = () => {
  eventMarkers.forEach(({ marker }) => marker.remove())
  eventMarkers.clear()
}

const addEventMarkers = () => {
  clearEventMarkers()
  props.events.forEach((event, index) => {
    const element = document.createElement('button')
    element.type = 'button'
    element.className = 'event-map-marker'
    const markerNumber = document.createElement('span')
    markerNumber.textContent = String(index + 1)
    element.append(markerNumber)
    element.setAttribute('aria-label', `View ${event.name} at ${event.location}`)
    element.addEventListener('click', () => selectEvent(event, false))

    const popup = new mapboxgl.Popup({ offset: 28, maxWidth: '300px' })
      .setDOMContent(createPopupContent(event))

    const marker = new mapboxgl.Marker({ element, anchor: 'bottom' })
      .setLngLat(event.coordinates)
      .setPopup(popup)
      .addTo(map)

    eventMarkers.set(event.id, { marker, element })
  })

  const visibleIds = new Set(filteredEvents.value.map(event => event.id))
  eventMarkers.forEach(({ element }, eventId) => {
    element.style.display = visibleIds.has(eventId) ? '' : 'none'
  })
  updateMarkerSelection()
  fitEvents(props.events)
}

const setOrigin = (label, coordinates) => {
  selectedOrigin.value = { label, coordinates }
  originQuery.value = label
  originResults.value = []
  searchFeedback.value = `Starting location selected: ${label}`
  removeRoute()

  originMarker?.remove()
  originMarker = new mapboxgl.Marker({ color: '#2563eb' })
    .setLngLat(coordinates)
    .setPopup(new mapboxgl.Popup({ offset: 24 }).setText(`Start: ${label}`))
    .addTo(map)

  map.flyTo({ center: coordinates, zoom: 13, essential: true })
}

const getFeatureLabel = feature => {
  const properties = feature.properties || {}
  return properties.full_address || [
    properties.name_preferred || properties.name,
    properties.place_formatted
  ].filter(Boolean).join(', ')
}

const searchOrigin = async () => {
  const query = originQuery.value.trim()
  originResults.value = []
  searchFeedback.value = ''

  if (query.length < 3) {
    searchFeedback.value = 'Enter at least three characters to search for a Melbourne address.'
    return
  }

  searchController?.abort()
  searchController = new AbortController()
  isSearching.value = true

  try {
    const parameters = new URLSearchParams({
      q: query,
      access_token: mapboxToken,
      country: 'au',
      bbox: melbourneBounds,
      proximity: melbourneCenter.join(','),
      types: 'address,street,postcode,place,locality,neighborhood',
      autocomplete: 'false',
      limit: '5'
    })
    const response = await fetch(
      `https://api.mapbox.com/search/geocode/v6/forward?${parameters}`,
      { signal: searchController.signal }
    )

    if (!response.ok) throw new Error('Location search is temporarily unavailable.')
    const data = await response.json()
    originResults.value = (data.features || [])
      .filter(feature => Array.isArray(feature.geometry?.coordinates))
      .map(feature => ({
        id: feature.id,
        label: getFeatureLabel(feature),
        coordinates: feature.geometry.coordinates
      }))

    if (!originResults.value.length) {
      searchFeedback.value = 'No matching Melbourne locations were found. Try a full address or suburb.'
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      searchFeedback.value = error.message || 'Unable to search for this location.'
    }
  } finally {
    isSearching.value = false
  }
}

const useCurrentLocation = () => {
  searchFeedback.value = ''

  if (!navigator.geolocation) {
    searchFeedback.value = 'Geolocation is not supported by this browser.'
    return
  }

  isLocating.value = true
  navigator.geolocation.getCurrentPosition(
    position => {
      isLocating.value = false
      setOrigin('Current location', [position.coords.longitude, position.coords.latitude])
    },
    error => {
      isLocating.value = false
      if (error.code === error.PERMISSION_DENIED) {
        searchFeedback.value = 'Location permission was denied. Search for a starting address instead.'
      } else {
        searchFeedback.value = 'Your current location could not be determined. Try entering an address.'
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  )
}

const drawRoute = geometry => {
  const routeData = {
    type: 'Feature',
    properties: {},
    geometry
  }

  if (map.getSource('event-route')) {
    map.getSource('event-route').setData(routeData)
  } else {
    map.addSource('event-route', { type: 'geojson', data: routeData })
    map.addLayer({
      id: 'event-route',
      type: 'line',
      source: 'event-route',
      layout: {
        'line-join': 'round',
        'line-cap': 'round'
      },
      paint: {
        'line-color': '#2563eb',
        'line-width': 6,
        'line-opacity': 0.85
      }
    })
  }

  const bounds = new mapboxgl.LngLatBounds()
  geometry.coordinates.forEach(coordinate => bounds.extend(coordinate))
  map.fitBounds(bounds, { padding: 80, maxZoom: 15, duration: 800 })
}

const planRoute = async () => {
  routeFeedback.value = ''

  if (!selectedOrigin.value) {
    routeFeedback.value = 'Select a starting address or use your current location first.'
    return
  }

  if (!selectedEvent.value) {
    routeFeedback.value = 'Select a planting event before planning your trip.'
    return
  }

  removeRoute()
  routeController = new AbortController()
  isRouting.value = true

  try {
    const origin = selectedOrigin.value.coordinates.join(',')
    const destination = selectedEvent.value.coordinates.join(',')
    const parameters = new URLSearchParams({
      access_token: mapboxToken,
      geometries: 'geojson',
      overview: 'full',
      steps: 'true',
      language: 'en'
    })
    const response = await fetch(
      `https://api.mapbox.com/directions/v5/mapbox/${travelMode.value}/${origin};${destination}?${parameters}`,
      { signal: routeController.signal }
    )

    if (!response.ok) throw new Error('Route planning is temporarily unavailable.')
    const data = await response.json()
    const route = data.routes?.[0]
    if (data.code !== 'Ok' || !route?.geometry) {
      throw new Error('No suitable route was found for the selected travel mode.')
    }

    drawRoute(route.geometry)
    routeSummary.value = {
      origin: selectedOrigin.value.label,
      destination: selectedEvent.value.name,
      mode: getTravelModeLabel(travelMode.value),
      distance: formatDistance(route.distance),
      duration: formatDuration(route.duration)
    }
    routeSteps.value = (route.legs?.[0]?.steps || [])
      .filter(step => step.maneuver?.instruction)
      .map(step => ({
        instruction: step.maneuver.instruction,
        distance: formatDistance(step.distance)
      }))
    routeFeedback.value = `Route ready: ${routeSummary.value.distance}, approximately ${routeSummary.value.duration}.`
  } catch (error) {
    if (error.name !== 'AbortError') {
      routeFeedback.value = error.message || 'Unable to plan this route.'
    }
  } finally {
    isRouting.value = false
  }
}

watch(filteredEvents, events => {
  if (!mapReady.value) return
  const visibleIds = new Set(events.map(event => event.id))
  eventMarkers.forEach(({ element }, eventId) => {
    element.style.display = visibleIds.has(eventId) ? '' : 'none'
  })

  if (events.length) {
    if (!visibleIds.has(selectedEventId.value)) selectEvent(events[0], false)
    fitEvents(events)
  }
})

watch(
  () => props.events,
  events => {
    if (!events.some(event => event.id === selectedEventId.value)) {
      selectedEventId.value = events[0]?.id || ''
    }
    if (mapReady.value) addEventMarkers()
  },
  { deep: true }
)

watch(travelMode, removeRoute)

onMounted(() => {
  if (!mapboxToken) {
    mapError.value = 'Mapbox is not configured. Add a public access token and restart the application.'
    return
  }

  mapboxgl.accessToken = mapboxToken
  map = new mapboxgl.Map({
    container: mapContainer.value,
    style: 'mapbox://styles/mapbox/streets-v12',
    center: melbourneCenter,
    zoom: 10.5
  })

  map.addControl(new mapboxgl.NavigationControl(), 'top-right')
  map.addControl(new mapboxgl.FullscreenControl(), 'top-right')

  map.on('load', () => {
    mapReady.value = true
    addEventMarkers()
  })

  map.on('error', event => {
    if (!mapReady.value) {
      mapError.value = event.error?.message || 'The interactive map could not be loaded.'
    }
  })
})

onBeforeUnmount(() => {
  searchController?.abort()
  routeController?.abort()
  originMarker?.remove()
  clearEventMarkers()
  map?.remove()
})
</script>

<template>
  <div class="event-map-experience">
    <div
      v-if="mapError"
      class="alert alert-danger border-0 shadow-sm"
      role="alert"
    >
      <i class="bi bi-exclamation-triangle-fill me-2"></i>{{ mapError }}
    </div>

    <div class="row g-4 align-items-stretch">
      <div class="col-12 col-lg-4">
        <section class="clean-card event-list-panel h-100" aria-labelledby="eventListHeading">
          <div class="mb-3">
            <h2 id="eventListHeading" class="h4 fw-bold text-success-dark mb-1">
              <i class="bi bi-tree me-2"></i>Planting Sites
            </h2>
            <p class="text-muted small mb-0">Select an event to view its location and plan a trip.</p>
          </div>

          <label for="eventSearch" class="form-label fw-semibold">Search events</label>
          <div class="input-group mb-3">
            <span class="input-group-text bg-white"><i class="bi bi-search"></i></span>
            <input
              id="eventSearch"
              v-model="eventSearch"
              type="search"
              class="form-control"
              placeholder="Event, suburb, or difficulty"
            />
            <button
              v-if="eventSearch"
              type="button"
              class="btn btn-outline-secondary"
              aria-label="Clear event search"
              @click="clearEventSearch"
            >
              <i class="bi bi-x-lg"></i>
            </button>
          </div>

          <p class="small text-muted" aria-live="polite">
            {{ filteredEvents.length }} of {{ events.length }} events shown
          </p>

          <div v-if="filteredEvents.length" class="event-card-list">
            <button
              v-for="event in filteredEvents"
              :key="event.id"
              type="button"
              class="event-card text-start w-100"
              :class="{ 'is-selected': selectedEventId === event.id }"
              :aria-pressed="selectedEventId === event.id"
              @click="selectEvent(event)"
            >
              <div class="d-flex align-items-start gap-3">
                <span class="event-number flex-shrink-0">{{ events.indexOf(event) + 1 }}</span>
                <span class="flex-grow-1">
                  <span class="d-block fw-bold text-dark mb-1">{{ event.name }}</span>
                  <span class="d-block small text-muted mb-1">
                    <i class="bi bi-geo-alt me-1"></i>{{ event.location }}, {{ event.suburb }}
                  </span>
                  <span class="d-block small text-muted">
                    <i class="bi bi-calendar3 me-1"></i>{{ formatEventDate(event.date) }}
                  </span>
                  <span class="d-flex flex-wrap gap-2 mt-2">
                    <span class="badge bg-success-subtle text-success border border-success-subtle">
                      {{ event.spotsLeft }} spots
                    </span>
                    <span class="badge bg-light text-secondary border">{{ event.difficulty }}</span>
                    <span
                      class="badge border"
                      :class="event.status === 'open'
                        ? 'bg-success-subtle text-success border-success-subtle'
                        : event.status === 'cancelled'
                          ? 'bg-danger-subtle text-danger border-danger-subtle'
                          : 'bg-secondary-subtle text-secondary border-secondary-subtle'"
                    >
                      {{ formatStatus(event.status) }}
                    </span>
                  </span>
                </span>
              </div>
            </button>
          </div>

          <div v-else class="text-center py-4 text-muted">
            <i class="bi bi-search fs-2 d-block mb-2"></i>
            No matching planting events were found.
          </div>
        </section>
      </div>

      <div class="col-12 col-lg-8">
        <section class="clean-card map-panel h-100" aria-labelledby="mapHeading">
          <div class="d-flex flex-column flex-sm-row justify-content-between gap-2 mb-3">
            <div>
              <h2 id="mapHeading" class="h4 fw-bold text-success-dark mb-1">Interactive Event Map</h2>
            </div>
            <button type="button" class="btn btn-forest-outline btn-sm align-self-sm-start" @click="fitEvents(events)">
              <i class="bi bi-arrows-fullscreen me-1"></i> Show All Events
            </button>
          </div>

          <div class="map-shell">
            <div
              ref="mapContainer"
              class="event-map"
              role="region"
              aria-label="Interactive map showing More Trees planting event locations across Melbourne"
            ></div>
            <div v-if="!mapReady && !mapError" class="map-loading" role="status">
              <span class="spinner-border text-success" aria-hidden="true"></span>
              <span>Loading interactive map...</span>
            </div>
            <div class="map-legend" aria-hidden="true">
              <span class="legend-dot event-dot"></span> Event
              <span class="legend-dot origin-dot ms-3"></span> Starting point
            </div>
          </div>
        </section>
      </div>
    </div>

    <section class="clean-card trip-planner mt-4" aria-labelledby="tripPlannerHeading">
      <div class="row g-4">
        <div class="col-12 col-xl-5">
          <h2 id="tripPlannerHeading" class="h4 fw-bold text-success-dark mb-1">
            <i class="bi bi-signpost-split me-2"></i>Plan Your Trip
          </h2>
          <p class="text-muted small mb-4">
            Search for a Melbourne starting point or use your current location.
          </p>

          <div v-if="selectedEvent" class="selected-destination mb-4">
            <span class="small text-muted d-block">Destination</span>
            <strong>{{ selectedEvent.name }}</strong>
            <span class="small text-muted d-block">{{ selectedEvent.address }}</span>
          </div>

          <form @submit.prevent="searchOrigin">
            <label for="originSearch" class="form-label fw-semibold">Starting location</label>
            <div class="input-group">
              <input
                id="originSearch"
                v-model="originQuery"
                type="search"
                class="form-control"
                placeholder="Enter a Melbourne address or suburb"
                autocomplete="street-address"
              />
              <button type="submit" class="btn btn-forest-primary" :disabled="isSearching || !mapReady">
                <span
                  v-if="isSearching"
                  class="spinner-border spinner-border-sm me-1"
                  aria-hidden="true"
                ></span>
                {{ isSearching ? 'Searching...' : 'Search' }}
              </button>
            </div>
          </form>

          <button
            type="button"
            class="btn btn-forest-secondary w-100 mt-2"
            :disabled="isLocating || !mapReady"
            @click="useCurrentLocation"
          >
            <span
              v-if="isLocating"
              class="spinner-border spinner-border-sm me-2"
              aria-hidden="true"
            ></span>
            <i v-else class="bi bi-crosshair me-2"></i>
            {{ isLocating ? 'Finding Your Location...' : 'Use My Location' }}
          </button>

          <div v-if="originResults.length" class="list-group mt-2" aria-label="Location search results">
            <button
              v-for="result in originResults"
              :key="result.id"
              type="button"
              class="list-group-item list-group-item-action text-start"
              @click="setOrigin(result.label, result.coordinates)"
            >
              <i class="bi bi-geo-alt text-success me-2"></i>{{ result.label }}
            </button>
          </div>

          <p
            v-if="searchFeedback"
            class="small mt-2 mb-0"
            :class="selectedOrigin ? 'text-success' : 'text-danger'"
            role="status"
            aria-live="polite"
          >
            {{ searchFeedback }}
          </p>

          <fieldset class="mt-4">
            <legend class="form-label fw-semibold">Travel mode</legend>
            <div class="travel-mode-grid">
              <label
                v-for="mode in travelModes"
                :key="mode.value"
                class="travel-mode-option"
                :class="{ 'is-selected': travelMode === mode.value }"
              >
                <input v-model="travelMode" type="radio" name="travelMode" :value="mode.value" />
                <i class="bi fs-5" :class="mode.icon"></i>
                <span>{{ mode.label }}</span>
              </label>
            </div>
          </fieldset>

          <button
            type="button"
            class="btn btn-forest-primary w-100 mt-4"
            :disabled="isRouting || !selectedOrigin || !selectedEvent || !mapReady"
            @click="planRoute"
          >
            <span
              v-if="isRouting"
              class="spinner-border spinner-border-sm me-2"
              aria-hidden="true"
            ></span>
            <i v-else class="bi bi-sign-turn-right me-2"></i>
            {{ isRouting ? 'Planning Route...' : 'Plan My Trip' }}
          </button>

          <p
            v-if="routeFeedback"
            class="small mt-2 mb-0"
            :class="routeSummary ? 'text-success' : 'text-danger'"
            role="status"
            aria-live="polite"
          >
            {{ routeFeedback }}
          </p>
        </div>

        <div class="col-12 col-xl-7">
          <div v-if="routeSummary" class="route-results" aria-labelledby="tripSummaryHeading">
            <h3 id="tripSummaryHeading" class="h5 fw-bold mb-3">Trip Summary</h3>
            <div class="row g-3 mb-4">
              <div class="col-6 col-md-3">
                <div class="trip-stat h-100">
                  <i class="bi bi-rulers"></i>
                  <span>Distance</span>
                  <strong>{{ routeSummary.distance }}</strong>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="trip-stat h-100">
                  <i class="bi bi-clock"></i>
                  <span>Est. time</span>
                  <strong>{{ routeSummary.duration }}</strong>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="trip-stat h-100">
                  <i class="bi bi-compass"></i>
                  <span>Mode</span>
                  <strong>{{ routeSummary.mode }}</strong>
                </div>
              </div>
              <div class="col-6 col-md-3">
                <div class="trip-stat h-100">
                  <i class="bi bi-calendar-check"></i>
                  <span>Event time</span>
                  <strong>{{ selectedEvent.time.split(' - ')[0] }}</strong>
                </div>
              </div>
            </div>

            <dl class="route-endpoints small mb-4">
              <div>
                <dt>From</dt>
                <dd>{{ routeSummary.origin }}</dd>
              </div>
              <div>
                <dt>To</dt>
                <dd>{{ routeSummary.destination }}</dd>
              </div>
            </dl>

            <details v-if="routeSteps.length" class="route-directions">
              <summary class="fw-semibold">Turn-by-turn directions ({{ routeSteps.length }} steps)</summary>
              <ol class="mt-3 mb-0 ps-4">
                <li v-for="(step, index) in routeSteps" :key="`${index}-${step.instruction}`" class="mb-2">
                  <span>{{ step.instruction }}</span>
                  <small class="text-muted ms-1">({{ step.distance }})</small>
                </li>
              </ol>
            </details>
          </div>

          <div v-else class="route-empty h-100">
            <i class="bi bi-map fs-1 text-success"></i>
            <h3 class="h5 fw-bold mt-3">Your trip information will appear here</h3>
            <p class="text-muted mb-0">
              Choose an event, select a starting location, and plan a driving, walking, or cycling route.
            </p>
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

.event-list-panel,
.map-panel,
.trip-planner {
  padding: 1.5rem;
}

.event-card-list {
  display: grid;
  gap: 0.75rem;
  max-height: 560px;
  padding-right: 0.25rem;
  overflow-y: auto;
}

.event-card {
  padding: 1rem;
  color: inherit;
  background: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}

.event-card:hover,
.event-card:focus-visible {
  border-color: var(--color-accent);
  box-shadow: var(--shadow-subtle);
}

.event-card.is-selected {
  background-color: var(--color-mint-bg);
  border-color: var(--color-primary-light);
  box-shadow: 0 0 0 2px rgba(64, 145, 108, 0.12);
}

.event-number {
  display: inline-flex;
  width: 2rem;
  height: 2rem;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 700;
  background: var(--color-primary);
  border-radius: 50%;
}

.map-shell {
  position: relative;
  min-height: 560px;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.event-map {
  width: 100%;
  min-height: 560px;
}

@media (min-width: 992px) {
  .map-panel {
    display: flex;
    flex-direction: column;
  }

  .map-shell {
    flex: 1 1 auto;
  }

  .event-map {
    position: absolute;
    inset: 0;
    height: 100%;
    min-height: 0;
  }
}

.map-loading {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  align-items: center;
  justify-content: center;
  color: var(--color-text-muted);
  background: var(--color-mint-bg);
}

.map-legend {
  position: absolute;
  right: 0.75rem;
  bottom: 1.75rem;
  z-index: 2;
  padding: 0.45rem 0.75rem;
  color: var(--color-text-main);
  font-size: 0.78rem;
  background: rgba(255, 255, 255, 0.94);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-subtle);
}

.legend-dot {
  display: inline-block;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
}

.event-dot {
  background: var(--color-primary);
}

.origin-dot {
  background: #2563eb;
}

.selected-destination {
  padding: 0.85rem 1rem;
  background: var(--color-mint-bg);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-sm);
}

.travel-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
}

.travel-mode-option {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  align-items: center;
  padding: 0.75rem 0.5rem;
  color: var(--color-text-muted);
  cursor: pointer;
  background: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.travel-mode-option input {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.travel-mode-option:focus-within,
.travel-mode-option.is-selected {
  color: var(--color-primary-dark);
  background: var(--color-mint-bg);
  border-color: var(--color-primary-light);
  box-shadow: 0 0 0 2px rgba(64, 145, 108, 0.12);
}

.route-results,
.route-empty {
  padding: 1.25rem;
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.route-empty {
  display: flex;
  min-height: 340px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.trip-stat {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.85rem;
  background: #ffffff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.trip-stat i {
  color: var(--color-primary);
  font-size: 1.2rem;
}

.trip-stat span {
  color: var(--color-text-muted);
  font-size: 0.75rem;
}

.route-endpoints {
  display: grid;
  gap: 0.75rem;
}

.route-endpoints div {
  display: grid;
  grid-template-columns: 3rem 1fr;
  gap: 0.5rem;
}

.route-endpoints dt,
.route-endpoints dd {
  margin: 0;
}

.route-directions ol {
  max-height: 260px;
  overflow-y: auto;
}

:global(.event-map-marker) {
  display: inline-flex;
  width: 2.25rem;
  height: 2.25rem;
  align-items: center;
  justify-content: center;
  color: #ffffff;
  font-weight: 700;
  background: var(--color-primary);
  border: 3px solid #ffffff;
  border-radius: 50% 50% 50% 0;
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.3);
  transform: rotate(-45deg);
}

:global(.event-map-marker:hover),
:global(.event-map-marker:focus-visible),
:global(.event-map-marker.is-selected) {
  background: #dc3545;
  outline: 3px solid rgba(255, 255, 255, 0.8);
}

:global(.event-map-marker span) {
  color: #ffffff;
  transform: rotate(45deg);
}

:global(.event-popup-title) {
  margin: 0 0 0.4rem;
  color: var(--color-primary-dark);
  font-size: 1rem;
  font-weight: 700;
}

:global(.event-popup-content p) {
  margin: 0.2rem 0;
  color: var(--color-text-muted);
  font-size: 0.8rem;
}

@media (max-width: 991.98px) {
  .event-card-list {
    max-height: none;
  }

  .map-shell,
  .event-map {
    min-height: 480px;
  }
}

@media (max-width: 575.98px) {
  .event-list-panel,
  .map-panel,
  .trip-planner {
    padding: 1rem;
  }

  .map-shell,
  .event-map {
    min-height: 400px;
  }

  .travel-mode-grid {
    grid-template-columns: 1fr;
  }

  .travel-mode-option {
    flex-direction: row;
    justify-content: center;
  }

  .map-legend {
    display: none;
  }
}
</style>
