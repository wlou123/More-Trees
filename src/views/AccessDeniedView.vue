<script setup>
import { useRouter } from 'vue-router'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { currentUser, logout } = useAuth()

const handleSwitchAccount = async () => {
  await logout()
  router.push('/login?redirect=/admin')
}
</script>

<template>
  <div class="access-denied-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-danger-subtle text-danger border border-danger-subtle px-3 py-1 mb-2 fw-semibold">
          403 Forbidden
        </span>
        <h1>Access Denied</h1>
        <p>You do not have the required permissions to access this administrative section.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div class="clean-card text-center p-5 shadow-sm">
              <div class="mb-4">
                <div class="d-inline-flex align-items-center justify-content-center bg-danger-subtle text-danger rounded-circle p-4 mb-3" style="width: 80px; height: 80px;">
                  <i class="bi bi-shield-lock-fill display-5"></i>
                </div>
                <h2 class="h4 fw-bold text-dark mb-2">Administrator Access Required</h2>
                <p class="text-muted mb-4">
                  The page you requested is restricted to system coordinators with <strong>Admin</strong> privileges.
                  <span v-if="currentUser">
                    You are currently signed in as <strong>{{ currentUser.fullName }}</strong> (Role: <span class="badge bg-secondary">{{ currentUser.role }}</span>).
                  </span>
                </p>
              </div>

              <div class="d-flex flex-wrap justify-content-center gap-3">
                <router-link to="/" class="btn btn-forest-primary px-4 fw-bold">
                  <i class="bi bi-house-door me-1"></i> Return to Home
                </router-link>
                <router-link
                  v-if="!currentUser"
                  to="/login?redirect=/admin"
                  class="btn btn-forest-secondary px-4 fw-bold"
                >
                  <i class="bi bi-box-arrow-in-right me-1"></i> Sign In as Admin
                </router-link>
                <button
                  v-else
                  type="button"
                  class="btn btn-outline-danger px-4 fw-bold"
                  @click="handleSwitchAccount"
                >
                  <i class="bi bi-arrow-repeat me-1"></i> Switch Account
                </button>
              </div>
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
