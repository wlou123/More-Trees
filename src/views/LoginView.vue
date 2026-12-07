<script setup>
import { ref, reactive, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const route = useRoute()
const { login } = useAuth()

const form = reactive({
  email: '',
  password: ''
})

const showPassword = ref(false)
const errorMessage = ref('')
const isSubmitting = ref(false)
const emailInput = ref(null)
const passwordInput = ref(null)
const errorAlert = ref(null)

const handleLogin = async () => {
  errorMessage.value = ''
  if (!form.email.trim() || !form.password) {
    errorMessage.value = 'Please enter both email and password.'
    await nextTick()
    if (!form.email.trim()) {
      emailInput.value?.focus()
    } else {
      passwordInput.value?.focus()
    }
    return
  }

  isSubmitting.value = true
  const result = await login(form.email, form.password)
  isSubmitting.value = false

  if (result.success) {
    const redirectPath = route.query.redirect || '/'
    router.push(redirectPath)
  } else {
    errorMessage.value = result.message
    await nextTick()
    errorAlert.value?.focus()
  }
}
</script>

<template>
  <div class="login-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Account
        </span>
        <h1>Log In to More Trees</h1>
        <p>Access your volunteer portal, view sponsorships, and manage activities.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-12 col-sm-10 col-md-8 col-lg-5">
            <div class="clean-card p-4 p-md-5 shadow-sm">
              <div class="text-center mb-4">
                <div class="d-inline-flex align-items-center justify-content-center bg-success-subtle text-success-dark rounded-circle p-3 mb-2" style="width: 56px; height: 56px;">
                  <i class="bi bi-person-lock fs-3"></i>
                </div>
                <h2 class="h4 fw-bold text-success-dark mb-1">Welcome Back</h2>
                <p class="text-muted small mb-0">Sign in with your email address and password</p>
              </div>

              <!-- Redirect Info Notice -->
              <div v-if="route.query.redirect" class="alert alert-info d-flex align-items-center gap-2 py-2 px-3 mb-3 small" role="alert">
                <i class="bi bi-info-circle-fill flex-shrink-0"></i>
                <div>Please log in to your account to continue with your sponsorship cart and checkout.</div>
              </div>

              <!-- Alert error message -->
              <div
                v-if="errorMessage"
                id="loginError"
                ref="errorAlert"
                class="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mb-3 small"
                role="alert"
                tabindex="-1"
              >
                <i class="bi bi-exclamation-triangle-fill flex-shrink-0" aria-hidden="true"></i>
                <div>{{ errorMessage }}</div>
              </div>

              <form @submit.prevent="handleLogin" novalidate>
                <!-- Email Input -->
                <div class="mb-3">
                  <label for="loginEmail" class="form-label small fw-medium">Email Address</label>
                  <div class="input-group">
                    <span class="input-group-text bg-white" aria-hidden="true"><i class="bi bi-envelope text-muted"></i></span>
                    <input
                      id="loginEmail"
                      ref="emailInput"
                      v-model="form.email"
                      type="email"
                      class="form-control"
                      placeholder="e.g. volunteer@moretrees.org.au"
                      autocomplete="email"
                      :aria-invalid="Boolean(errorMessage && !form.email.trim())"
                      :aria-describedby="errorMessage ? 'loginError' : undefined"
                      required
                    />
                  </div>
                </div>

                <!-- Password Input -->
                <div class="mb-4">
                  <label for="loginPassword" class="form-label small fw-medium">Password</label>
                  <div class="input-group">
                    <span class="input-group-text bg-white" aria-hidden="true"><i class="bi bi-lock text-muted"></i></span>
                    <input
                      id="loginPassword"
                      ref="passwordInput"
                      v-model="form.password"
                      :type="showPassword ? 'text' : 'password'"
                      class="form-control"
                      placeholder="Enter your password"
                      autocomplete="current-password"
                      :aria-invalid="Boolean(errorMessage && !form.password)"
                      :aria-describedby="errorMessage ? 'loginError' : undefined"
                      required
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
                  </div>
                </div>

                <!-- Submit Button -->
                <button
                  type="submit"
                  class="btn btn-forest-primary w-100 py-2 fw-bold mb-3"
                  :disabled="isSubmitting"
                >
                  <span v-if="isSubmitting" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                  Log In
                </button>

                <!-- Redirect to Register -->
                <div class="text-center small text-muted">
                  Don't have an account yet?
                  <router-link to="/register" class="fw-bold text-success text-decoration-none ms-1">
                    Sign Up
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
