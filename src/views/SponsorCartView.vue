<script setup>
import { computed, ref, reactive, nextTick } from 'vue'
import { useLocalStorage } from '../composables/useLocalStorage'

const cartItems = useLocalStorage('more_trees_cart', [])
const donationHistory = useLocalStorage('more_trees_donations', [])

const isCheckingOut = ref(false)
const isSuccess = ref(false)
const recentDonation = ref(null)
const successMessage = ref(null)

const paymentForm = reactive({
  email: '',
  cardName: '',
  cardNumber: '',
  expiryDate: '',
  cvc: ''
})

const errors = reactive({
  email: '',
  cardName: '',
  cardNumber: '',
  expiryDate: '',
  cvc: ''
})

const touched = reactive({
  email: false,
  cardName: false,
  cardNumber: false,
  expiryDate: false,
  cvc: false
})

// Calculate subtotal price
const subtotal = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + (item.price * (item.quantity || 1)), 0)
})

// Calculate total count of trees
const totalTrees = computed(() => {
  return cartItems.value.reduce((sum, item) => sum + (item.quantity || 1), 0)
})

// Validation: Email address
const validateEmail = () => {
  touched.email = true
  if (!paymentForm.email.trim()) {
    errors.email = 'Email address is required.'
    return false
  }
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
  if (!emailRegex.test(paymentForm.email.trim())) {
    errors.email = 'Please enter a valid email address (e.g. name@example.com).'
    return false
  }
  errors.email = ''
  return true
}

// Validation: Name on card (letters and spaces only)
const validateCardName = () => {
  touched.cardName = true
  if (!paymentForm.cardName.trim()) {
    errors.cardName = 'Name on card is required.'
    return false
  }
  if (!/^[a-zA-Z\s'-]{2,40}$/.test(paymentForm.cardName.trim())) {
    errors.cardName = 'Name must contain only letters (at least 2 characters).'
    return false
  }
  errors.cardName = ''
  return true
}

// Validation: Card number (16 digits)
const validateCardNumber = () => {
  touched.cardNumber = true
  const rawDigits = paymentForm.cardNumber.replace(/\s+/g, '')
  if (!rawDigits) {
    errors.cardNumber = 'Card number is required.'
    return false
  }
  if (!/^\d{16}$/.test(rawDigits)) {
    errors.cardNumber = 'Please enter a valid 16-digit card number.'
    return false
  }
  errors.cardNumber = ''
  return true
}

// Format card number with spaces every 4 digits
const formatCardNumber = () => {
  let value = paymentForm.cardNumber.replace(/\D/g, '').substring(0, 16)
  const parts = value.match(/.{1,4}/g)
  paymentForm.cardNumber = parts ? parts.join(' ') : value
  if (touched.cardNumber) validateCardNumber()
}

// Validation: Expiry date (MM/YY format and future date validation)
const validateExpiryDate = () => {
  touched.expiryDate = true
  if (!paymentForm.expiryDate.trim()) {
    errors.expiryDate = 'Expiry date is required.'
    return false
  }
  const match = paymentForm.expiryDate.trim().match(/^(0[1-9]|1[0-2])\/(\d{2})$/)
  if (!match) {
    errors.expiryDate = 'Please enter MM/YY format.'
    return false
  }

  const month = parseInt(match[1], 10)
  const year = parseInt('20' + match[2], 10)
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    errors.expiryDate = 'Card has expired.'
    return false
  }

  errors.expiryDate = ''
  return true
}

// Format expiry date with automatic slash
const formatExpiryDate = () => {
  let value = paymentForm.expiryDate.replace(/\D/g, '').substring(0, 4)
  if (value.length >= 3) {
    paymentForm.expiryDate = value.substring(0, 2) + '/' + value.substring(2, 4)
  } else {
    paymentForm.expiryDate = value
  }
  if (touched.expiryDate) validateExpiryDate()
}

// Validation: CVC (3-4 digits)
const validateCvc = () => {
  touched.cvc = true
  paymentForm.cvc = paymentForm.cvc.replace(/\D/g, '').substring(0, 4)
  if (!paymentForm.cvc) {
    errors.cvc = 'CVC is required.'
    return false
  }
  if (!/^\d{3,4}$/.test(paymentForm.cvc)) {
    errors.cvc = 'CVC must be 3 or 4 digits.'
    return false
  }
  errors.cvc = ''
  return true
}

// Validate all payment fields
const validateAllPayment = () => {
  const v1 = validateEmail()
  const v2 = validateCardName()
  const v3 = validateCardNumber()
  const v4 = validateExpiryDate()
  const v5 = validateCvc()
  return v1 && v2 && v3 && v4 && v5
}

