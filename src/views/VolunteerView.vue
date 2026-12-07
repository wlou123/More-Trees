<script setup>
import VolunteerForm from './VolunteerForm.vue'

const scrollToForm = () => {
  const formElement = document.getElementById('registration-form')
  if (formElement) {
    formElement.scrollIntoView({ behavior: 'smooth' })
  }
}
</script>

<template>
  <div class="volunteer-view">
    <section class="volunteer-hero py-5">
      <div class="container py-lg-3">
        <div class="row align-items-center gy-4">
          <div class="col-12 col-md-6 text-center text-md-start">
            <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
              Volunteer
            </span>
            <h1 class="hero-title fw-bold text-success-dark mb-3">
              Become a volunteer easily!
            </h1>
            <p class="text-muted lead mb-4">
              It only takes 30 seconds to sign up!
            </p>
            <button
              type="button"
              class="btn btn-forest-primary px-4 py-2 fw-bold"
              @click="scrollToForm"
            >
              Fill out the form
            </button>
          </div>

          <!-- Volunteer Image -->
          <div class="col-12 col-md-6">
            <div class="volunteer-image-card p-2 bg-white">
              <img
                src="../assets/images/volunteer.jpg"
                alt="Community volunteers planting trees along Yarra River in Melbourne"
                class="img-fluid w-100 volunteer-hero-img"
              />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Volunteer Registration Form Section -->
    <section class="content-section" id="registration-form">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-12 col-lg-10">
            <!-- Individual Volunteer Registration Form -->
            <VolunteerForm />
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

.volunteer-hero {
  background: var(--gradient-soft);
  border-bottom: 1px solid var(--color-border);
}

.volunteer-image-card {
  background: #ffffff;
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.volunteer-hero-img {
  height: 290px;
  object-fit: cover;
  border-radius: var(--radius-md);
  display: block;
}
</style>
