<script setup>
import { ref } from 'vue'
import impactData from '../data/impact.json'

const metrics = ref(impactData.metrics)
const impactCards = ref(impactData.impactCards)
</script>

<template>
  <div class="home-view">
    <section class="hero-section py-5">
      <div class="container py-lg-4">
        <div class="row align-items-center gy-4">
          <div class="col-12 col-lg-6 text-center text-lg-start">
            <span class="badge bg-success-subtle text-success border border-success-subtle px-3 py-2 rounded-pill fw-semibold mb-3">
              <i class="bi bi-geo-alt-fill me-1"></i> Melbourne Urban Greening & Biodiversity
            </span>
            <h1 class="hero-title fw-bold text-success-dark mb-3">
              More Trees, More Life
            </h1>
            <p class="hero-subtitle text-muted lead mb-4">
              Join our community to volunteer, discover native plants, or sponsor a tree today.
            </p>
            <div class="action-btn-group d-flex flex-wrap justify-content-center justify-content-lg-start gap-3">
              <router-link to="/volunteer/register" class="btn btn-forest-primary px-4 py-2 fw-bold">
                Volunteer Now
              </router-link>
              <router-link to="/sponsor/tree" class="btn btn-forest-secondary px-4 py-2 fw-bold">
                Sponsor a Tree
              </router-link>
            </div>
          </div>

          <div class="col-12 col-lg-6">
            <div class="hero-image-card p-2 bg-white">
              <img
                src="../assets/images/hero-forest.jpg"
                alt="Lush native Australian temperate forest in Victoria"
                class="img-fluid w-100 hero-forest-img"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="metrics-strip py-4 border-top border-bottom bg-white">
      <div class="container">
        <div class="row g-4 text-center">
          <div
            v-for="metric in metrics"
            :key="metric.id"
            class="col-6 col-md-3"
          >
            <div class="metric-value fw-bold text-success-dark">{{ metric.value }}</div>
            <div class="metric-label fw-semibold text-dark small">{{ metric.label }}</div>
            <div class="metric-desc text-muted d-none d-lg-block" style="font-size: 0.75rem;">{{ metric.description }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- The Impact of More Trees Section -->
    <section class="impact-section py-5 bg-tinted">
      <div class="container py-lg-4">
        <div class="text-center mb-5">
          <h2 class="h2 fw-bold text-success-dark">The Impact of More Trees</h2>
          <p class="text-muted">
            Transforming urban landscapes through community-led ecological restoration.
          </p>
        </div>

        <div class="row g-4">
          <div
            v-for="card in impactCards"
            :key="card.id"
            class="col-12 col-md-4"
          >
            <div class="impact-card clean-card text-center h-100 p-4">
              <div class="impact-icon-circle mx-auto mb-3 d-flex align-items-center justify-content-center">
                <i :class="['bi', card.icon, 'fs-1 text-success']"></i>
              </div>
              <h3 class="h5 fw-bold text-dark mb-3">{{ card.title }}</h3>
              <p class="text-muted small mb-0">
                {{ card.description }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="guide-showcase-section py-5">
      <div class="container py-lg-4">
        <div class="clean-card p-4 p-md-5">
          <div class="row align-items-center gy-4">
            <div class="col-12 col-md-6">
              <div class="guide-image-card">
                <img
                  src="../assets/images/planting-guide.jpg"
                  alt="Community volunteer planting a native tree sapling in Melbourne"
                  class="img-fluid w-100 guide-planting-img"
                />
              </div>
            </div>

            <div class="col-12 col-md-6 text-center text-md-start">
              <span class="badge bg-mint-light text-success-dark px-3 py-1 mb-2 fw-semibold">Community Resource</span>
              <h2 class="h3 fw-bold text-success-dark mb-3">Explore Our Native Plant Guide</h2>
              <p class="text-muted mb-4">
                Learn how to identify suitable native tree species, prepare Melbourne soils, and implement water-smart gardening techniques to foster backyard biodiversity.
              </p>
              <router-link to="/plants/tutorials" class="btn btn-forest-primary px-4 py-2 fw-bold">
                Explore Now
              </router-link>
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

.hero-section {
  background: var(--gradient-soft);
}

.hero-image-card {
  background: #ffffff;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.hero-forest-img {
  height: 320px;
  object-fit: cover;
  border-radius: var(--radius-md);
  display: block;
}

.metrics-strip {
  border-color: var(--color-border) !important;
}

.metric-value {
  font-size: 1.8rem;
}

.bg-tinted {
  background-color: var(--color-mint-bg);
}

.impact-icon-circle {
  width: 90px;
  height: 90px;
  background: var(--gradient-soft);
  border-radius: 50%;
  border: 1px solid var(--color-border);
}

.guide-image-card {
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.guide-planting-img {
  height: 280px;
  object-fit: cover;
  border-radius: var(--radius-md);
  display: block;
}

.bg-mint-light {
  background-color: var(--color-mint-light);
}
</style>
