<script setup>
import { ref, computed, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useLocalStorage } from '../../composables/useLocalStorage'
import { useAuth } from '../../composables/useAuth'
import AccessibilityTextSize from '../accessibility/AccessibilityTextSize.vue'

const router = useRouter()
const isNavCollapsed = ref(true)
const searchQuery = ref('')
const isSearchModalOpen = ref(false)
const searchTrigger = ref(null)
const searchDialog = ref(null)
const searchInput = ref(null)

const { currentUser, isAuthReady, isAuthenticated, isAdmin, logout } = useAuth()

const handleLogout = async () => {
  await logout()
  isNavCollapsed.value = true
  router.push('/')
}

const cartItems = useLocalStorage('more_trees_cart', [])
const totalCartCount = computed(() => {
  return cartItems.value.reduce((total, item) => total + (item.quantity || 1), 0)
})

const handleCartNavigation = () => {
  isNavCollapsed.value = true
  if (!isAuthenticated.value) {
    router.push({ path: '/login', query: { redirect: '/sponsor/cart' } })
  } else {
    router.push('/sponsor/cart')
  }
}

// Search suggestions
const searchableLinks = [
  { title: 'Home Page', path: '/', category: 'General' },
  { title: 'Become a Volunteer', path: '/volunteer/register', category: 'Volunteer' },
  { title: 'Upcoming Events', path: '/volunteer/events', category: 'Volunteer' },
  { title: 'Organize a Group Event', path: '/volunteer/group', category: 'Volunteer' },
  { title: 'Preparation & FAQs', path: '/volunteer/faq', category: 'Volunteer' },
  { title: 'Planting Tutorials', path: '/plants/tutorials', category: 'Native Plant Guide' },
  { title: 'Plant Catalog', path: '/plants/catalog', category: 'Native Plant Guide' },
  { title: 'Sponsor a Tree (Individual)', path: '/sponsor/tree', category: 'Sponsorship' },
  { title: 'Sponsor a Forest (Corporate)', path: '/sponsor/forest', category: 'Sponsorship' },
  { title: 'Introduction & Achievements', path: '/about/intro', category: 'About Us' },
  { title: 'Resources', path: '/about/resources', category: 'About Us' }
]

const filteredResults = computed(() => {
  if (!searchQuery.value.trim()) return []
  const query = searchQuery.value.toLowerCase()
  return searchableLinks.filter(item =>
    item.title.toLowerCase().includes(query) ||
    item.category.toLowerCase().includes(query)
  )
})

const openSearchModal = async () => {
  isSearchModalOpen.value = true
  await nextTick()
  searchInput.value?.focus()
}

const closeSearchModal = async () => {
  isSearchModalOpen.value = false
  searchQuery.value = ''
  await nextTick()
  searchTrigger.value?.focus()
}

const handleSearchDialogKeydown = event => {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeSearchModal()
    return
  }

  if (event.key !== 'Tab') return

  const focusableElements = Array.from(
    searchDialog.value?.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
    ) || []
  )

  if (focusableElements.length === 0) return

  const firstElement = focusableElements[0]
  const lastElement = focusableElements[focusableElements.length - 1]

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault()
    lastElement.focus()
  } else if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault()
    firstElement.focus()
  }
}

const navigateTo = (path) => {
  isSearchModalOpen.value = false
  searchQuery.value = ''
  isNavCollapsed.value = true
  router.push(path)
}

const toggleNav = () => {
  isNavCollapsed.value = !isNavCollapsed.value
}
</script>

