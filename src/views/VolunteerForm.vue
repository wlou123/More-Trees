<script setup>
import { computed, reactive, ref, watch, nextTick } from 'vue'
import { useAuth } from '../composables/useAuth'
import { useEvents } from '../composables/useEvents'
import { useRegistrations } from '../composables/useRegistrations'

const emit = defineEmits(['registration-success'])

const { currentUser } = useAuth()
const { events, isLoadingEvents, eventsError } = useEvents()
const { registerForEvent } = useRegistrations('none')
const availableEvents = computed(() => {
  return events.value.filter(event => event.status === 'open' && event.spotsLeft > 0)
})

// Form state
const form = reactive({
  firstName: '',
  lastName: '',
  phoneNumber: '',
  dateOfBirth: '',
  email: '',
  selectedEventId: '',
  agreeSafety: false,
  certifyAccurate: false
})

// error messages
const errors = reactive({
  firstName: '',
  lastName: '',
  phoneNumber: '',
  dateOfBirth: '',
  email: '',
  selectedEventId: '',
  agreeSafety: '',
  certifyAccurate: ''
})

const touched = reactive({
  firstName: false,
  lastName: false,
  phoneNumber: false,
  dateOfBirth: false,
  email: false,
  selectedEventId: false,
  agreeSafety: false,
  certifyAccurate: false
})

const isSubmitting = ref(false)
const submissionSuccess = ref(false)
const submissionError = ref('')
const submissionSuccessAlert = ref(null)
const submissionErrorAlert = ref(null)

const focusFirstInvalidField = () => {
  const fieldOrder = [
    ['firstName', 'firstName'],
    ['lastName', 'lastName'],
    ['phoneNumber', 'phoneNumber'],
    ['dateOfBirth', 'dateOfBirth'],
    ['email', 'email'],
    ['selectedEventId', 'eventSelect'],
    ['agreeSafety', 'agreeSafety'],
    ['certifyAccurate', 'certifyAccurate']
  ]
  const invalidField = fieldOrder.find(([field]) => errors[field])
  if (invalidField) document.getElementById(invalidField[1])?.focus()
}

watch(
  currentUser,
  user => {
    form.firstName = user?.firstName || ''
    form.lastName = user?.lastName || ''
    form.email = user?.email || ''
  },
  { immediate: true }
)

