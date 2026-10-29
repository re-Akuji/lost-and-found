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

  const toastType = Object.prototype.hasOwnProperty.call(TOAST_ICONS, type)
    ? type
    : 'info';
  const icon = document.createElement('span');
  icon.className = 'toast__icon';
  icon.textContent = TOAST_ICONS[toastType];

  const msg = document.createElement('span');
  msg.className = 'toast__msg';
  msg.textContent = String(message ?? '');

  toast.className = `toast toast--${toastType}`;
  toast.replaceChildren(icon, msg);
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
