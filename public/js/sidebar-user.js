/**
 * sidebar-user.js
 * Fetches the current session user, updates sidebar elements,
 * and wires up the click-toggle logout dropdown.
 * Include this on every authenticated page.
 */
(async function loadSidebarUser() {
  try {
    const res = await fetch('/api/auth/me');
    if (!res.ok) return; // Not logged in — server middleware will redirect

    const user = await res.json();

    // Avatar initial
    document.querySelectorAll('.avatar').forEach(el => {
      el.textContent = (user.name || 'U').charAt(0).toUpperCase();
    });

    // Name
    document.querySelectorAll('.user-meta strong').forEach(el => {
      el.textContent = user.name || 'User';
    });

    // Email
    document.querySelectorAll('.user-meta span').forEach(el => {
      el.textContent = user.email || '';
    });

    // Store globally for other scripts to use
    window.currentUser = user;

    // Dispatch event so other scripts can react
    document.dispatchEvent(new CustomEvent('user:loaded', { detail: user }));

  } catch (err) {
    console.error('Could not load user info:', err);
  }
})();

// ── Logout dropdown (click-toggle) ────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const sidebarUser = document.querySelector('.sidebar-user');
  const toggleBtn   = document.querySelector('.user-menu');
  if (!sidebarUser || !toggleBtn) return;

  // Build the dropdown element
  const dropdown = document.createElement('div');
  dropdown.id        = 'user-dropdown';
  dropdown.className = 'user-dropdown';
  dropdown.setAttribute('role', 'menu');
  dropdown.setAttribute('aria-label', 'Account options');

  dropdown.innerHTML = `
    <button
      id="logout-btn"
      class="user-dropdown__item user-dropdown__item--danger"
      type="button"
      role="menuitem"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"/>
      </svg>
      Logout
    </button>
  `;

  sidebarUser.appendChild(dropdown);

  // ── Toggle on arrow click ───────────────────────────────────────────────────
  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebarUser.classList.toggle('is-open');
  });

  // ── Close when clicking anywhere else ───────────────────────────────────────
  document.addEventListener('click', (e) => {
    // If the click is outside the entire sidebar-user area, close the dropdown
    if (!sidebarUser.contains(e.target)) {
      sidebarUser.classList.remove('is-open');
    }
  });

  // ── Logout click handler ────────────────────────────────────────────────────
  dropdown.querySelector('#logout-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    // Use the global logout() from auth.js if loaded, otherwise fall back
    if (typeof window.logout === 'function') {
      await window.logout(btn);
    } else {
      btn.disabled     = true;
      btn.textContent  = 'Signing out…';
      try {
        await fetch('/api/auth/logout', { method: 'POST' });
      } finally {
        window.location.href = '/login.html';
      }
    }
  });
});