<template>
  <header class="app-header sticky-top">
    <nav class="navbar navbar-expand-lg navbar-light bg-white border-bottom py-3">
      <div class="container">
        <!-- Brand Logo -->
        <router-link to="/" class="navbar-brand d-flex align-items-center gap-2 fw-bold text-success-dark">
          <span class="brand-badge d-inline-flex align-items-center justify-content-center">
            <i class="bi bi-tree-fill"></i>
          </span>
          <span class="brand-text">More Trees</span>
        </router-link>

        <button
          class="navbar-toggler border-0 p-2"
          type="button"
          aria-controls="navbarNavDropdown"
          :aria-expanded="!isNavCollapsed"
          aria-label="Toggle navigation menu"
          @click="toggleNav"
        >
          <i class="bi" :class="isNavCollapsed ? 'bi-list fs-3' : 'bi-x-lg fs-3'"></i>
        </button>

        <div class="collapse navbar-collapse" :class="{ show: !isNavCollapsed }" id="navbarNavDropdown">
          <ul class="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-1">
            <!-- 0.0 Home -->
            <li class="nav-item">
              <router-link to="/" class="nav-link px-3 fw-medium" @click="isNavCollapsed = true">
                Home
              </router-link>
            </li>

            <!-- 1.0 Volunteer Dropdown -->
            <li class="nav-item dropdown">
              <a
                class="nav-link dropdown-toggle px-3 fw-medium"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                Volunteer
              </a>
              <ul class="dropdown-menu border shadow-sm">
                <li>
                  <router-link to="/volunteer/events" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    1.1 Upcoming Events
                  </router-link>
                </li>
                <li>
                  <router-link to="/volunteer/register" class="dropdown-item py-2 fw-semibold text-success" @click="isNavCollapsed = true">
                    1.2 Become a Volunteer
                  </router-link>
                </li>
                <li>
                  <router-link to="/volunteer/group" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    1.3 Organize a Group Event
                  </router-link>
                </li>
                <li><hr class="dropdown-divider"></li>
                <li>
                  <router-link to="/volunteer/faq" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    1.4 Preparation & FAQs
                  </router-link>
                </li>
              </ul>
            </li>

            <!-- 2.0 Native Plant Guide -->
            <li class="nav-item dropdown">
              <a
                class="nav-link dropdown-toggle px-3 fw-medium"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                Native Plant Guide
              </a>
              <ul class="dropdown-menu border shadow-sm">
                <li>
                  <router-link to="/plants/catalog" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    2.1 Plant Catalog
                  </router-link>
                </li>
                <li>
                  <router-link to="/plants/tutorials" class="dropdown-item py-2 fw-semibold text-success" @click="isNavCollapsed = true">
                    2.2 Planting Tutorials
                  </router-link>
                </li>
              </ul>
            </li>

            <!-- 3.0 Sponsor Us -->
            <li class="nav-item dropdown">
              <a
                class="nav-link dropdown-toggle px-3 fw-medium"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                Sponsor Us
              </a>
              <ul class="dropdown-menu border shadow-sm">
                <li>
                  <router-link to="/sponsor/tree" class="dropdown-item py-2 fw-semibold text-success" @click="isNavCollapsed = true">
                    3.1 Sponsor a Tree (Individual)
                  </router-link>
                </li>
                <li>
                  <router-link to="/sponsor/forest" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    3.2 Sponsor a Forest (Corporate)
                  </router-link>
                </li>
              </ul>
            </li>

            <!-- 4.0 About Us -->
            <li class="nav-item dropdown">
              <a
                class="nav-link dropdown-toggle px-3 fw-medium"
                href="#"
                role="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                About Us
              </a>
              <ul class="dropdown-menu border shadow-sm">
                <li>
                  <router-link to="/about/intro" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    4.1 Introduction & Achievements
                  </router-link>
                </li>
                <li>
                  <router-link to="/about/resources" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    4.2 Resources
                  </router-link>
                </li>
              </ul>
            </li>
          </ul>

          <!-- Search, Cart & Sign up -->
          <div class="d-flex flex-wrap align-items-center gap-2 mt-3 mt-lg-0">
            <AccessibilityTextSize />

            <button
              ref="searchTrigger"
              type="button"
              class="btn btn-outline-secondary rounded-circle search-icon-btn d-flex align-items-center justify-content-center"
              aria-label="Search"
              aria-haspopup="dialog"
              @click="openSearchModal"
            >
              <i class="bi bi-search" aria-hidden="true"></i>
            </button>

            <!-- Cart Button -->
            <button
              type="button"
              class="btn btn-outline-secondary position-relative rounded-circle search-icon-btn d-flex align-items-center justify-content-center"
              aria-label="View Sponsorship Cart"
              @click="handleCartNavigation"
            >
              <i class="bi bi-cart3"></i>
              <span
                v-if="totalCartCount > 0"
                class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-success"
              >
                {{ totalCartCount }}
                <span class="visually-hidden">sponsorship items</span>
              </span>
            </button>

            <!-- Authentication Controls -->
            <template v-if="isAuthReady && !isAuthenticated">
              <router-link
                to="/login"
                class="btn btn-outline-success btn-sm ms-lg-2 fw-medium"
                @click="isNavCollapsed = true"
              >
                Log In
              </router-link>
              <router-link
                to="/register"
                class="btn btn-forest-primary btn-sm ms-1 fw-medium"
                @click="isNavCollapsed = true"
              >
                Register
              </router-link>
            </template>

            <!-- Authenticated User Dropdown -->
            <div v-else-if="isAuthReady" class="dropdown ms-lg-2">
              <button
                class="btn btn-sm btn-outline-success dropdown-toggle d-inline-flex align-items-center gap-1"
                type="button"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <i class="bi bi-person-circle"></i>
                <span class="d-none d-sm-inline">{{ currentUser?.firstName || 'User' }}</span>
                <span
                  class="badge ms-1"
                  :class="isAdmin ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-success-subtle text-success-dark border border-success-subtle'"
                  style="font-size: 0.7rem;"
                >
                  {{ isAdmin ? 'Admin' : 'Volunteer' }}
                </span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow-sm">
                <li class="px-3 py-1 border-bottom mb-1">
                  <small class="text-muted d-block">Signed in as</small>
                  <strong class="text-truncate d-block small" style="max-width: 160px;">{{ currentUser?.email }}</strong>
                </li>
                <li v-if="isAdmin">
                  <router-link to="/admin" class="dropdown-item py-2 fw-semibold text-danger" @click="isNavCollapsed = true">
                    <i class="bi bi-shield-check me-1"></i> Admin Portal
                  </router-link>
                </li>
                <li>
                  <router-link to="/profile" class="dropdown-item py-2" @click="isNavCollapsed = true">
                    <i class="bi bi-person-lines-fill me-1"></i> Personal Information
                  </router-link>
                </li>
                <li><hr class="dropdown-divider"></li>
                <li>
                  <button type="button" class="dropdown-item py-2 text-danger" @click="handleLogout">
                    <i class="bi bi-box-arrow-right me-1"></i> Log Out
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <!-- Search Modal -->
    <div
      v-if="isSearchModalOpen"
      class="search-modal-backdrop"
      @click.self="closeSearchModal"
    >
      <div
        ref="searchDialog"
        class="search-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="siteSearchTitle"
        @keydown="handleSearchDialogKeydown"
      >
        <div class="d-flex align-items-center justify-content-between pb-3 border-bottom mb-3">
          <h2 id="siteSearchTitle" class="h5 m-0 fw-bold text-success-dark">
            <i class="bi bi-search me-2" aria-hidden="true"></i> Quick Site Search
          </h2>
          <button
            type="button"
            class="btn-close"
            aria-label="Close site search"
            @click="closeSearchModal"
          ></button>
        </div>

        <div class="input-group mb-3">
          <span class="input-group-text bg-white" aria-hidden="true">
            <i class="bi bi-search text-muted"></i>
          </span>
          <label for="siteSearchInput" class="visually-hidden">Search site pages</label>
          <input
            id="siteSearchInput"
            ref="searchInput"
            type="text"
            class="form-control"
            placeholder="Type page name, event, or guide..."
            v-model="searchQuery"
            autocomplete="off"
          />
        </div>

        <!-- Search Results List -->
        <div class="search-results-box">
          <p v-if="searchQuery.trim() && filteredResults.length === 0" class="text-muted text-center py-4 mb-0">
            No matching sections found for "{{ searchQuery }}".
          </p>

          <div v-else class="list-group list-group-flush">
            <button
              v-for="item in (searchQuery.trim() ? filteredResults : searchableLinks.slice(0, 6))"
              :key="item.path"
              type="button"
              class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-2 px-3 border-0 rounded mb-1"
              @click="navigateTo(item.path)"
            >
              <div class="text-start">
                <span class="fw-medium text-dark">{{ item.title }}</span>
                <small class="text-muted d-block">{{ item.category }}</small>
              </div>
              <i class="bi bi-chevron-right text-muted small" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  z-index: 1030;
}

.text-success-dark {
  color: var(--color-primary-dark);
}

.brand-badge {
  width: 38px;
  height: 38px;
  background: var(--gradient-forest);
  color: #ffffff;
  border-radius: 8px;
  font-size: 1.25rem;
}

.brand-text {
  font-size: 1.35rem;
  letter-spacing: -0.5px;
  color: var(--color-primary-dark);
}

.nav-link {
  color: #2b3a30;
  border-radius: 4px;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--color-primary);
  background-color: var(--color-mint-bg);
}

.search-icon-btn {
  width: 40px;
  height: 40px;
  border-color: #d1ded6;
  color: #43544a;
}

.search-icon-btn:hover {
  background-color: var(--color-mint-bg);
  color: var(--color-primary);
  border-color: var(--color-accent-subtle);
}

.search-modal-backdrop {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background-color: rgba(20, 35, 27, 0.45);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 10vh;
  z-index: 1060;
}

.search-modal-card {
  background: #ffffff;
  width: 92%;
  max-width: 580px;
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
}

.search-results-box {
  max-height: 320px;
  overflow-y: auto;
}

.list-group-item:hover {
  background-color: var(--color-mint-bg);
}
</style>
