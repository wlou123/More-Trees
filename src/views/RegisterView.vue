<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { register } = useAuth()

const form = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: ''
})

const errors = reactive({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
  general: ''
})

const touched = reactive({
  firstName: false,
  lastName: false,
  email: false,
  password: false,
  confirmPassword: false
})

const showPassword = ref(false)
const isSubmitting = ref(false)
const generalErrorAlert = ref(null)

const focusFirstInvalidField = () => {
  const fieldOrder = [
    ['firstName', 'regFirstName'],
    ['lastName', 'regLastName'],
    ['email', 'regEmail'],
    ['password', 'regPassword'],
    ['confirmPassword', 'regConfirmPassword']
  ]
  const invalidField = fieldOrder.find(([field]) => errors[field])
  if (invalidField) document.getElementById(invalidField[1])?.focus()
}

const validateFirstName = () => {
  touched.firstName = true
  if (!form.firstName.trim()) {
    errors.firstName = 'First name is required.'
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
  errors.lastName = ''
  return true
}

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

const validatePassword = () => {
  touched.password = true
  if (!form.password) {
    errors.password = 'Password is required.'
    return false
  }
  if (form.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.'
    return false
  }
  if (!/[A-Z]/.test(form.password)) {
    errors.password = 'Password must contain at least one uppercase letter.'
    return false
  }
  if (!/[a-z]/.test(form.password)) {
    errors.password = 'Password must contain at least one lowercase letter.'
    return false
  }
  if (!/[0-9]/.test(form.password)) {
    errors.password = 'Password must contain at least one number.'
    return false
  }
  if (!/[^a-zA-Z0-9]/.test(form.password)) {
    errors.password = 'Password must contain at least one special character.'
    return false
  }
  errors.password = ''

  // Sync confirm password validation if already touched or populated
  if (touched.confirmPassword || form.confirmPassword) {
    validateConfirmPassword()
  }

  return true
}

const validateConfirmPassword = () => {
  touched.confirmPassword = true
  if (!form.confirmPassword) {
    errors.confirmPassword = 'Confirm password is required.'
    return false
  }
  if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match.'
    return false
  }
  errors.confirmPassword = ''
  return true
}

const validateForm = () => {
  errors.general = ''
  const isFirstValid = validateFirstName()
  const isLastValid = validateLastName()
  const isEmailValid = validateEmail()
  const isPassValid = validatePassword()
  const isConfirmValid = validateConfirmPassword()

  return isFirstValid && isLastValid && isEmailValid && isPassValid && isConfirmValid
}

const handleRegister = async () => {
  if (!validateForm()) {
    await nextTick()
    focusFirstInvalidField()
    return
  }

  isSubmitting.value = true
  const result = await register({
    firstName: form.firstName,
    lastName: form.lastName,
    email: form.email,
    password: form.password
  })
  isSubmitting.value = false

  if (result.success) {
    router.push('/')
  } else {
    errors.general = result.message
    await nextTick()
    generalErrorAlert.value?.focus()
  }
}
</script>

