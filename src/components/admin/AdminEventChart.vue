<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js'
import { buildEventCapacityChartData } from '../../utils/eventChartData'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Legend, Tooltip)

const props = defineProps({
  events: {
    type: Array,
    default: () => [],
  },
  isLoading: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: '',
  },
})

const chartCanvas = ref(null)
let eventChart = null
let eventNames = []

const chartSummary = computed(() => {
  return props.events
    .map((event) => {
      return `${event.name}: ${event.confirmedCount} confirmed and ${event.spotsLeft} remaining.`
    })
    .join(' ')
})

const destroyChart = () => {
  eventChart?.destroy()
  eventChart = null
}

const updateChart = async () => {
  await nextTick()

  if (!chartCanvas.value || props.events.length === 0) {
    destroyChart()
    return
  }

  const chartData = buildEventCapacityChartData(props.events)
  eventNames = chartData.eventNames

  if (eventChart) {
    eventChart.data.labels = chartData.labels
    eventChart.data.datasets[0].data = chartData.confirmed
    eventChart.data.datasets[1].data = chartData.remaining
    eventChart.update()
    return
  }

  eventChart = new Chart(chartCanvas.value, {
    type: 'bar',
    data: {
      labels: chartData.labels,
      datasets: [
        {
          label: 'Confirmed',
          data: chartData.confirmed,
          backgroundColor: '#1f6f4e',
          borderColor: '#15533a',
          borderWidth: 1,
          borderRadius: 4,
        },
        {
          label: 'Remaining',
          data: chartData.remaining,
          backgroundColor: '#b7dfcc',
          borderColor: '#4f9d76',
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            padding: 18,
          },
        },
        tooltip: {
          callbacks: {
            title: (items) => eventNames[items[0]?.dataIndex] || '',
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
          ticks: {
            color: '#34483f',
          },
        },
        y: {
          beginAtZero: true,
          ticks: {
            precision: 0,
            color: '#34483f',
          },
          title: {
            display: true,
            text: 'Volunteer places',
            color: '#34483f',
          },
        },
      },
    },
  })
}

watch(
  () => props.events,
  () => updateChart(),
  { deep: true },
)

onMounted(updateChart)
onBeforeUnmount(destroyChart)
</script>

<template>
  <section class="clean-card shadow-sm p-4 mb-4" aria-labelledby="eventCapacityChartHeading">
    <div class="mb-4 pb-3 border-bottom">
      <h2 id="eventCapacityChartHeading" class="h4 fw-bold text-success-dark mb-1">
        <i class="bi bi-bar-chart-fill me-2" aria-hidden="true"></i>
        Event Capacity Overview
      </h2>
      <p class="text-muted small mb-0">
        Compare confirmed registrations and remaining places.
      </p>
    </div>

    <div v-if="errorMessage" class="alert alert-danger" role="alert">
      {{ errorMessage }}
    </div>

    <div v-else-if="isLoading" class="text-center text-muted py-5" role="status">
      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
      Loading chart data from Firestore...
    </div>

    <div v-else-if="events.length === 0" class="text-center text-muted py-5">
      <i class="bi bi-bar-chart fs-1 d-block mb-2" aria-hidden="true"></i>
      No event data is available for this chart.
    </div>

    <div v-else class="event-chart-container">
      <p id="eventCapacityChartDescription" class="visually-hidden">
        {{ chartSummary }}
      </p>
      <canvas
        ref="chartCanvas"
        role="img"
        aria-labelledby="eventCapacityChartHeading"
        aria-describedby="eventCapacityChartDescription"
      >
        The Event Management table below provides the same event capacity information.
      </canvas>
    </div>
  </section>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.event-chart-container {
  position: relative;
  min-height: 380px;
}

@media (max-width: 767.98px) {
  .event-chart-container {
    min-height: 320px;
  }
}
</style>
