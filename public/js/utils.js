/**
 * utils.js — Shared utilities used across all authenticated pages.
 * Include this script BEFORE page-specific scripts.
 */

// ── Toast Notifications ─────────────────────────────────────────────────────

const TOAST_ICONS = { success: '✓', error: '✕', info: 'i', warning: '!' };

let _toastTimeout = null;

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  clearTimeout(_toastTimeout);

  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${TOAST_ICONS[type] || '•'}</span>
    <span class="toast__msg">${message}</span>
  `;
  toast.classList.add('is-visible');

  _toastTimeout = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 4000);
}

// ── HTML Escaping ───────────────────────────────────────────────────────────

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Date Formatting ─────────────────────────────────────────────────────────

function formatDate(dateVal) {
  if (!dateVal) return '—';
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return String(dateVal);
  }
}

// ── String Helpers ──────────────────────────────────────────────────────────

function capitalize(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// ── Category → Thumbnail Class Map ──────────────────────────────────────────

const THUMB_CLASS_MAP = {
  electronics: 'item-thumb--phone',
  documents:   'item-thumb--id',
  clothing:    'item-thumb--hoodie',
  accessories: 'item-thumb--bottle',
  other:       'item-thumb--wallet',
};

function getThumbClass(name = '', category = '') {
  // Try category map first
  const catThumb = THUMB_CLASS_MAP[(category || '').toLowerCase()];
  if (catThumb) return catThumb;
  return 'item-thumb--wallet';
}