<template>
  <div class="register-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Account
        </span>
        <h1>Join More Trees Community</h1>
        <p>Register as a volunteer to track your contributions and participate in planting events.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-12 col-sm-10 col-md-8 col-lg-6">
            <div class="clean-card p-4 p-md-5 shadow-sm">
              <div class="text-center mb-4">
                <div class="d-inline-flex align-items-center justify-content-center bg-success-subtle text-success-dark rounded-circle p-3 mb-2" style="width: 56px; height: 56px;">
                  <i class="bi bi-person-plus fs-3"></i>
                </div>
                <h2 class="h4 fw-bold text-success-dark mb-1">Create an Account</h2>
                <p class="text-muted small mb-0">Sign up as a community volunteer</p>
              </div>

              <!-- General Error Alert -->
              <div
                v-if="errors.general"
                ref="generalErrorAlert"
                class="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 small"
                role="alert"
                tabindex="-1"
              >
                <i class="bi bi-exclamation-triangle-fill flex-shrink-0" aria-hidden="true"></i>
                <div>{{ errors.general }}</div>
              </div>

              <form @submit.prevent="handleRegister" novalidate>
                <!-- First Name and Last Name in Row -->
                <div class="row g-2 mb-3">
                  <div class="col-12 col-sm-6">
                    <label for="regFirstName" class="form-label small fw-medium">
                      First Name <span class="text-danger" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="regFirstName"
                      v-model="form.firstName"
                      type="text"
                      class="form-control"
                      :class="{ 'is-invalid': touched.firstName && errors.firstName }"
                      placeholder="e.g. Jiayue"
                      autocomplete="given-name"
                      :aria-invalid="Boolean(touched.firstName && errors.firstName)"
                      :aria-describedby="touched.firstName && errors.firstName ? 'regFirstNameError' : undefined"
                      required
                      @blur="validateFirstName"
                      @input="touched.firstName && validateFirstName()"
                    />
                    <div v-if="touched.firstName && errors.firstName" id="regFirstNameError" class="invalid-feedback">{{ errors.firstName }}</div>
                  </div>
                  <div class="col-12 col-sm-6">
                    <label for="regLastName" class="form-label small fw-medium">
                      Last Name <span class="text-danger" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="regLastName"
                      v-model="form.lastName"
                      type="text"
                      class="form-control"
                      :class="{ 'is-invalid': touched.lastName && errors.lastName }"
                      placeholder="e.g. Wang"
                      autocomplete="family-name"
                      :aria-invalid="Boolean(touched.lastName && errors.lastName)"
                      :aria-describedby="touched.lastName && errors.lastName ? 'regLastNameError' : undefined"
                      required
                      @blur="validateLastName"
                      @input="touched.lastName && validateLastName()"
                    />
                    <div v-if="touched.lastName && errors.lastName" id="regLastNameError" class="invalid-feedback">{{ errors.lastName }}</div>
                  </div>
                </div>

                <!-- Email Address -->
                <div class="mb-3">
                  <label for="regEmail" class="form-label small fw-medium">
                    Email Address <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="regEmail"
                    v-model="form.email"
                    type="email"
                    class="form-control"
                    :class="{ 'is-invalid': touched.email && errors.email }"
                    placeholder="e.g. name@example.com"
                    autocomplete="email"
                    :aria-invalid="Boolean(touched.email && errors.email)"
                    :aria-describedby="touched.email && errors.email ? 'regEmailError' : undefined"
                    required
                    @blur="validateEmail"
                    @input="touched.email && validateEmail()"
                  />
                  <div v-if="touched.email && errors.email" id="regEmailError" class="invalid-feedback">{{ errors.email }}</div>
                </div>

                <!-- Password -->
                <div class="mb-3">
                  <label for="regPassword" class="form-label small fw-medium">
                    Password <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <div class="input-group">
                    <input
                      id="regPassword"
                      v-model="form.password"
                      :type="showPassword ? 'text' : 'password'"
                      class="form-control"
                      :class="{ 'is-invalid': touched.password && errors.password }"
                      placeholder="Min 8 chars (upper, lower, number, symbol)"
                      autocomplete="new-password"
                      :aria-invalid="Boolean(touched.password && errors.password)"
                      :aria-describedby="touched.password && errors.password ? 'regPasswordError' : undefined"
                      required
                      @blur="validatePassword"
                      @input="touched.password && validatePassword()"
                    />
                    <button
                      type="button"
                      class="btn btn-outline-secondary"
                      :aria-label="showPassword ? 'Hide password' : 'Show password'"
                      :aria-pressed="showPassword"
                      @click="showPassword = !showPassword"
                    >
                      <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'" aria-hidden="true"></i>
                    </button>
                    <div v-if="touched.password && errors.password" id="regPasswordError" class="invalid-feedback d-block">{{ errors.password }}</div>
                  </div>
                </div>

                <!-- Confirm Password -->
                <div class="mb-4">
                  <label for="regConfirmPassword" class="form-label small fw-medium">
                    Confirm Password <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="regConfirmPassword"
                    v-model="form.confirmPassword"
                    :type="showPassword ? 'text' : 'password'"
                    class="form-control"
                    :class="{ 'is-invalid': touched.confirmPassword && errors.confirmPassword }"
                    placeholder="Re-enter your password"
                    autocomplete="new-password"
                    :aria-invalid="Boolean(touched.confirmPassword && errors.confirmPassword)"
                    :aria-describedby="touched.confirmPassword && errors.confirmPassword ? 'regConfirmPasswordError' : undefined"
                    required
                    @blur="validateConfirmPassword"
                    @input="validateConfirmPassword"
                  />
                  <div v-if="touched.confirmPassword && errors.confirmPassword" id="regConfirmPasswordError" class="invalid-feedback">{{ errors.confirmPassword }}</div>
                </div>

                <!-- Submit Button -->
                <button
                  type="submit"
                  class="btn btn-forest-primary w-100 py-2 fw-bold mb-3"
                  :disabled="isSubmitting"
                >
                  <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                  Create Volunteer Account
                </button>

                <!-- Link to Login -->
                <div class="text-center small text-muted">
                  Already have an account?
                  <router-link to="/login" class="fw-bold text-success text-decoration-none ms-1">
                    Log In
                  </router-link>
                </div>
              </form>
            </div>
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
</style>
