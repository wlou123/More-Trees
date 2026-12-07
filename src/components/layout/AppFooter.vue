<script setup>
const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="app-footer border-top mt-auto">
    <div class="container py-5">
      <div class="row gy-4 align-items-center justify-content-between">
        <div class="col-12 col-md-3 text-center text-md-start">
          <router-link to="/" class="d-inline-flex align-items-center gap-2 fw-bold text-success-dark fs-4 mb-2 text-decoration-none">
            <span class="brand-badge-sm d-inline-flex align-items-center justify-content-center">
              <i class="bi bi-tree-fill"></i>
            </span>
            <span>More Trees</span>
          </router-link>
          <p class="text-muted small mb-0">
            Driving local climate action and urban biodiversity across Greater Melbourne.
          </p>
        </div>

        <!-- Main Navigation Links -->
        <div class="col-12 col-md-6 text-center">
          <ul class="nav justify-content-center flex-wrap gap-2 gap-lg-3">
            <li class="nav-item">
              <router-link to="/" class="nav-link px-2 text-muted fw-medium">Home</router-link>
            </li>
            <li class="nav-item">
              <router-link to="/volunteer/register" class="nav-link px-2 text-muted fw-medium">Volunteer</router-link>
            </li>
            <li class="nav-item">
              <router-link to="/plants/tutorials" class="nav-link px-2 text-muted fw-medium">Native Plant Guide</router-link>
            </li>
            <li class="nav-item">
              <router-link to="/sponsor/tree" class="nav-link px-2 text-muted fw-medium">Sponsor Us</router-link>
            </li>
            <li class="nav-item">
              <router-link to="/about/intro" class="nav-link px-2 text-muted fw-medium">About Us</router-link>
            </li>
          </ul>
        </div>

        <!-- Social Media Channel Links -->
        <div class="col-12 col-md-3 text-center text-md-end">
          <div class="d-inline-flex align-items-center gap-3">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon-btn text-primary fs-4"
              aria-label="Facebook"
            >
              <i class="bi bi-facebook"></i>
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon-btn text-info fs-4"
              aria-label="LinkedIn"
            >
              <i class="bi bi-linkedin"></i>
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              class="social-icon-btn text-danger fs-4"
              aria-label="Instagram"
            >
              <i class="bi bi-instagram"></i>
            </a>
          </div>
        </div>
      </div>

      <!-- Sub Footer / Copyright -->
      <div class="row pt-4 mt-4 border-top">
        <div class="col-12 col-md-8 text-center text-md-start">
          <p class="small text-muted mb-0">
            &copy; {{ currentYear }} More Trees Not-for-Profit Organization (Melbourne, VIC). All rights reserved.
          </p>
        </div>
        <div class="col-12 col-md-4 text-center text-md-end mt-2 mt-md-0">
          <small class="text-muted">Built for FIT5032 assignment</small>
        </div>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  background: var(--gradient-soft);
  color: var(--color-text-main);
}

.text-success-dark {
  color: var(--color-primary-dark);
}

.brand-badge-sm {
  width: 30px;
  height: 30px;
  background: var(--gradient-forest);
  color: #ffffff;
  border-radius: 6px;
  font-size: 1rem;
}

.nav-link {
  font-size: 0.95rem;
}

.nav-link:hover {
  color: var(--color-primary) !important;
}

.social-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.social-icon-btn:hover {
  opacity: 0.85;
}
</style>
