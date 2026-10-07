/* auth.js — client-side validation + server communication for login & signup */

// ── Shared helpers ────────────────────────────────────────────────────────────

function showFieldError(inputEl, errorEl, message) {
  inputEl.classList.add('is-invalid');
  inputEl.classList.remove('is-valid');
  errorEl.textContent = message;
  errorEl.classList.add('is-visible');

  // Shake animation (re-trigger)
  inputEl.classList.remove('shake');
  void inputEl.offsetWidth; // reflow
  inputEl.classList.add('shake');
}

function clearFieldError(inputEl, errorEl) {
  inputEl.classList.remove('is-invalid', 'shake');
  errorEl.textContent = '';
  errorEl.classList.remove('is-visible');
}

function markFieldValid(inputEl) {
  inputEl.classList.remove('is-invalid', 'shake');
  inputEl.classList.add('is-valid');
}

function showGlobalError(msgEl, message) {
  msgEl.textContent = message;
  msgEl.classList.add('is-visible');
}

function clearGlobalError(msgEl) {
  msgEl.textContent = '';
  msgEl.classList.remove('is-visible');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// ── Password strength meter ───────────────────────────────────────────────────

function getPasswordStrength(pw) {
  let score = 0;
  if (pw.length >= 8)  score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score; // 0-5
}

function updateStrengthMeter(pw) {
  const strengthEl  = document.getElementById('pw-strength');
  const barEl       = document.getElementById('pw-strength-bar');
  const labelEl     = document.getElementById('pw-strength-label');
  if (!strengthEl || !barEl || !labelEl) return;

  if (!pw) {
    strengthEl.classList.remove('is-visible');
    labelEl.textContent = '';
    return;
  }

  strengthEl.classList.add('is-visible');
  const score = getPasswordStrength(pw);
  const pct   = (score / 5) * 100;
  const colors = ['#dc2626', '#ea580c', '#d97706', '#16a34a', '#15803d'];
  const labels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

  barEl.style.width      = `${pct}%`;
  barEl.style.background = colors[Math.max(0, score - 1)] || colors[0];
  labelEl.textContent    = `Password strength: ${labels[Math.max(0, score - 1)] || 'Very weak'}`;
  labelEl.style.color    = colors[Math.max(0, score - 1)] || colors[0];
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  const emailInput  = document.getElementById('email');
  const pwInput     = document.getElementById('password');
  const emailErr    = document.getElementById('email-error');
  const pwErr       = document.getElementById('password-error');
  const globalErr   = document.getElementById('error-msg');
  const submitBtn   = document.getElementById('login-btn');

  // Show signup-success banner if redirected after signup
  const params = new URLSearchParams(window.location.search);
  if (params.get('registered') === '1') {
    const banner = document.getElementById('signup-success');
    if (banner) banner.classList.add('is-visible');
  }

  // Real-time: clear error on input
  emailInput.addEventListener('input', () => {
    clearFieldError(emailInput, emailErr);
    clearGlobalError(globalErr);
  });
  pwInput.addEventListener('input', () => {
    clearFieldError(pwInput, pwErr);
    clearGlobalError(globalErr);
  });

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearGlobalError(globalErr);

    const email    = emailInput.value.trim();
    const password = pwInput.value;
    let valid = true;

    // — Client-side validation —
    if (!email) {
      showFieldError(emailInput, emailErr, 'Email is required.');
      valid = false;
    } else if (!isValidEmail(email)) {
      showFieldError(emailInput, emailErr, 'Please enter a valid email address.');
      valid = false;
    } else {
      markFieldValid(emailInput);
    }

    if (!password) {
      showFieldError(pwInput, pwErr, 'Password is required.');
      valid = false;
    } else {
      markFieldValid(pwInput);
    }

    if (!valid) return;

    // — Submit —
    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in…';

    try {
      const res  = await fetch('/api/auth/login', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        submitBtn.textContent = '✓ Success! Redirecting…';
        window.location.href  = '/';
      } else {
        // Server-side error (e.g. wrong credentials)
        showGlobalError(globalErr, data.message || 'Login failed. Please try again.');

        // Shake both inputs to signal wrong credentials
        [emailInput, pwInput].forEach(el => {
          el.classList.add('is-invalid');
          el.classList.remove('shake');
          void el.offsetWidth;
          el.classList.add('shake');
        });

        submitBtn.disabled    = false;
        submitBtn.textContent = 'Login';
      }
    } catch (err) {
      showGlobalError(globalErr, 'Network error — is the server running?');
      submitBtn.disabled    = false;
      submitBtn.textContent = 'Login';
    }
  });
}