const focusFirstInvalidField = () => {
  const fieldOrder = [
    ['email', 'paymentEmail'],
    ['cardName', 'paymentCardName'],
    ['cardNumber', 'paymentCardNumber'],
    ['expiryDate', 'paymentExpiryDate'],
    ['cvc', 'paymentCvc']
  ]
  const invalidField = fieldOrder.find(([field]) => errors[field])
  if (invalidField) document.getElementById(invalidField[1])?.focus()
}

const updateQuantity = (itemId, change) => {
  const item = cartItems.value.find(i => i.id === itemId)
  if (item) {
    item.quantity = Math.max(1, (item.quantity || 1) + change)
  }
}

// Remove an item from the cart
const removeItem = (itemId) => {
  cartItems.value = cartItems.value.filter(i => i.id !== itemId)
}

// Clear all items in the cart
const clearCart = () => {
  if (confirm('Are you sure you want to clear your sponsorship cart?')) {
    cartItems.value = []
  }
}

// checkout submission
const handleCheckout = async () => {
  if (cartItems.value.length === 0) return
  if (!validateAllPayment()) {
    await nextTick()
    focusFirstInvalidField()
    return
  }

  isCheckingOut.value = true

  setTimeout(async () => {
    const rawCard = paymentForm.cardNumber.replace(/\s+/g, '')
    const maskedCard = `•••• •••• •••• ${rawCard.slice(-4)}`

    const donationRecord = {
      id: `REC-${Date.now()}`,
      donatedAt: new Date().toISOString(),
      donorName: paymentForm.cardName.trim(),
      donorEmail: paymentForm.email.trim(),
      maskedCard: maskedCard,
      trees: [...cartItems.value],
      totalAmount: subtotal.value,
      totalCount: totalTrees.value
    }

    donationHistory.value = [donationRecord, ...donationHistory.value]
    recentDonation.value = donationRecord
    cartItems.value = []
    isCheckingOut.value = false
    isSuccess.value = true

    // Reset payment form state
    paymentForm.email = ''
    paymentForm.cardName = ''
    paymentForm.cardNumber = ''
    paymentForm.expiryDate = ''
    paymentForm.cvc = ''
    Object.keys(touched).forEach(k => touched[k] = false)
    Object.keys(errors).forEach(k => errors[k] = '')
    await nextTick()
    successMessage.value?.focus()
  }, 600)
}
</script>

