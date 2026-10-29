/* report-item.js — full form validation + submit to /api/reports */
/* Depends on: utils.js (showToast) */

const form       = document.getElementById('report-form');
const emailField = form.querySelector('[name="email"]');

const typeInputs = form.querySelectorAll('[name="type"]');
const itemNameField = form.querySelector('[name="name"]');
const locationField = form.querySelector('[name="location"]');
const dateField = form.querySelector('[name="date"]');
const pageTitle = document.querySelector('#report .greetings h1');
const pageIntro = document.querySelector('#report .greetings p');
const locationLabel = locationField.closest('.field').querySelector('span');
const dateLabel = dateField.closest('.field').querySelector('span');

const requestedType = new URLSearchParams(window.location.search).get('type');
if (requestedType === 'lost' || requestedType === 'found') {
  typeInputs.forEach((input) => {
    input.checked = input.value === requestedType;
  });
}

function updateReportTypeCopy() {
  const isFound = form.querySelector('[name="type"]:checked').value === 'found';
  document.title = `${isFound ? 'Report a Found Item' : 'Report a Lost Item'} — Lost & Found Board`;
  pageTitle.textContent = isFound ? 'Report a Found Item' : 'Report a Lost Item';
  pageIntro.textContent = isFound
    ? 'Share the details so the item can be returned to its owner.'
    : 'Share the details so the community can help you find it.';
  locationLabel.textContent = isFound ? 'Found at' : 'Last seen location';
  dateLabel.textContent = isFound ? 'Date found' : 'Date lost';
  itemNameField.placeholder = isFound
    ? 'e.g. Black Wallet found near the library'
    : 'e.g. Black Wallet';
}

typeInputs.forEach((input) => input.addEventListener('change', updateReportTypeCopy));
updateReportTypeCopy();

// ── Pre-fill email from current session user ──────────────────────────────────
document.addEventListener('user:loaded', (e) => {
  if (emailField && e.detail.email) {
    emailField.value = e.detail.email;
  }
});

if (window.currentUser && emailField && window.currentUser.email) {
  emailField.value = window.currentUser.email;
}

// ── Field validation helpers ──────────────────────────────────────────────────

function getFieldWrapper(input) {
  return input.closest('.field');
}

function getErrorEl(input) {
  // look for a sibling .field-error
  const wrapper = getFieldWrapper(input);
  return wrapper ? wrapper.querySelector('.field-error') : null;
}

function showFieldError(input, message) {
  input.classList.add('is-invalid');
  input.classList.remove('is-valid');

  const wrapper = getFieldWrapper(input);
  if (wrapper) {
    // shake
    wrapper.classList.remove('field--shake');
    void wrapper.offsetWidth;
    wrapper.classList.add('field--shake');
    // clear shake class after animation
    wrapper.addEventListener('animationend', () => wrapper.classList.remove('field--shake'), { once: true });
  }

  const errEl = getErrorEl(input);
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.add('is-visible');
  }
}

function clearFieldError(input) {
  input.classList.remove('is-invalid', 'is-valid');
  const errEl = getErrorEl(input);
  if (errEl) {
    errEl.textContent = '';
    errEl.classList.remove('is-visible');
  }
}

