import { ref } from 'vue'
import { collection, onSnapshot } from 'firebase/firestore'
import { db, isFirebaseConfigured } from '../firebase/config'

const events = ref([])
const isLoadingEvents = ref(true)
const eventsError = ref('')
let stopEventsListener = null

const toIsoString = value => {
  if (!value) return ''
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

const normalizeEvent = eventDocument => {
  const data = eventDocument.data()
  const capacity = Number.isInteger(data.capacity) ? data.capacity : 0
  const confirmedCount = Number.isInteger(data.confirmedCount) ? data.confirmedCount : 0

  return {
    id: eventDocument.id,
    ...data,
    capacity,
    confirmedCount,
    spotsLeft: Math.max(0, capacity - confirmedCount),
    status: data.status || 'open',
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt)
  }
}

const startEventsListener = () => {
  if (stopEventsListener || !db) return

  stopEventsListener = onSnapshot(
    collection(db, 'events'),
    snapshot => {
      events.value = snapshot.docs
        .map(normalizeEvent)
        .sort((first, second) => first.date.localeCompare(second.date))
      isLoadingEvents.value = false
      eventsError.value = ''
    },
    () => {
      events.value = []
      isLoadingEvents.value = false
      eventsError.value = 'Unable to load planting events from Firestore.'
    }
  )
}

export function useEvents() {
  if (isFirebaseConfigured) {
    startEventsListener()
  } else {
    isLoadingEvents.value = false
    eventsError.value = 'Firebase is not configured for this application.'
  }

  return {
    events,
    isLoadingEvents,
    eventsError
  }
}
