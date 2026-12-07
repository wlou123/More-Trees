<script setup>
import { ref, computed } from 'vue'
import tutorialsData from '../data/tutorials.json'
import { useLocalStorage } from '../composables/useLocalStorage'
import { useAuth } from '../composables/useAuth'
import { sanitizeText } from '../utils/security'

const { currentUser, isAuthenticated } = useAuth()
const storedInteractions = useLocalStorage('more_trees_tutorial_interactions', {})

const allTutorials = ref(tutorialsData)
const searchQuery = ref('')
const visibleCount = ref(3) // Initial number of visible tutorial cards

// Filter tutorials dynamically by title and keywords
const filteredTutorials = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  if (!query) {
    return allTutorials.value
  }
  return allTutorials.value.filter(tut =>
    tut.title.toLowerCase().includes(query) ||
    tut.details.toLowerCase().includes(query)
  )
})

// Review and rating state
const activeCommentTutorialId = ref(null)
const newCommentRating = ref(5)
const newCommentText = ref('')

// Initialize like counts from localStorage or dataset
const getLikes = (tut) => {
  if (storedInteractions.value[tut.id]?.likes !== undefined) {
    return storedInteractions.value[tut.id].likes
  }
  return tut.likes
}

const isLiked = (tutId) => {
  return storedInteractions.value[tutId]?.userLiked === true
}

const toggleLike = (tut) => {
  const current = storedInteractions.value[tut.id] || { likes: tut.likes, userLiked: false, comments: [] }
  if (current.userLiked) {
    current.likes = Math.max(0, current.likes - 1)
    current.userLiked = false
  } else {
    current.likes += 1
    current.userLiked = true
  }
  storedInteractions.value = {
    ...storedInteractions.value,
    [tut.id]: current
  }
}

const toggleComments = (tutId) => {
  if (activeCommentTutorialId.value === tutId) {
    activeCommentTutorialId.value = null
  } else {
    activeCommentTutorialId.value = tutId
    newCommentRating.value = 5
    newCommentText.value = ''
  }
}

const getComments = (tut) => {
  const customComments = storedInteractions.value[tut.id]?.comments || []
  return [...tut.comments, ...customComments]
}

// Compute aggregated average rating and total reviews for a tutorial
const getAverageRating = (tut) => {
  const comments = getComments(tut)
  const ratedComments = comments.filter(c => typeof c.rating === 'number' && c.rating > 0)
  if (ratedComments.length === 0) {
    return { score: '5.0', count: 0 }
  }
  const total = ratedComments.reduce((sum, c) => sum + c.rating, 0)
  const avg = (total / ratedComments.length).toFixed(1)
  return { score: avg, count: ratedComments.length }
}

// Submit a sanitized review and rating
const addComment = (tut) => {
  if (!newCommentText.value.trim()) return

  const sanitizedContent = sanitizeText(newCommentText.value.trim())
  const authorName = currentUser.value?.fullName || 'Community Volunteer'

  const commentObj = {
    author: authorName,
    date: new Date().toISOString().split('T')[0],
    rating: Number(newCommentRating.value) || 5,
    content: sanitizedContent
  }

  const current = storedInteractions.value[tut.id] || { likes: tut.likes, userLiked: false, comments: [] }
  current.comments = [...(current.comments || []), commentObj]

  storedInteractions.value = {
    ...storedInteractions.value,
    [tut.id]: current
  }

  newCommentText.value = ''
  newCommentRating.value = 5
}

const loadMoreTutorials = () => {
  visibleCount.value = Math.min(filteredTutorials.value.length, visibleCount.value + 2)
}
</script>

