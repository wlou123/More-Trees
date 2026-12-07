import { computed, ref } from 'vue'
import {
  createUserWithEmailAndPassword,
  deleteUser as deleteAuthenticatedUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc
} from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { auth, db, functions, isFirebaseConfigured } from '../firebase/config'

if (isFirebaseConfigured && typeof window !== 'undefined') {
  localStorage.removeItem('more_trees_auth_user')
  localStorage.removeItem('more_trees_users')
}

const currentUser = ref(null)
const usersList = ref([])
const isAuthReady = ref(false)

let resolveAuthReady
let stopUsersListener = null

const authReadyPromise = new Promise(resolve => {
  resolveAuthReady = resolve
})

const markAuthReady = () => {
  if (isAuthReady.value) return
  isAuthReady.value = true
  resolveAuthReady()
}

const splitDisplayName = (displayName = '') => {
  const parts = displayName.trim().split(/\s+/).filter(Boolean)
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' ')
  }
}

const toIsoString = (dateValue) => {
  if (!dateValue) return ''
  const date = typeof dateValue.toDate === 'function' ? dateValue.toDate() : new Date(dateValue)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

const normalizeUserProfile = (id, profile = {}, firebaseUser = null) => {
  const displayNames = splitDisplayName(firebaseUser?.displayName)
  const firstName = profile.firstName || displayNames.firstName
  const lastName = profile.lastName || displayNames.lastName

  return {
    id,
    firstName,
    lastName,
    fullName: profile.fullName || `${firstName} ${lastName}`.trim(),
    email: profile.email || firebaseUser?.email || '',
    role: profile.role === 'admin' ? 'admin' : 'volunteer',
    createdAt:
      toIsoString(profile.createdAt) ||
      toIsoString(firebaseUser?.metadata?.creationTime) ||
      new Date().toISOString()
  }
}

const ensureUserProfile = async (firebaseUser) => {
  const profileReference = doc(db, 'users', firebaseUser.uid)
  const profileSnapshot = await getDoc(profileReference)

  if (profileSnapshot.exists()) {
    return normalizeUserProfile(firebaseUser.uid, profileSnapshot.data(), firebaseUser)
  }

  const displayNames = splitDisplayName(firebaseUser.displayName)
  const profile = {
    firstName: displayNames.firstName,
    lastName: displayNames.lastName,
    fullName: firebaseUser.displayName || '',
    email: firebaseUser.email || '',
    role: 'volunteer',
    createdAt: serverTimestamp()
  }

  await setDoc(profileReference, profile)
  return normalizeUserProfile(firebaseUser.uid, profile, firebaseUser)
}

const subscribeToUsers = () => {
  if (stopUsersListener) stopUsersListener()

  stopUsersListener = onSnapshot(
    collection(db, 'users'),
    snapshot => {
      usersList.value = snapshot.docs
        .map(userDocument => normalizeUserProfile(userDocument.id, userDocument.data()))
        .sort((first, second) => second.createdAt.localeCompare(first.createdAt))
    },
    () => {
      usersList.value = []
    }
  )
}

const updateUsersSubscription = (user) => {
  if (stopUsersListener) {
    stopUsersListener()
    stopUsersListener = null
  }

  usersList.value = []
  if (user?.role === 'admin') subscribeToUsers()
}

if (auth && db) {
  onAuthStateChanged(auth, async firebaseUser => {
    try {
      currentUser.value = firebaseUser ? await ensureUserProfile(firebaseUser) : null
      updateUsersSubscription(currentUser.value)
    } catch {
      currentUser.value = null
      updateUsersSubscription(null)
    } finally {
      markAuthReady()
    }
  })
} else {
  markAuthReady()
}

const getAuthErrorMessage = (error) => {
  const messages = {
    'auth/email-already-in-use': 'An account with this email address already exists.',
    'auth/invalid-credential': 'Invalid email address or password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/network-request-failed': 'Unable to connect. Please check your internet connection.',
    'auth/too-many-requests': 'Too many attempts. Please wait before trying again.',
    'auth/user-disabled': 'This account has been disabled.',
    'auth/weak-password': 'Please choose a stronger password.',
    'permission-denied': 'Unable to access your account profile.'
  }

  return messages[error?.code] || 'Authentication failed. Please try again.'
}

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(currentUser.value))
  const isAdmin = computed(() => currentUser.value?.role === 'admin')
  const isVolunteer = computed(() => currentUser.value?.role === 'volunteer')

  const waitForAuthReady = () => authReadyPromise

  const login = async (email, password) => {
    if (!isFirebaseConfigured) {
      return { success: false, message: 'Firebase is not configured for this application.' }
    }

    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      const sessionUser = await ensureUserProfile(credential.user)
      currentUser.value = sessionUser
      updateUsersSubscription(sessionUser)
      return { success: true, user: sessionUser }
    } catch (error) {
      return { success: false, message: getAuthErrorMessage(error) }
    }
  }

  const register = async ({ firstName, lastName, email, password }) => {
    if (!isFirebaseConfigured) {
      return { success: false, message: 'Firebase is not configured for this application.' }
    }

    const cleanFirst = firstName.trim()
    const cleanLast = lastName.trim()
    const cleanFull = `${cleanFirst} ${cleanLast}`.trim()
    let credential = null

    try {
      credential = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
      await updateProfile(credential.user, { displayName: cleanFull })

      const profile = {
        firstName: cleanFirst,
        lastName: cleanLast,
        fullName: cleanFull,
        email: credential.user.email,
        role: 'volunteer',
        createdAt: serverTimestamp()
      }

      await setDoc(doc(db, 'users', credential.user.uid), profile)
      const sessionUser = normalizeUserProfile(credential.user.uid, profile, credential.user)
      currentUser.value = sessionUser
      return { success: true, user: sessionUser }
    } catch (error) {
      if (credential?.user) {
        await deleteAuthenticatedUser(credential.user).catch(() => {})
      }
      return { success: false, message: getAuthErrorMessage(error) }
    }
  }

  const logout = async () => {
    if (auth) await signOut(auth)
    currentUser.value = null
    updateUsersSubscription(null)
  }

  const deleteUser = async (userId) => {
    if (!functions) {
      return { success: false, message: 'Firebase Functions is not configured.' }
    }

    try {
      const deleteUserAccount = httpsCallable(functions, 'deleteUserAccount')
      const response = await deleteUserAccount({ userId })
      return {
        success: true,
        message: response.data?.message || 'The volunteer account has been deleted.'
      }
    } catch (error) {
      return {
        success: false,
        message: error?.message || 'Unable to delete this user account.'
      }
    }
  }

  const sendEmail = async (emailData) => {
    if (!functions) {
      return { success: false, message: 'Firebase Functions is not configured.' }
    }

    try {
      const sendEmailWithAttachment = httpsCallable(functions, 'sendEmailWithAttachment')
      const response = await sendEmailWithAttachment(emailData)
      return {
        success: true,
        message: response.data?.message || 'Email sent successfully.',
        recipientCount: response.data?.recipientCount || 0
      }
    } catch (error) {
      return {
        success: false,
        message: error?.message || 'Unable to send this email.'
      }
    }
  }

  return {
    currentUser,
    usersList,
    isAuthReady,
    isAuthenticated,
    isAdmin,
    isVolunteer,
    waitForAuthReady,
    login,
    register,
    deleteUser,
    sendEmail,
    logout
  }
}
