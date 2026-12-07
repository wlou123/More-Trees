<script setup>
import { computed, reactive, ref } from 'vue'
import { useAuth } from '../../composables/useAuth'
import VolunteerRecipientSelector from './VolunteerRecipientSelector.vue'

const { usersList, isAuthReady, sendEmail } = useAuth()

const maximumAttachmentBytes = 5 * 1024 * 1024
const maximumRecipients = 50
const allowedAttachmentTypes = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/jpeg',
  'image/png'
]

const form = reactive({
  recipientIds: [],
  subject: '',
  message: '',
  attachment: null
})

const errors = reactive({
  recipients: '',
  subject: '',
  message: '',
  attachment: ''
})

const attachmentInput = ref(null)
const isSending = ref(false)
const feedback = ref({ message: '', type: 'success' })

const attachmentSummary = computed(() => {
  if (!form.attachment) return ''
  return `${form.attachment.name} (${formatFileSize(form.attachment.size)})`
})

const selectedRecipientCount = computed(() => form.recipientIds.length)
const sendButtonLabel = computed(() => {
  if (isSending.value) return 'Sending Email...'
  if (selectedRecipientCount.value === 0) return 'Select Volunteers to Send Email'
  if (selectedRecipientCount.value === 1) return 'Send Email to 1 Volunteer'
  return `Send Bulk Email to ${selectedRecipientCount.value} Volunteers`
})

const formatFileSize = bytes => {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const validateRecipients = () => {
  if (form.recipientIds.length === 0) {
    errors.recipients = 'Select at least one registered volunteer.'
  } else if (form.recipientIds.length > maximumRecipients) {
    errors.recipients = `Select no more than ${maximumRecipients} volunteers.`
  } else {
    errors.recipients = ''
  }
  return !errors.recipients
}

const validateSubject = () => {
  const subjectLength = form.subject.trim().length
  errors.subject = subjectLength > 0 && subjectLength <= 150
    ? ''
    : 'Enter a subject between 1 and 150 characters.'
  return !errors.subject
}

const validateMessage = () => {
  const messageLength = form.message.trim().length
  errors.message = messageLength > 0 && messageLength <= 5000
    ? ''
    : 'Enter a message between 1 and 5,000 characters.'
  return !errors.message
}

const validateAttachment = () => {
  if (!form.attachment) {
    errors.attachment = 'Select an attachment.'
  } else if (!allowedAttachmentTypes.includes(form.attachment.type)) {
    errors.attachment = 'Select a PDF, DOCX, JPG, or PNG file.'
  } else if (form.attachment.size > maximumAttachmentBytes) {
    errors.attachment = 'The attachment must be 5 MB or smaller.'
  } else if (!form.attachment.size) {
    errors.attachment = 'The attachment cannot be empty.'
  } else {
    errors.attachment = ''
  }

  return !errors.attachment
}

const validateForm = () => {
  return [
    validateRecipients(),
    validateSubject(),
    validateMessage(),
    validateAttachment()
  ].every(Boolean)
}

const handleAttachmentChange = event => {
  form.attachment = event.target.files?.[0] || null
  validateAttachment()
}

const readFileAsBase64 = file => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '')
    reader.onerror = () => reject(new Error('Unable to read the selected attachment.'))
    reader.readAsDataURL(file)
  })
}

const resetForm = () => {
  form.recipientIds = []
  form.subject = ''
  form.message = ''
  form.attachment = null
  if (attachmentInput.value) attachmentInput.value.value = ''
}

const handleSubmit = async () => {
  feedback.value.message = ''
  if (!validateForm()) return

  if (
    selectedRecipientCount.value > 1 &&
    !confirm(
      `Send this email and attachment to ${selectedRecipientCount.value} registered volunteers?`
    )
  ) {
    return
  }

  isSending.value = true

  try {
    const content = await readFileAsBase64(form.attachment)
    const result = await sendEmail({
      recipientIds: [...form.recipientIds],
      subject: form.subject.trim(),
      message: form.message.trim(),
      attachment: {
        name: form.attachment.name,
        type: form.attachment.type,
        content
      }
    })

    feedback.value = {
      message: result.message,
      type: result.success ? 'success' : 'danger'
    }

    if (result.success) resetForm()
  } catch (error) {
    feedback.value = {
      message: error.message || 'Unable to prepare the selected attachment.',
      type: 'danger'
    }
  } finally {
    isSending.value = false
  }
}
</script>