// ── SIGNUP ────────────────────────────────────────────────────────────────────

const signupForm = document.getElementById('signupForm');
if (signupForm) {
  const nameInput  = document.getElementById('name');
  const emailInput = document.getElementById('email');
  const pwInput    = document.getElementById('password');
  const nameErr    = document.getElementById('name-error');
  const emailErr   = document.getElementById('email-error');
  const pwErr      = document.getElementById('password-error');
  const globalErr  = document.getElementById('error-msg');
  const submitBtn  = document.getElementById('signup-btn');

  // Real-time: clear errors on input
  nameInput.addEventListener('input', () => clearFieldError(nameInput, nameErr));
  emailInput.addEventListener('input', () => {
    clearFieldError(emailInput, emailErr);
    clearGlobalError(globalErr);
  });
  pwInput.addEventListener('input', () => {
    clearFieldError(pwInput, pwErr);
    clearGlobalError(globalErr);
    updateStrengthMeter(pwInput.value);
  });

  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearGlobalError(globalErr);

    const name     = nameInput.value.trim();
    const email    = emailInput.value.trim();
    const password = pwInput.value;
    let valid = true;

    // — Client-side validation —
    if (!name) {
      showFieldError(nameInput, nameErr, 'Full name is required.');
      valid = false;
    } else if (name.length < 2) {
      showFieldError(nameInput, nameErr, 'Name must be at least 2 characters.');
      valid = false;
    } else {
      markFieldValid(nameInput);
    }

    if (!email) {
      showFieldError(emailInput, emailErr, 'Email is required.');
      valid = false;
    } else if (!isValidEmail(email)) {
      showFieldError(emailInput, emailErr, 'Please enter a valid email address.');
      valid = false;
    } else {
      markFieldValid(emailInput);
    }

    if (!password) {
      showFieldError(pwInput, pwErr, 'Password is required.');
      valid = false;
    } else if (password.length < 8) {
      showFieldError(pwInput, pwErr, 'Password must be at least 8 characters.');
      valid = false;
    } else if (getPasswordStrength(password) < 2) {
      showFieldError(pwInput, pwErr, 'Password is too weak. Try adding numbers or symbols.');
      valid = false;
    } else {
      markFieldValid(pwInput);
    }

    if (!valid) return;

    // — Submit —
    submitBtn.disabled    = true;
    submitBtn.textContent = 'Creating account…';

    try {
      const res  = await fetch('/api/auth/signup', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        submitBtn.textContent = '✓ Account created!';
        // Redirect to login with a success flag
        setTimeout(() => {
          window.location.href = '/login.html?registered=1';
        }, 900);
      } else {
        // Handle specific server errors
        if (data.message && data.message.toLowerCase().includes('email')) {
          showFieldError(emailInput, emailErr, data.message);
        } else {
          showGlobalError(globalErr, data.message || 'Sign-up failed. Please try again.');
        }
        submitBtn.disabled    = false;
        submitBtn.textContent = 'Sign Up';
      }
    } catch (err) {
      showGlobalError(globalErr, 'Network error — is the server running?');
      submitBtn.disabled    = false;
      submitBtn.textContent = 'Sign Up';
    }
  });
}

// ── LOGOUT ────────────────────────────────────────────────────────────────────

/**
 * Log the current user out.
 * Calls POST /api/auth/logout, then redirects to the login page.
 * Safe to call from any page — shows brief visual feedback on the trigger element.
 *
 * @param {HTMLElement|null} triggerEl  Optional button that triggered the logout
 *                                      (used to show loading state).
 */
async function logout(triggerEl = null) {
  if (triggerEl) {
    triggerEl.disabled   = true;
    triggerEl.textContent = 'Signing out…';
  }

  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch (err) {
    // Even on network error, clear local state and redirect
    console.warn('Logout request failed (continuing anyway):', err);
  } finally {
    window.location.href = '/login.html';
  }
}

// Expose globally so inline onclick handlers and other scripts can use it
window.logout = logout;