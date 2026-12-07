<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import treesData from '../data/sponsorTrees.json'
import { useLocalStorage } from '../composables/useLocalStorage'
import { useAuth } from '../composables/useAuth'

const router = useRouter()
const { isAuthenticated } = useAuth()

const allTrees = ref(treesData)
const visibleCount = ref(3) // Initial number of visible tree items

const cartItems = useLocalStorage('more_trees_cart', [])
const toastMessage = ref('')
const isToastVisible = ref(false)

// Calculate total number of trees in cart
const totalCartItemsCount = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + (item.quantity || 1), 0)
})

// Calculate total monetary value of cart items
const totalCartValue = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0)
})

let toastTimer = null
const showToast = (msg) => {
  toastMessage.value = msg
  isToastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    isToastVisible.value = false
  }, 3000) // 3 seconds
}

const getTreeImageUrl = (filename) => {
  return new URL(`../assets/images/${filename}`, import.meta.url).href
}

// Add item to cart
const addToCart = (tree) => {
  if (!isAuthenticated.value) {
    router.push({ path: '/login', query: { redirect: '/sponsor/tree' } })
    return
  }

  const existing = cartItems.value.find(item => item.id === tree.id)
  if (existing) {
    existing.quantity = (existing.quantity || 1) + 1
  } else {
    cartItems.value = [...cartItems.value, { ...tree, quantity: 1 }]
  }
  showToast(`Added 1x ${tree.name} to your sponsorship cart!`)
}

// Direct "Sponsor a Tree" action: adds to cart & routes to cart page
const sponsorDirectly = (tree) => {
  if (!isAuthenticated.value) {
    router.push({ path: '/login', query: { redirect: '/sponsor/cart' } })
    return
  }

  const existing = cartItems.value.find(item => item.id === tree.id)
  if (!existing) {
    cartItems.value = [...cartItems.value, { ...tree, quantity: 1 }]
  }
  router.push('/sponsor/cart')
}

const loadMoreTrees = () => {
  visibleCount.value = Math.min(allTrees.value.length, visibleCount.value + 2)
}
</script>

<template>
  <div class="sponsor-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Sponsor Us
        </span>
        <h1>Sponsor a Tree Today!</h1>
        <p>Your contribution directly funds local urban greening projects.</p>
      </div>
    </section>

    <!-- Trees Catalog List Section -->
    <section class="content-section">
      <div class="container">
        <!-- Floating Cart Notification Toast -->
        <div
          v-if="isToastVisible"
          class="alert alert-success position-fixed end-0 me-4 shadow-lg d-flex align-items-center gap-2 border border-success-subtle"
          style="top: 90px; z-index: 9999; min-width: 280px; max-width: 90vw;"
          role="alert"
        >
          <i class="bi bi-check-circle-fill text-success fs-5"></i>
          <div class="fw-medium text-dark">{{ toastMessage }}</div>
        </div>

        <!-- Active Cart Summary Banner -->
        <div v-if="totalCartItemsCount > 0" class="alert alert-success d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-4 shadow-sm border-success-subtle">
          <div class="d-flex align-items-center gap-2">
            <i class="bi bi-cart-check-fill fs-5 text-success"></i>
            <div>
              <strong>Your Sponsorship Cart:</strong>
              <span> {{ totalCartItemsCount }} Tree(s) (${{ totalCartValue }} AUD total)</span>
            </div>
          </div>
          <router-link to="/sponsor/cart" class="btn btn-forest-primary btn-sm px-3 fw-bold">
            Review Cart & Checkout <i class="bi bi-arrow-right ms-1"></i>
          </router-link>
        </div>

        <div class="d-flex flex-column gap-5">
          <!-- Tree Item Card -->
          <div
            v-for="(tree, index) in allTrees.slice(0, visibleCount)"
            :key="tree.id"
            class="tree-card-wrapper"
          >
            <div class="clean-card p-4 p-lg-5" :class="{ 'card-tinted': index % 2 === 1 }">
              <div class="row align-items-center gy-4">
                <!-- Tree Photo Image Card -->
                <div class="col-12 col-md-5 col-lg-4 text-center">
                  <div class="tree-image-box overflow-hidden bg-white shadow-sm p-1">
                    <img
                      :src="getTreeImageUrl(tree.image)"
                      :alt="tree.name"
                      class="img-fluid w-100 h-100 rounded tree-photo-img"
                      loading="lazy"
                    />
                  </div>
                </div>

                <!-- Tree Information & Actions -->
                <div class="col-12 col-md-7 col-lg-8">
                  <div class="tree-details">
                    <div class="mb-2">
                      <h2 class="h3 fw-bold text-success-dark m-0">{{ tree.name }}</h2>
                    </div>

                    <p class="text-muted small fst-italic mb-2">
                      <strong>Botanical Name:</strong> {{ tree.botanicalName }} &bull; <strong>Mature Height:</strong> {{ tree.matureHeight }}
                    </p>

                    <p class="text-muted mb-3">
                      <strong>Tree Information:</strong> {{ tree.description }}
                    </p>

                    <div class="p-3 bg-white rounded border mb-4 d-flex flex-wrap gap-4 align-items-center justify-content-between">
                      <div>
                        <span class="text-muted small d-block">Estimated Carbon Offset:</span>
                        <strong class="text-success">{{ tree.co2Offset }}</strong>
                      </div>
                      <div>
                        <span class="text-muted small d-block">Sponsorship Price:</span>
                        <span class="h4 fw-bold text-success-dark m-0">${{ tree.price }} AUD</span>
                        <small class="text-muted"> each</small>
                      </div>
                    </div>

                    <!-- Action Buttons for Cart and Sponsorship -->
                    <div class="d-flex flex-wrap gap-3">
                      <button
                        type="button"
                        class="btn btn-forest-secondary px-4 fw-bold"
                        @click="sponsorDirectly(tree)"
                      >
                        Sponsor a Tree
                      </button>
                      <button
                        type="button"
                        class="btn btn-forest-primary px-4 fw-bold d-inline-flex align-items-center gap-2"
                        @click="addToCart(tree)"
                      >
                        <i class="bi bi-cart-plus"></i>
                        Add to Cart
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Action: Load more tree items -->
          <div class="text-center mt-3">
            <button
              v-if="visibleCount < allTrees.length"
              type="button"
              class="btn btn-forest-primary px-5 py-2 fw-bold"
              @click="loadMoreTrees"
            >
              View More Trees
            </button>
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

.tree-image-box {
  height: 220px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
}

.tree-photo-img {
  object-fit: cover;
}
</style>