<template>
  <div class="clean-card shadow-sm p-4 mb-4">
    <div class="d-flex align-items-start gap-3 mb-4 pb-3 border-bottom">
      <div class="email-icon rounded-circle d-flex align-items-center justify-content-center flex-shrink-0">
        <i class="bi bi-envelope-paper fs-4" aria-hidden="true"></i>
      </div>
      <div>
        <h2 class="h4 fw-bold text-success-dark mb-1">Email Centre</h2>
        <p class="text-muted small mb-0">
          Send a secure email with an attachment from the More Trees administration account.
        </p>
      </div>
    </div>

    <div
      v-if="feedback.message"
      class="alert border-0 shadow-sm"
      :class="feedback.type === 'success' ? 'alert-success' : 'alert-danger'"
      role="status"
      aria-live="polite"
    >
      <i
        class="bi me-2"
        :class="feedback.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'"
      ></i>
      {{ feedback.message }}
    </div>

    <form novalidate @submit.prevent="handleSubmit">
      <div class="row g-4">
        <div class="col-12">
          <div class="mb-3">
            <label class="form-label fw-semibold">
              Registered Volunteer Recipients
              <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <VolunteerRecipientSelector
              v-model="form.recipientIds"
              :users="usersList"
              :is-loading="!isAuthReady"
              :disabled="isSending"
              :maximum-recipients="maximumRecipients"
              :error-message="errors.recipients"
              @update:model-value="errors.recipients = ''"
            />
            <div id="emailRecipientHelp" class="form-text">
              Select one or more registered volunteer accounts. Email addresses cannot be entered manually.
            </div>
            <div v-if="errors.recipients" id="emailRecipientError" class="invalid-feedback d-block">
              {{ errors.recipients }}
            </div>
          </div>

          <div class="mb-3">
            <label for="emailSubject" class="form-label fw-semibold">
              Subject <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="emailSubject"
              v-model="form.subject"
              type="text"
              class="form-control"
              :class="{ 'is-invalid': errors.subject }"
              :aria-invalid="Boolean(errors.subject)"
              aria-describedby="emailSubjectHelp emailSubjectError"
              maxlength="150"
              placeholder="Email subject"
              required
              @blur="validateSubject"
            />
            <div id="emailSubjectHelp" class="form-text text-end">
              {{ form.subject.length }}/150
            </div>
            <div id="emailSubjectError" class="invalid-feedback">{{ errors.subject }}</div>
          </div>

          <div class="mb-3">
            <label for="emailMessage" class="form-label fw-semibold">
              Message <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <textarea
              id="emailMessage"
              v-model="form.message"
              class="form-control"
              :class="{ 'is-invalid': errors.message }"
              :aria-invalid="Boolean(errors.message)"
              aria-describedby="emailMessageHelp emailMessageError"
              maxlength="5000"
              rows="7"
              placeholder="Write your message here..."
              required
              @blur="validateMessage"
            ></textarea>
            <div id="emailMessageHelp" class="form-text text-end">
              {{ form.message.length }}/5,000
            </div>
            <div id="emailMessageError" class="invalid-feedback">{{ errors.message }}</div>
          </div>

          <div class="mb-4">
            <label for="emailAttachment" class="form-label fw-semibold">
              Attachment <span class="text-danger" aria-hidden="true">*</span>
            </label>
            <input
              id="emailAttachment"
              ref="attachmentInput"
              type="file"
              class="form-control"
              :class="{ 'is-invalid': errors.attachment }"
              :aria-invalid="Boolean(errors.attachment)"
              aria-describedby="emailAttachmentHelp emailAttachmentError"
              accept=".pdf,.docx,.jpg,.jpeg,.png"
              required
              @change="handleAttachmentChange"
            />
            <div id="emailAttachmentHelp" class="form-text">
              PDF, DOCX, JPG, or PNG. Maximum file size: 5 MB.
              <span v-if="attachmentSummary" class="d-block text-success fw-semibold mt-1">
                <i class="bi bi-paperclip me-1"></i>{{ attachmentSummary }}
              </span>
            </div>
            <div id="emailAttachmentError" class="invalid-feedback">{{ errors.attachment }}</div>
          </div>

          <button
            type="submit"
            class="btn btn-success px-4"
            :disabled="isSending || !isAuthReady || selectedRecipientCount === 0"
          >
            <span
              v-if="isSending"
              class="spinner-border spinner-border-sm me-2"
              aria-hidden="true"
            ></span>
            <i v-else class="bi bi-send me-2"></i>
            {{ sendButtonLabel }}
          </button>
        </div>

      </div>
    </form>
  </div>
</template>

<style scoped>
.text-success-dark {
  color: var(--color-primary-dark);
}

.email-icon {
  width: 48px;
  height: 48px;
  color: var(--color-primary-dark);
  background-color: var(--color-mint-light);
}

</style>
