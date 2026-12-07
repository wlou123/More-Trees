<script setup>
import AppNavbar from './components/layout/AppNavbar.vue'
import AppFooter from './components/layout/AppFooter.vue'
</script>

<template>
  <div class="app-layout d-flex flex-column min-vh-100">
    <a class="skip-link" href="#main-content">Skip to main content</a>
    <AppNavbar />
    <main id="main-content" class="flex-grow-1" tabindex="-1">
      <router-view />
    </main>
    <AppFooter />
  </div>
</template>

<style>
.app-layout {
  background-color: var(--color-bg-page);
  min-height: 100vh;
}

#main-content:focus-visible {
  outline-offset: -3px;
}
</style>