// Required & Alphabet Only Validation (Name)
const validateFirstName = () => {
  touched.firstName = true
  if (!form.firstName.trim()) {
    errors.firstName = 'First name is required.'
    return false
  }
  if (!/^[a-zA-Z\s'-]{2,40}$/.test(form.firstName.trim())) {
    errors.firstName = 'First name must contain only letters (at least 2 characters).'
    return false
  }
  errors.firstName = ''
  return true
}

const validateLastName = () => {
  touched.lastName = true
  if (!form.lastName.trim()) {
    errors.lastName = 'Last name is required.'
    return false
  }
  if (!/^[a-zA-Z\s'-]{2,40}$/.test(form.lastName.trim())) {
    errors.lastName = 'Last name must contain only letters (at least 2 characters).'
    return false
  }
  errors.lastName = ''
  return true
}

// Format Validation (Email & AU Phone)
const validateEmail = () => {
  touched.email = true
  if (!form.email.trim()) {
    errors.email = 'Email address is required.'
    return false
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  if (!emailRegex.test(form.email.trim())) {
    errors.email = 'Please enter a valid email address (e.g. name@example.com).'
    return false
  }
  errors.email = ''
  return true
}

const validatePhoneNumber = () => {
  touched.phoneNumber = true
  if (!form.phoneNumber.trim()) {
    errors.phoneNumber = 'Phone number is required.'
    return false
  }

  const auPhoneRegex = /^(?:\+?61|0)[2-478](?:[ -]?[0-9]){8}$/
  const sanitized = form.phoneNumber.trim().replace(/\s+/g, '')
  if (!auPhoneRegex.test(sanitized)) {
    errors.phoneNumber = 'Please enter a valid Australian phone number (e.g. 0412 345 678 or +61412345678).'
    return false
  }
  errors.phoneNumber = ''
  return true
}

// Logical Date & Age Range Validation (DoB >= 16)
const validateDateOfBirth = () => {
  touched.dateOfBirth = true
  if (!form.dateOfBirth) {
    errors.dateOfBirth = 'Date of birth is required.'
    return false
  }

  const dob = new Date(form.dateOfBirth)
  const today = new Date()

  if (isNaN(dob.getTime())) {
    errors.dateOfBirth = 'Please select a valid date.'
    return false
  }

  if (dob >= today) {
    errors.dateOfBirth = 'Date of birth cannot be today or a future date.'
    return false
  }

  // Calculate age
  let age = today.getFullYear() - dob.getFullYear()
  const monthDiff = today.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    age--
  }

  if (age < 16) {
    errors.dateOfBirth = `Volunteers must be at least 16 years old. Current calculated age: ${age}.`
    return false
  }

  if (age > 110) {
    errors.dateOfBirth = 'Please enter a realistic date of birth.'
    return false
  }

  errors.dateOfBirth = ''
  return true
}

// Event Checkboxes Validation
const validateEventSelection = () => {
  touched.selectedEventId = true
  if (!form.selectedEventId) {
    errors.selectedEventId = 'Please select a planting event.'
    return false
  }
  errors.selectedEventId = ''
  return true
}

const validateCheckboxes = () => {
  touched.agreeSafety = true
  touched.certifyAccurate = true

  let valid = true
  if (!form.agreeSafety) {
    errors.agreeSafety = 'You must agree to safety guidelines to participate.'
    valid = false
  } else {
    errors.agreeSafety = ''
  }

  if (!form.certifyAccurate) {
    errors.certifyAccurate = 'You must certify that all provided details are correct.'
    valid = false
  } else {
    errors.certifyAccurate = ''
  }

  return valid
}

// Full Form Validation on Submit
const validateAll = () => {
  const v1 = validateFirstName()
  const v2 = validateLastName()
  const v3 = validateEmail()
  const v4 = validatePhoneNumber()
  const v5 = validateDateOfBirth()
  const v6 = validateEventSelection()
  const v7 = validateCheckboxes()
  return v1 && v2 && v3 && v4 && v5 && v6 && v7
}

const handleSubmit = async () => {
  if (!validateAll()) {
    await nextTick()
    focusFirstInvalidField()
    return
  }

  isSubmitting.value = true
  submissionSuccess.value = false
  submissionError.value = ''

  // Find corresponding event details
  const matchedEvent = availableEvents.value.find(e => e.id === form.selectedEventId)

  const result = await registerForEvent({
    eventId: form.selectedEventId,
    phoneNumber: form.phoneNumber.trim(),
    dateOfBirth: form.dateOfBirth,
    agreeSafety: form.agreeSafety,
    certifyAccurate: form.certifyAccurate
  })

  isSubmitting.value = false
  if (!result.success) {
    submissionError.value = result.message
    await nextTick()
    submissionErrorAlert.value?.focus()
    return
  }

  submissionSuccess.value = true

  const newRegistration = {
    id: result.registrationId,
    eventId: form.selectedEventId,
    eventName: matchedEvent?.name || 'Unknown Event'
  }

  resetForm()
  emit('registration-success', newRegistration)
  await nextTick()
  submissionSuccessAlert.value?.focus()
}

// Clear form inputs and validation errors
const resetForm = () => {
  form.firstName = currentUser.value?.firstName || ''
  form.lastName = currentUser.value?.lastName || ''
  form.phoneNumber = ''
  form.dateOfBirth = ''
  form.email = currentUser.value?.email || ''
  form.selectedEventId = ''
  form.agreeSafety = false
  form.certifyAccurate = false

  Object.keys(touched).forEach(k => touched[k] = false)
  Object.keys(errors).forEach(k => errors[k] = '')
}
</script>

<template>
  <div class="volunteer-form-wrapper">
    <div
      v-if="submissionSuccess"
      ref="submissionSuccessAlert"
      class="alert alert-success alert-dismissible fade show mb-4 border-0 shadow-sm"
      role="status"
      tabindex="-1"
    >
      <div class="d-flex align-items-center gap-2">
        <i class="bi bi-check-circle-fill fs-4 text-success"></i>
        <div>
          <h6 class="alert-heading mb-1 fw-bold">Registration Successful!</h6>
          <p class="mb-0 small">
            Thank you for signing up! Your registration is confirmed in Firestore.
          </p>
        </div>
      </div>
      <button type="button" class="btn-close" @click="submissionSuccess = false" aria-label="Close"></button>
    </div>

    <div
      v-if="submissionError"
      ref="submissionErrorAlert"
      class="alert alert-danger alert-dismissible fade show mb-4 border-0 shadow-sm"
      role="alert"
      tabindex="-1"
    >
      <i class="bi bi-exclamation-triangle-fill me-2"></i>{{ submissionError }}
      <button type="button" class="btn-close" @click="submissionError = ''" aria-label="Close"></button>
    </div>

    <!-- Registration Card -->
    <div class="clean-card shadow-sm p-4 p-md-5">
      <div class="text-center mb-4">
        <h2 class="h3 fw-bold text-success-dark">Individual Volunteer Registration</h2>
        <p class="text-muted small">
          Please fill out the form below to register for an upcoming planting session.
        </p>
      </div>

      <form @submit.prevent="handleSubmit" novalidate>
        <h3 class="h5 fw-bold mb-3 pb-2 border-bottom text-secondary">Personal Information:</h3>

        <div class="row g-3 mb-3">
          <!-- First Name -->
          <div class="col-12 col-sm-6">
            <label for="firstName" class="form-label fw-medium">
              First Name <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="firstName"
              type="text"
              class="form-control"
              :class="{
                'is-invalid': touched.firstName && errors.firstName,
                'is-valid': touched.firstName && !errors.firstName
              }"
              placeholder="e.g. Jiayue"
              autocomplete="given-name"
              :aria-invalid="Boolean(touched.firstName && errors.firstName)"
              :aria-describedby="touched.firstName && errors.firstName ? 'firstNameError' : undefined"
              v-model="form.firstName"
              readonly
              required
              minlength="2"
              maxlength="40"
              @blur="validateFirstName"
              @input="touched.firstName && validateFirstName()"
            />
            <div v-if="touched.firstName && errors.firstName" id="firstNameError" class="invalid-feedback">
              {{ errors.firstName }}
            </div>
          </div>

          <!-- Last Name -->
          <div class="col-12 col-sm-6">
            <label for="lastName" class="form-label fw-medium">
              Last Name <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="lastName"
              type="text"
              class="form-control"
              :class="{
                'is-invalid': touched.lastName && errors.lastName,
                'is-valid': touched.lastName && !errors.lastName
              }"
              placeholder="e.g. Wang"
              autocomplete="family-name"
              :aria-invalid="Boolean(touched.lastName && errors.lastName)"
              :aria-describedby="touched.lastName && errors.lastName ? 'lastNameError' : undefined"
              v-model="form.lastName"
              readonly
              required
              minlength="2"
              maxlength="40"
              @blur="validateLastName"
              @input="touched.lastName && validateLastName()"
            />
            <div v-if="touched.lastName && errors.lastName" id="lastNameError" class="invalid-feedback">
              {{ errors.lastName }}
            </div>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <!-- Phone Number -->
          <div class="col-12 col-sm-6">
            <label for="phoneNumber" class="form-label fw-medium">
              Phone Number <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="phoneNumber"
              type="tel"
              class="form-control"
              :class="{
                'is-invalid': touched.phoneNumber && errors.phoneNumber,
                'is-valid': touched.phoneNumber && !errors.phoneNumber
              }"
              placeholder="e.g. 0412 345 678"
              autocomplete="tel"
              :aria-invalid="Boolean(touched.phoneNumber && errors.phoneNumber)"
              :aria-describedby="touched.phoneNumber && errors.phoneNumber ? 'phoneNumberError' : undefined"
              v-model="form.phoneNumber"
              required
              pattern="[0-9+ -]{8,20}"
              @blur="validatePhoneNumber"
              @input="touched.phoneNumber && validatePhoneNumber()"
            />
            <div v-if="touched.phoneNumber && errors.phoneNumber" id="phoneNumberError" class="invalid-feedback">
              {{ errors.phoneNumber }}
            </div>
          </div>

          <!-- Date of Birth -->
          <div class="col-12 col-sm-6">
            <label for="dateOfBirth" class="form-label fw-medium">
              Date of Birth <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="dateOfBirth"
              type="date"
              class="form-control"
              :class="{
                'is-invalid': touched.dateOfBirth && errors.dateOfBirth,
                'is-valid': touched.dateOfBirth && !errors.dateOfBirth
              }"
              v-model="form.dateOfBirth"
              autocomplete="bday"
              :aria-invalid="Boolean(touched.dateOfBirth && errors.dateOfBirth)"
              :aria-describedby="touched.dateOfBirth && errors.dateOfBirth ? 'dateOfBirthError' : 'dateOfBirthHelp'"
              required
              @blur="validateDateOfBirth"
              @change="validateDateOfBirth"
            />
            <div v-if="touched.dateOfBirth && errors.dateOfBirth" id="dateOfBirthError" class="invalid-feedback">
              {{ errors.dateOfBirth }}
            </div>
            <small v-else id="dateOfBirthHelp" class="form-text text-muted">Minimum age requirement: 16 years old.</small>
          </div>
        </div>

        <!-- Email -->
        <div class="mb-4">
          <label for="email" class="form-label fw-medium">
            Email <span class="text-danger" aria-hidden="true">*</span>
          </label>
          <input
            id="email"
            type="email"
            class="form-control"
            :class="{
              'is-invalid': touched.email && errors.email,
              'is-valid': touched.email && !errors.email
            }"
            placeholder="e.g. jaronwang@example.com"
            autocomplete="email"
            :aria-invalid="Boolean(touched.email && errors.email)"
            :aria-describedby="touched.email && errors.email ? 'volunteerEmailError' : undefined"
            v-model="form.email"
            readonly
            required
            @blur="validateEmail"
            @input="touched.email && validateEmail()"
          />
          <div v-if="touched.email && errors.email" id="volunteerEmailError" class="invalid-feedback">
            {{ errors.email }}
          </div>
        </div>

        <!-- Event Selection Dropdown -->
        <div class="mb-4">
          <label for="eventSelect" class="form-label fw-bold text-secondary">
            Select an Event: <span class="text-danger" aria-hidden="true">*</span>
          </label>
          <select
            id="eventSelect"
            class="form-select"
            :class="{
              'is-invalid': touched.selectedEventId && errors.selectedEventId,
              'is-valid': touched.selectedEventId && !errors.selectedEventId
            }"
            v-model="form.selectedEventId"
            :disabled="isLoadingEvents || availableEvents.length === 0"
            :aria-invalid="Boolean(touched.selectedEventId && errors.selectedEventId)"
            :aria-describedby="touched.selectedEventId && errors.selectedEventId ? 'eventSelectError' : undefined"
            required
            @blur="validateEventSelection"
            @change="validateEventSelection"
          >
            <option value="" disabled>-- Please choose an upcoming planting session --</option>
            <option v-for="evt in availableEvents" :key="evt.id" :value="evt.id">
              {{ evt.name }} | {{ evt.date }} ({{ evt.location }}) - [{{ evt.spotsLeft }} spots left]
            </option>
          </select>
          <div v-if="isLoadingEvents" class="form-text text-muted" role="status">
            Loading available events from Firestore...
          </div>
          <div v-else-if="eventsError" class="form-text text-danger" role="alert">
            {{ eventsError }}
          </div>
          <div v-else-if="availableEvents.length === 0" class="form-text text-muted">
            There are currently no events accepting registrations.
          </div>
          <div v-if="touched.selectedEventId && errors.selectedEventId" id="eventSelectError" class="invalid-feedback">
            {{ errors.selectedEventId }}
          </div>
        </div>

        <!-- Consent and Safety Agreement Checkboxes -->
        <div class="mb-4 pt-3 border-top">
          <!-- Safety Agreement Checkbox -->
          <div class="form-check mb-3">
            <input
              id="agreeSafety"
              type="checkbox"
              class="form-check-input"
              :class="{ 'is-invalid': touched.agreeSafety && errors.agreeSafety }"
              v-model="form.agreeSafety"
              :aria-invalid="Boolean(touched.agreeSafety && errors.agreeSafety)"
              :aria-describedby="touched.agreeSafety && errors.agreeSafety ? 'agreeSafetyError' : undefined"
              required
              @change="validateCheckboxes"
            />
            <label for="agreeSafety" class="form-check-label small text-dark">
              I understand the physical requirements of this event and agree to follow all safety guidelines provided by the organizers.
            </label>
            <div v-if="touched.agreeSafety && errors.agreeSafety" id="agreeSafetyError" class="invalid-feedback d-block">
              {{ errors.agreeSafety }}
            </div>
          </div>

          <!-- Information Accuracy Certification Checkbox -->
          <div class="form-check mb-4">
            <input
              id="certifyAccurate"
              type="checkbox"
              class="form-check-input"
              :class="{ 'is-invalid': touched.certifyAccurate && errors.certifyAccurate }"
              v-model="form.certifyAccurate"
              :aria-invalid="Boolean(touched.certifyAccurate && errors.certifyAccurate)"
              :aria-describedby="touched.certifyAccurate && errors.certifyAccurate ? 'certifyAccurateError' : undefined"
              required
              @change="validateCheckboxes"
            />
            <label for="certifyAccurate" class="form-check-label small text-dark">
              I certify that all information provided is correct to the best of my knowledge.
            </label>
            <div v-if="touched.certifyAccurate && errors.certifyAccurate" id="certifyAccurateError" class="invalid-feedback d-block">
              {{ errors.certifyAccurate }}
            </div>
          </div>
        </div>

        <!-- Submission -->
        <div class="text-center d-flex flex-wrap justify-content-center gap-3">
          <button
            type="submit"
            class="btn btn-forest-primary px-5 py-2 fw-bold"
            :disabled="isSubmitting || isLoadingEvents || availableEvents.length === 0"
          >
            <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
            Submit
          </button>
          <button
            type="button"
            class="btn btn-outline-secondary px-5 py-2 fw-bold"
            :disabled="isSubmitting"
            @click="resetForm"
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.form-control:focus,
.form-select:focus {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 0.25rem rgba(82, 183, 136, 0.2);
}

.form-check-input:checked {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}
</style>