function markFieldValid(input) {
  input.classList.remove('is-invalid');
  input.classList.add('is-valid');
  const errEl = getErrorEl(input);
  if (errEl) {
    errEl.textContent = '';
    errEl.classList.remove('is-visible');
  }
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPhone(phone) {
  // accepts empty, or 7-15 digit formats (with spaces, dashes, +)
  return !phone || /^[+\d][\d\s\-().]{6,14}$/.test(phone.trim());
}

// ── Inject error hint elements into each .field ───────────────────────────────

function injectErrorHints() {
  form.querySelectorAll('.field').forEach(fieldEl => {
    if (fieldEl.querySelector('.field-error')) return; // already exists
    const hint = document.createElement('span');
    hint.className = 'field-error';
    hint.setAttribute('role', 'alert');
    fieldEl.appendChild(hint);
  });
}

// ── Description character counter ─────────────────────────────────────────────

function injectCharCounter() {
  const desc    = form.querySelector('[name="description"]');
  const MAX     = 500;
  const NEAR    = 400;
  if (!desc) return;

  const counter = document.createElement('span');
  counter.className = 'field-counter';
  counter.textContent = `0 / ${MAX}`;
  desc.closest('.field').appendChild(counter);

  desc.setAttribute('maxlength', MAX);

  desc.addEventListener('input', () => {
    const len = desc.value.length;
    counter.textContent = `${len} / ${MAX}`;
    counter.classList.toggle('is-near', len >= NEAR && len < MAX);
    counter.classList.toggle('is-over', len >= MAX);
  });
}

// ── Inject success/error banner at top of form ────────────────────────────────

function injectFormBanner() {
  const successBanner = document.createElement('div');
  successBanner.className = 'form-success-banner';
  successBanner.id = 'form-success-banner';
  successBanner.setAttribute('role', 'status');
  successBanner.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M20 6L9 17l-5-5"/>
    </svg>
    <span id="form-success-text"></span>
  `;

  const errorBanner = document.createElement('div');
  errorBanner.className = 'form-error-banner';
  errorBanner.id = 'form-error-banner';
  errorBanner.setAttribute('role', 'alert');
  errorBanner.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>
    </svg>
    <span id="form-error-text"></span>
  `;

  // Insert before the form-grid
  const grid = form.querySelector('.form-grid');
  if (grid) {
    form.insertBefore(errorBanner, grid);
    form.insertBefore(successBanner, grid);
  }
}

function showFormBanner(type, message) {
  const successBanner = document.getElementById('form-success-banner');
  const errorBanner   = document.getElementById('form-error-banner');
  if (type === 'success' && successBanner) {
    document.getElementById('form-success-text').textContent = message;
    successBanner.classList.add('is-visible');
    if (errorBanner) errorBanner.classList.remove('is-visible');
  } else if (type === 'error' && errorBanner) {
    document.getElementById('form-error-text').textContent = message;
    errorBanner.classList.add('is-visible');
    if (successBanner) successBanner.classList.remove('is-visible');
  }
}

function clearFormBanners() {
  document.getElementById('form-success-banner')?.classList.remove('is-visible');
  document.getElementById('form-error-banner')?.classList.remove('is-visible');
}

// ── Validate all fields, return true if valid ─────────────────────────────────

function validateForm(formData) {
  let valid = true;

  const name     = form.querySelector('[name="name"]');
  const category = form.querySelector('[name="category"]');
  const desc     = form.querySelector('[name="description"]');
  const location = form.querySelector('[name="location"]');
  const date     = form.querySelector('[name="date"]');
  const email    = form.querySelector('[name="email"]');
  const phone    = form.querySelector('[name="phone"]');

  // Name
  if (!formData.get('name')?.trim()) {
    showFieldError(name, 'Item name is required.');
    valid = false;
  } else if (formData.get('name').trim().length < 2) {
    showFieldError(name, 'Item name must be at least 2 characters.');
    valid = false;
  } else {
    markFieldValid(name);
  }

  // Category
  if (!formData.get('category')) {
    showFieldError(category, 'Please select a category.');
    valid = false;
  } else {
    markFieldValid(category);
  }

  // Description
  const descVal = formData.get('description')?.trim();
  if (!descVal) {
    showFieldError(desc, 'Description is required.');
    valid = false;
  } else if (descVal.length < 10) {
    showFieldError(desc, 'Please provide at least 10 characters of description.');
    valid = false;
  } else {
    markFieldValid(desc);
  }

  // Location
  if (!formData.get('location')?.trim()) {
    showFieldError(location, 'Location is required.');
    valid = false;
  } else if (formData.get('location').trim().length < 3) {
    showFieldError(location, 'Please be more specific about the location.');
    valid = false;
  } else {
    markFieldValid(location);
  }

  // Date
  const dateVal = formData.get('date');
  if (!dateVal) {
    showFieldError(date, 'Date is required.');
    valid = false;
  } else {
    const selectedDate = new Date(dateVal);
    const today        = new Date();
    today.setHours(23,59,59,999);
    if (selectedDate > today) {
      showFieldError(date, 'Date cannot be in the future.');
      valid = false;
    } else {
      markFieldValid(date);
    }
  }

  // Email
  const emailVal = formData.get('email')?.trim();
  if (!emailVal) {
    showFieldError(email, 'Contact email is required.');
    valid = false;
  } else if (!isValidEmail(emailVal)) {
    showFieldError(email, 'Please enter a valid email address.');
    valid = false;
  } else {
    markFieldValid(email);
  }

  // Phone (optional, but validate format if provided)
  const phoneVal = formData.get('phone')?.trim();
  if (phoneVal && !isValidPhone(phoneVal)) {
    showFieldError(phone, 'Please enter a valid phone number (e.g. 09XX XXX XXXX).');
    valid = false;
  } else if (phoneVal) {
    markFieldValid(phone);
  }

  return valid;
}

// ── Real-time: clear errors on change ────────────────────────────────────────

function attachRealTimeValidation() {
  form.querySelectorAll('input, select, textarea').forEach(el => {
    el.addEventListener('input',  () => { clearFieldError(el); clearFormBanners(); });
    el.addEventListener('change', () => { clearFieldError(el); clearFormBanners(); });
  });
}

// ── Initialise ────────────────────────────────────────────────────────────────

injectErrorHints();
injectCharCounter();
injectFormBanner();
attachRealTimeValidation();

// Set today as max date
const dateInput = form.querySelector('[name="date"]');
if (dateInput) {
  const today = new Date().toISOString().split('T')[0];
  dateInput.setAttribute('max', today);
}

// ── Form submit ───────────────────────────────────────────────────────────────

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFormBanners();

  const formData = new FormData(form);

  // Client-side validation first
  if (!validateForm(formData)) {
    showFormBanner('error', 'Please fix the errors below before submitting.');
    // Scroll to first error
    const firstError = form.querySelector('.is-invalid');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  const submitBtn = form.querySelector('[type="submit"]');
  submitBtn.disabled    = true;
  submitBtn.textContent = 'Submitting…';

  const report = {
    type:        formData.get('type'),
    name:        formData.get('name').trim(),
    category:    formData.get('category'),
    description: formData.get('description').trim(),
    location:    formData.get('location').trim(),
    date:        formData.get('date'),
    email:       formData.get('email').trim(),
    phone:       formData.get('phone')?.trim() || null,
  };

  try {
    const response = await fetch('/api/reports', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(report),
    });

    const data = await response.json();

    if (response.ok) {
      showToast('✓ Report submitted successfully!', 'success');
      showFormBanner('success', 'Your report was submitted! Redirecting to My Reports…');

      form.reset();
      // Re-apply email after reset
      if (window.currentUser && emailField) {
        emailField.value = window.currentUser.email;
      }
      // Reset all valid/invalid states
      form.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
        el.classList.remove('is-valid', 'is-invalid');
      });

      setTimeout(() => { window.location.href = '/reports'; }, 1800);

    } else {
      // Server returned validation errors
      const message = data.message || 'Failed to submit report.';
      showToast(message, 'error');
      showFormBanner('error', message);

      // If server returns field-level errors, apply them
      if (data.errors && Array.isArray(data.errors)) {
        data.errors.forEach(({ field, message: msg }) => {
          const el = form.querySelector(`[name="${field}"]`);
          if (el) showFieldError(el, msg);
        });
      }
    }

  } catch (error) {
    showToast('Network error. Is the server running?', 'error');
    showFormBanner('error', 'Could not reach the server. Please check your connection.');
    console.error('Fetch error:', error);
  } finally {
    submitBtn.disabled    = false;
    submitBtn.textContent = 'Submit Report';
  }
});