<template>
  <div class="tutorials-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Native Plant Guide
        </span>
        <h1>Planting Tutorials</h1>
        <p>Expert step-by-step guides, ratings, and community reviews for suburban greening.</p>
      </div>
    </section>

    <!-- Search bar for tutorials -->
    <section class="py-4 bg-light border-bottom">
      <div class="container">
        <div class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div class="input-group">
              <span class="input-group-text bg-white border-end-0" aria-hidden="true">
                <i class="bi bi-search text-muted"></i>
              </span>
              <label for="tutorialSearch" class="visually-hidden">Search planting tutorials</label>
              <input
                id="tutorialSearch"
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search planting tutorials by title..."
                autocomplete="off"
                v-model="searchQuery"
                @input="visibleCount = 3"
              />
              <button
                v-if="searchQuery"
                class="btn btn-outline-secondary"
                type="button"
                aria-label="Clear search"
                @click="searchQuery = ''; visibleCount = 3"
              >
                <i class="bi bi-x-lg" aria-hidden="true"></i>
              </button>
            </div>
            <div v-if="searchQuery" class="mt-2 text-muted small text-center" role="status" aria-live="polite">
              Found <strong>{{ filteredTutorials.length }}</strong> tutorial(s) matching "<em>{{ searchQuery }}</em>"
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div v-if="filteredTutorials.length === 0" class="text-center py-5">
          <i class="bi bi-search text-muted fs-1 mb-3 d-block" aria-hidden="true"></i>
          <h2 class="h4 text-secondary fw-bold">No matching tutorials found</h2>
          <p class="text-muted small">Try searching with different keywords or clear your query.</p>
          <button type="button" class="btn btn-forest-primary btn-sm px-3" @click="searchQuery = ''; visibleCount = 3">
            Clear Search
          </button>
        </div>

        <div v-else class="d-flex flex-column gap-5">
          <div
            v-for="(tut, index) in filteredTutorials.slice(0, visibleCount)"
            :key="tut.id"
            class="tutorial-card-wrapper"
          >
            <div class="clean-card p-4 p-lg-5" :class="{ 'card-tinted': index % 2 === 1 }">
              <div class="row align-items-center gy-4" :class="{ 'flex-md-row-reverse': index % 2 === 1 }">
                <div class="col-12 col-md-6">
                  <div class="media-preview-box p-4 text-center">
                    <div class="media-play-icon mb-2">
                      <i class="bi bi-play-fill" aria-hidden="true"></i>
                    </div>
                    <div class="position-absolute bottom-0 start-0 w-100 p-2 bg-dark bg-opacity-50 text-white d-flex justify-content-between small px-3">
                      <span>Video Tutorial</span>
                      <span><i class="bi bi-clock me-1" aria-hidden="true"></i>{{ tut.duration }}</span>
                    </div>
                  </div>
                </div>

                <!-- Tutorial Information, Rating and Actions -->
                <div class="col-12 col-md-6">
                  <div class="tutorial-details">
                    <!-- Aggregated Rating Banner -->
                    <div class="d-flex align-items-center gap-2 mb-2">
                      <div class="d-inline-flex align-items-center gap-1 text-warning fs-5">
                        <i class="bi bi-star-fill" aria-hidden="true"></i>
                        <span class="fw-bold text-dark">{{ getAverageRating(tut).score }}</span>
                        <span class="text-muted small" style="font-size: 0.85rem;">/ 5.0</span>
                      </div>
                      <span class="badge bg-light text-secondary border">
                        {{ getAverageRating(tut).count }} community reviews
                      </span>
                    </div>

                    <h2 class="h4 fw-bold text-success-dark mb-2">
                      {{ tut.title }}
                    </h2>
                    <p class="text-muted mb-4">
                      <strong>Details:</strong> {{ tut.details }}
                    </p>

                    <!-- Interactive Action Buttons -->
                    <div class="d-flex flex-wrap align-items-center gap-3">
                      <!-- Like Button -->
                      <button
                        type="button"
                        class="btn d-inline-flex align-items-center gap-2 fw-semibold"
                        :class="isLiked(tut.id) ? 'btn-danger' : 'btn-outline-danger'"
                        @click="toggleLike(tut)"
                      >
                        <i :class="isLiked(tut.id) ? 'bi bi-heart-fill' : 'bi bi-heart'" aria-hidden="true"></i>
                        <span>Like ({{ getLikes(tut) }})</span>
                      </button>

                      <!-- Reviews & Ratings Button -->
                      <button
                        type="button"
                        class="btn btn-forest-outline d-inline-flex align-items-center gap-2"
                        :aria-expanded="activeCommentTutorialId === tut.id"
                        :aria-controls="`tutorialReviews-${tut.id}`"
                        @click="toggleComments(tut.id)"
                      >
                        <i class="bi bi-star me-1" aria-hidden="true"></i>
                        <span>Reviews & Ratings ({{ getComments(tut).length }})</span>
                      </button>
                    </div>

                    <!-- Reviews & Comments Expandable Section -->
                    <div
                      v-if="activeCommentTutorialId === tut.id"
                      :id="`tutorialReviews-${tut.id}`"
                      class="comments-section mt-4 pt-3 border-top"
                    >
                      <div class="d-flex justify-content-between align-items-center mb-3">
                        <h3 class="h6 fw-bold text-secondary mb-0">Community Reviews & Ratings:</h3>
                        <span class="small text-muted">
                          Average: <strong class="text-success">{{ getAverageRating(tut).score }} ★</strong>
                        </span>
                      </div>

                      <div class="comments-list mb-3">
                        <div
                          v-for="(cmt, cIdx) in getComments(tut)"
                          :key="cIdx"
                          class="p-3 bg-white rounded border mb-2 small shadow-sm"
                        >
                          <div class="d-flex justify-content-between align-items-center text-muted mb-1" style="font-size: 0.75rem;">
                            <div class="d-flex align-items-center gap-2">
                              <strong class="text-dark">{{ cmt.author }}</strong>
                              <span v-if="cmt.rating" class="text-warning">
                                <i v-for="star in 5" :key="star" class="bi" :class="star <= cmt.rating ? 'bi-star-fill' : 'bi-star'" aria-hidden="true"></i>
                              </span>
                            </div>
                            <span>{{ cmt.date }}</span>
                          </div>
                          <div class="text-secondary mt-1">{{ cmt.content }}</div>
                        </div>
                      </div>

                      <!-- Review Form for Authenticated Users -->
                      <div v-if="isAuthenticated" class="add-comment-box bg-white p-3 rounded border shadow-sm">
                        <div class="d-flex align-items-center justify-content-between mb-2">
                          <span class="small fw-semibold text-dark">
                            Review as <strong>{{ currentUser.fullName }}</strong>
                          </span>
                          <!-- 5-Star Interactive Rating Picker -->
                          <div class="d-flex align-items-center gap-1">
                            <span :id="`ratingLabel-${tut.id}`" class="small text-muted me-1">Your Rating:</span>
                            <button
                              v-for="star in 5"
                              :key="star"
                              type="button"
                              class="star-clickable text-warning fs-5"
                              @click="newCommentRating = star"
                              :aria-label="`Rate ${star} out of 5`"
                              :aria-pressed="newCommentRating === star"
                              :aria-describedby="`ratingLabel-${tut.id}`"
                            >
                              <i class="bi" :class="star <= newCommentRating ? 'bi-star-fill' : 'bi-star'" aria-hidden="true"></i>
                            </button>
                            <span class="small text-muted ms-1">({{ newCommentRating }}/5)</span>
                          </div>
                        </div>

                        <div class="mb-2">
                          <label :for="`tutorialReview-${tut.id}`" class="visually-hidden">
                            Review for {{ tut.title }}
                          </label>
                          <textarea
                            :id="`tutorialReview-${tut.id}`"
                            class="form-control form-control-sm"
                            rows="2"
                            placeholder="Share your practical tips and feedback for this tutorial..."
                            v-model="newCommentText"
                          ></textarea>
                        </div>

                        <div class="text-end">
                          <button
                            type="button"
                            class="btn btn-forest-primary btn-sm px-4 fw-bold"
                            :disabled="!newCommentText.trim()"
                            @click="addComment(tut)"
                          >
                            Submit Review
                          </button>
                        </div>
                      </div>

                      <!-- Guest Notice Prompt -->
                      <div v-else class="alert alert-light border text-center py-3 mb-0 small">
                        <i class="bi bi-info-circle text-success me-1" aria-hidden="true"></i>
                        Please
                        <router-link to="/login" class="fw-bold text-success text-decoration-none mx-1">
                          Log In
                        </router-link>
                        or
                        <router-link to="/register" class="fw-bold text-success text-decoration-none mx-1">
                          Register
                        </router-link>
                        to submit your rating and review.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Bottom Action: Load more tutorials -->
          <div class="text-center mt-3">
            <button
              v-if="visibleCount < filteredTutorials.length"
              type="button"
              class="btn btn-forest-primary px-5 py-2 fw-bold"
              @click="loadMoreTutorials"
            >
              View More Tutorials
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

.comments-list {
  max-height: 240px;
  overflow-y: auto;
}

.star-clickable {
  cursor: pointer;
  transition: transform 0.15s ease;
  padding: 0.125rem;
  background: transparent;
  border: 0;
  color: #8a5a00 !important;
  line-height: 1;
}

.star-clickable:hover {
  transform: scale(1.2);
}
</style>