<template>
  <div class="sponsor-cart-view">
    <section class="page-banner">
      <div class="container">
        <span class="badge bg-success-subtle text-success-dark border border-success-subtle px-3 py-1 mb-2 fw-semibold">
          Sponsor Us
        </span>
        <h1>Sponsorship Cart</h1>
        <p>Review your selected native trees and finalize your urban greening donation.</p>
      </div>
    </section>

    <section class="content-section">
      <div class="container">
        <div v-if="isSuccess" class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div
              ref="successMessage"
              class="clean-card text-center p-5 shadow-sm"
              role="status"
              tabindex="-1"
            >
              <div class="mb-3 text-success display-3">
                <i class="bi bi-check-circle-fill"></i>
              </div>
              <h2 class="h3 fw-bold text-success-dark mb-3">Thank You for Your Sponsorship!</h2>
              <p class="text-muted mb-4">
                Your payment of <strong>${{ recentDonation?.totalAmount || 0 }} AUD</strong> for <strong>{{ recentDonation?.totalCount || 0 }} native tree(s)</strong> has been processed successfully.
              </p>
              <div class="p-3 bg-light rounded border mb-4 text-start small">
                <div><strong>Receipt ID:</strong> {{ recentDonation?.id }}</div>
                <div><strong>Cardholder:</strong> {{ recentDonation?.donorName }}</div>
                <div><strong>Paid with:</strong> {{ recentDonation?.maskedCard }}</div>
                <div><strong>Tax Receipt Sent To:</strong> {{ recentDonation?.donorEmail }}</div>
                <div><strong>Status:</strong> <span class="badge bg-success">Payment Confirmed</span></div>
              </div>
              <div class="d-flex justify-content-center gap-3">
                <router-link to="/sponsor/tree" class="btn btn-forest-primary px-4 py-2 fw-bold">
                  Sponsor More Trees
                </router-link>
                <router-link to="/" class="btn btn-forest-secondary px-4 py-2 fw-bold">
                  Back to Home
                </router-link>
              </div>
            </div>
          </div>
        </div>

        <div v-else-if="cartItems.length === 0" class="row justify-content-center">
          <div class="col-12 col-md-8 col-lg-6">
            <div class="clean-card text-center p-5 shadow-sm">
              <i class="bi bi-cart-x display-2 text-muted d-block mb-3"></i>
              <h3 class="h4 fw-bold text-secondary mb-2">Your Sponsorship Cart is Empty</h3>
              <p class="text-muted mb-4">
                You haven't selected any trees to sponsor yet.
              </p>
              <router-link to="/sponsor/tree" class="btn btn-forest-primary px-5 py-2 fw-bold">
                <i class="bi bi-tree-fill me-2"></i> Browse Trees to Sponsor
              </router-link>
            </div>
          </div>
        </div>

        <div v-else class="row g-4">
          <div class="col-12 col-lg-7">
            <div class="clean-card p-4 shadow-sm mb-4">
              <div class="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <h2 class="h5 fw-bold text-success-dark m-0">
                  <i class="bi bi-basket2-fill me-2"></i> Selected Trees ({{ totalTrees }})
                </h2>
                <button type="button" class="btn btn-outline-danger btn-sm" @click="clearCart">
                  <i class="bi bi-trash me-1"></i> Clear Cart
                </button>
              </div>

              <div class="d-flex flex-column gap-3">
                <div
                  v-for="item in cartItems"
                  :key="item.id"
                  class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center p-3 rounded border bg-light gap-3"
                >
                  <div>
                    <h3 class="h6 fw-bold text-success-dark mb-1">{{ item.name }}</h3>
                    <div class="text-muted small">
                      <span class="fst-italic">{{ item.botanicalName }}</span> &bull; <strong>${{ item.price }} AUD</strong> each
                    </div>
                  </div>

                  <div class="d-flex align-items-center justify-content-between justify-content-sm-end gap-3">
                    <!-- Quantity Adjuster -->
                    <div class="btn-group btn-group-sm" role="group" aria-label="Adjust quantity">
                      <button
                        type="button"
                        class="btn btn-outline-secondary"
                        aria-label="Decrease quantity"
                        @click="updateQuantity(item.id, -1)"
                        :disabled="item.quantity <= 1"
                      >
                        -
                      </button>
                      <span class="btn btn-outline-secondary disabled fw-bold text-dark px-3">
                        {{ item.quantity || 1 }}
                      </span>
                      <button
                        type="button"
                        class="btn btn-outline-secondary"
                        aria-label="Increase quantity"
                        @click="updateQuantity(item.id, 1)"
                      >
                        +
                      </button>
                    </div>

                    <!-- Item Total -->
                    <div class="fw-bold text-success-dark fs-5 text-end" style="min-width: 80px;">
                      ${{ item.price * (item.quantity || 1) }}
                    </div>

                    <!-- Remove Item Button -->
                    <button
                      type="button"
                      class="btn btn-outline-danger btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
                      style="width: 32px; height: 32px;"
                      aria-label="Remove tree item"
                      title="Remove tree"
                      @click="removeItem(item.id)"
                    >
                      <i class="bi bi-x-lg"></i>
                    </button>
                  </div>
                </div>
              </div>

              <!-- Continue Shopping Link -->
              <div class="mt-4 pt-3 border-top text-start">
                <router-link to="/sponsor/tree" class="btn btn-forest-outline btn-sm">
                  <i class="bi bi-arrow-left me-1"></i> Add More Trees
                </router-link>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-5">
            <div class="clean-card p-4 shadow-sm">
              <h2 class="h5 fw-bold text-success-dark mb-3 pb-2 border-bottom">
                Order Summary
              </h2>

              <div class="d-flex justify-content-between text-muted mb-3">
                <span>Total Trees:</span>
                <span class="fw-semibold text-dark">{{ totalTrees }}</span>
              </div>

              <div class="d-flex justify-content-between align-items-center py-3 border-top border-bottom mb-4">
                <span class="fw-bold fs-5 text-dark">Total Amount:</span>
                <span class="fw-bold fs-3 text-success-dark">${{ subtotal }} AUD</span>
              </div>

              <!-- Payment Form -->
              <h3 class="h6 fw-bold text-secondary mb-3">
                <i class="bi bi-credit-card me-1"></i> Payment Information
              </h3>

              <form @submit.prevent="handleCheckout" novalidate>
                <!-- Email Address -->
                <div class="mb-3">
                  <label for="paymentEmail" class="form-label small fw-medium">
                    Email Address <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="paymentEmail"
                    type="email"
                    class="form-control form-control-sm"
                    :class="{
                      'is-invalid': touched.email && errors.email,
                      'is-valid': touched.email && !errors.email
                    }"
                    placeholder="e.g. jaronwang@example.com"
                    autocomplete="email"
                    :aria-invalid="Boolean(touched.email && errors.email)"
                    :aria-describedby="touched.email && errors.email ? 'paymentEmailError' : undefined"
                    v-model="paymentForm.email"
                    required
                    @blur="validateEmail"
                    @input="touched.email && validateEmail()"
                  />
                  <div v-if="touched.email && errors.email" id="paymentEmailError" class="invalid-feedback">
                    {{ errors.email }}
                  </div>
                </div>

                <!-- Card Name -->
                <div class="mb-3">
                  <label for="paymentCardName" class="form-label small fw-medium">
                    Card Name <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="paymentCardName"
                    type="text"
                    class="form-control form-control-sm"
                    :class="{
                      'is-invalid': touched.cardName && errors.cardName,
                      'is-valid': touched.cardName && !errors.cardName
                    }"
                    placeholder="e.g. Jiayue Wang"
                    autocomplete="cc-name"
                    :aria-invalid="Boolean(touched.cardName && errors.cardName)"
                    :aria-describedby="touched.cardName && errors.cardName ? 'paymentCardNameError' : undefined"
                    v-model="paymentForm.cardName"
                    required
                    minlength="2"
                    maxlength="40"
                    @blur="validateCardName"
                    @input="touched.cardName && validateCardName()"
                  />
                  <div v-if="touched.cardName && errors.cardName" id="paymentCardNameError" class="invalid-feedback">
                    {{ errors.cardName }}
                  </div>
                </div>

                <!-- Card Number -->
                <div class="mb-3">
                  <label for="paymentCardNumber" class="form-label small fw-medium">
                    Card Number <span class="text-danger" aria-hidden="true">*</span>
                  </label>
                  <div class="input-group input-group-sm has-validation">
                    <span class="input-group-text bg-white"><i class="bi bi-credit-card-2-front text-muted"></i></span>
                    <input
                      id="paymentCardNumber"
                      type="text"
                      class="form-control form-control-sm"
                      :class="{
                        'is-invalid': touched.cardNumber && errors.cardNumber,
                        'is-valid': touched.cardNumber && !errors.cardNumber
                      }"
                      placeholder="4532 0000 0000 0000"
                      inputmode="numeric"
                      autocomplete="cc-number"
                      :aria-invalid="Boolean(touched.cardNumber && errors.cardNumber)"
                      :aria-describedby="touched.cardNumber && errors.cardNumber ? 'paymentCardNumberError' : undefined"
                      v-model="paymentForm.cardNumber"
                      maxlength="19"
                      required
                      @blur="validateCardNumber"
                      @input="formatCardNumber"
                    />
                    <div v-if="touched.cardNumber && errors.cardNumber" id="paymentCardNumberError" class="invalid-feedback">
                      {{ errors.cardNumber }}
                    </div>
                  </div>
                </div>

                <!-- Expiry Date and CVC -->
                <div class="row g-2 mb-4">
                  <div class="col-6">
                    <label for="paymentExpiryDate" class="form-label small fw-medium">
                      Expiry Date <span class="text-danger" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="paymentExpiryDate"
                      type="text"
                      class="form-control form-control-sm"
                      :class="{
                        'is-invalid': touched.expiryDate && errors.expiryDate,
                        'is-valid': touched.expiryDate && !errors.expiryDate
                      }"
                      placeholder="MM/YY"
                      inputmode="numeric"
                      autocomplete="cc-exp"
                      :aria-invalid="Boolean(touched.expiryDate && errors.expiryDate)"
                      :aria-describedby="touched.expiryDate && errors.expiryDate ? 'paymentExpiryDateError' : undefined"
                      v-model="paymentForm.expiryDate"
                      maxlength="5"
                      required
                      @blur="validateExpiryDate"
                      @input="formatExpiryDate"
                    />
                    <div v-if="touched.expiryDate && errors.expiryDate" id="paymentExpiryDateError" class="invalid-feedback">
                      {{ errors.expiryDate }}
                    </div>
                  </div>

                  <div class="col-6">
                    <label for="paymentCvc" class="form-label small fw-medium">
                      CVC <span class="text-danger" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="paymentCvc"
                      type="password"
                      class="form-control form-control-sm"
                      :class="{
                        'is-invalid': touched.cvc && errors.cvc,
                        'is-valid': touched.cvc && !errors.cvc
                      }"
                      placeholder="CVC"
                      inputmode="numeric"
                      autocomplete="cc-csc"
                      :aria-invalid="Boolean(touched.cvc && errors.cvc)"
                      :aria-describedby="touched.cvc && errors.cvc ? 'paymentCvcError' : undefined"
                      v-model="paymentForm.cvc"
                      maxlength="4"
                      required
                      @blur="validateCvc"
                      @input="touched.cvc && validateCvc()"
                    />
                    <div v-if="touched.cvc && errors.cvc" id="paymentCvcError" class="invalid-feedback">
                      {{ errors.cvc }}
                    </div>
                  </div>
                </div>

                <!-- Submit Button -->
                <button
                  type="submit"
                  class="btn btn-forest-primary w-100 py-2 fw-bold"
                  :disabled="isCheckingOut"
                >
                  <span v-if="isCheckingOut" class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Pay ${{ subtotal }} AUD & Sponsor
                </button>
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
