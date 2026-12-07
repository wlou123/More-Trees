import { onBeforeUnmount, ref, watch } from 'vue'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { useAuth } from './useAuth'
import { db, functions } from '../firebase/config'

const toIsoString = value => {
  if (!value) return ''
  const date = typeof value.toDate === 'function' ? value.toDate() : new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

const normalizeRegistration = registrationDocument => {
  const data = registrationDocument.data()
  return {
    id: registrationDocument.id,
    ...data,
    registeredAt: toIsoString(data.registeredAt),
    updatedAt: toIsoString(data.updatedAt),
    cancelledAt: toIsoString(data.cancelledAt)
  }
}

const getFunctionErrorMessage = (error, fallback) => {
  return error?.message?.replace(/^Firebase:\s*/i, '') || fallback
}

export function useRegistrations(scope = 'mine') {
  const { currentUser } = useAuth()
  const registrations = ref([])
  const isLoadingRegistrations = ref(true)
  const registrationsError = ref('')
  let stopRegistrationsListener = null

  const stopListener = () => {
    stopRegistrationsListener?.()
    stopRegistrationsListener = null
  }

  const startListener = user => {
    stopListener()
    registrations.value = []

    if (!db || !user || (scope === 'admin' && user.role !== 'admin')) {
      isLoadingRegistrations.value = false
      return
    }

    isLoadingRegistrations.value = true
    const registrationQuery = scope === 'admin'
      ? collection(db, 'registrations')
      : query(collection(db, 'registrations'), where('userId', '==', user.id))

    stopRegistrationsListener = onSnapshot(
      registrationQuery,
      snapshot => {
        registrations.value = snapshot.docs
          .map(normalizeRegistration)
          .sort((first, second) => second.registeredAt.localeCompare(first.registeredAt))
        isLoadingRegistrations.value = false
        registrationsError.value = ''
      },
      () => {
        registrations.value = []
        isLoadingRegistrations.value = false
        registrationsError.value = 'Unable to load event registrations from Firestore.'
      }
    )
  }

  const stopUserWatch = scope === 'none'
    ? () => {}
    : watch(currentUser, startListener, { immediate: true })
  if (scope === 'none') isLoadingRegistrations.value = false
  onBeforeUnmount(() => {
    stopUserWatch()
    stopListener()
  })

  const registerForEvent = async registrationData => {
    if (!functions) {
      return { success: false, message: 'Firebase Functions is not configured.' }
    }

    try {
      const register = httpsCallable(functions, 'registerForEvent')
      const response = await register(registrationData)
      return {
        success: true,
        registrationId: response.data?.registrationId,
        message: response.data?.message || 'Your event registration has been confirmed.'
      }
    } catch (error) {
      return {
        success: false,
        message: getFunctionErrorMessage(error, 'Unable to complete this registration.')
      }
    }
  }

  const cancelRegistration = async registrationId => {
    if (!functions) {
      return { success: false, message: 'Firebase Functions is not configured.' }
    }

    try {
      const cancel = httpsCallable(functions, 'cancelEventRegistration')
      const response = await cancel({ registrationId })
      return {
        success: true,
        message: response.data?.message || 'The registration has been cancelled.'
      }
    } catch (error) {
      return {
        success: false,
        message: getFunctionErrorMessage(error, 'Unable to cancel this registration.')
      }
    }
  }

  return {
    registrations,
    isLoadingRegistrations,
    registrationsError,
    registerForEvent,
    cancelRegistration
  }
}
