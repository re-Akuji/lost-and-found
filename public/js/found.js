/* found.js — fetches found items from the API and renders them dynamically */

const foundFilter  = document.getElementById('found-filter');
const foundGrid    = document.getElementById('found-grid');
const foundEmpty   = document.getElementById('found-empty');

// ── Category icon mapping ───────────────────────────────────────────────────
const thumbClass = {
  electronics: 'item-thumb--phone',
  documents:   'item-thumb--id',
  clothing:    'item-thumb--hoodie',
  accessories: 'item-thumb--bottle',
  other:       'item-thumb--wallet',
};

// ── Date formatter ──────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Build a card element from a report row ──────────────────────────────────
function buildCard(report) {
  const article = document.createElement('article');
  article.className = 'found-card';
  article.dataset.name     = (report.name || '').toLowerCase();
  article.dataset.category = (report.category || '').toLowerCase();

  const thumb = thumbClass[report.category] || 'item-thumb--wallet';

  article.innerHTML = `
    <span class="item-thumb ${thumb} found-card__thumb"></span>
    <span class="badge badge--found">Found</span>
    <h3>${escHtml(report.name)}</h3>
    <p>${escHtml(report.description || '')}</p>
    <div class="found-card__meta">
      <span>${escHtml(report.location)}</span>
      <span>${formatDate(report.date)}</span>
    </div>
    <button class="report-btn" type="button" data-claim="${escHtml(report.name)}" data-id="${report.id}">
      Claim Item
    </button>
  `;

  // Claim button handler
  article.querySelector('[data-claim]').addEventListener('click', () => {
    showToast(`Claim request noted for "${report.name}". Contact: ${report.email || 'finder'}`);
  });

  return article;
}

// ── Simple HTML escaper ─────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Toast helper ─────────────────────────────────────────────────────────────
const TOAST_ICONS = { success: '✓', error: '✕', info: 'i', warning: '!' };

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${TOAST_ICONS[type] || '•'}</span>
    <span class="toast__msg">${message}</span>
  `;
  toast.classList.add('is-visible');

  clearTimeout(toast._hideTimer);
  toast._hideTimer = setTimeout(() => toast.classList.remove('is-visible'), 4000);
}


// ── All fetched reports (cached for client-side filtering) ──────────────────
let allReports = [];

// ── Fetch & render ──────────────────────────────────────────────────────────
async function loadFoundItems() {
  foundGrid.innerHTML = '<p style="color:var(--muted);padding:1rem;">Loading…</p>';
  foundEmpty.hidden = true;

  try {
    const res = await fetch('/api/reports/found');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    allReports = await res.json();
  } catch (err) {
    console.error('Failed to load found items:', err);
    foundGrid.innerHTML = '<p style="color:var(--muted);padding:1rem;">Could not load items. Please refresh.</p>';
    return;
  }

  renderFiltered();
}

// ── Client-side filter ──────────────────────────────────────────────────────
function renderFiltered() {
  const searchText       = (foundFilter.querySelector('[name="found-q"]').value || '').toLowerCase();
  const selectedCategory = foundFilter.querySelector('[name="found-category"]').value;

  const filtered = allReports.filter(r => {
    const matchesSearch   = r.name.toLowerCase().includes(searchText) ||
                            (r.description || '').toLowerCase().includes(searchText);
    const matchesCategory = !selectedCategory || r.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  foundGrid.innerHTML = '';

  if (filtered.length === 0) {
    foundEmpty.hidden = false;
    return;
  }
  foundEmpty.hidden = true;

  filtered.forEach(report => foundGrid.appendChild(buildCard(report)));
}

// ── Event listeners ─────────────────────────────────────────────────────────
foundFilter.addEventListener('input', renderFiltered);
foundFilter.addEventListener('submit', (e) => {
  e.preventDefault();
  renderFiltered();
});

// ── Init ────────────────────────────────────────────────────────────────────
loadFoundItems();
