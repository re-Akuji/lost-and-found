/* reports.js — fetches the current user's reports and renders them */

const tabs          = document.querySelectorAll('.tab');           // fixed: querySelectorAll
const reportsTbody  = document.getElementById('my-reports-body');
const reportsCount  = document.getElementById('my-reports-count');
const reportsSubtitle = document.getElementById('reports-subtitle');

// Update subtitle when user info loads
document.addEventListener('user:loaded', (e) => {
  if (reportsSubtitle && e.detail.name) {
    reportsSubtitle.textContent = `Track the items you reported as ${e.detail.name}.`;
  }
});

// ── Date formatter ──────────────────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── HTML escaper ────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Toast ───────────────────────────────────────────────────────────────────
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

// ── Thumb class mapping ──────────────────────────────────────────────────────
const thumbClass = {
  electronics: 'item-thumb--phone',
  documents:   'item-thumb--id',
  clothing:    'item-thumb--hoodie',
  accessories: 'item-thumb--bottle',
  other:       'item-thumb--wallet',
};

// ── Build a table row for a report ─────────────────────────────────────────
function buildRow(report) {
  const tr = document.createElement('tr');
  tr.dataset.type   = report.type;
  tr.dataset.status = report.status;

  const thumb = thumbClass[report.category] || 'item-thumb--wallet';

  const typeBadgeClass   = report.type === 'lost' ? 'badge--lost' : 'badge--found';
  const statusBadgeClass =
    report.status === 'resolved' ? 'badge--resolved' :
    report.status === 'claimed'  ? 'badge--resolved' :
    'badge--open';

  tr.innerHTML = `
    <td>
      <div class="item-cell">
        <span class="item-thumb ${thumb}"></span>
        <div>
          <strong>${escHtml(report.name)}</strong>
          <span>${escHtml(report.description || '')}</span>
        </div>
      </div>
    </td>
    <td><span class="badge ${typeBadgeClass}">${escHtml(report.type)}</span></td>
    <td><span class="badge ${statusBadgeClass}">${escHtml(report.status)}</span></td>
    <td>${formatDate(report.date)}</td>
    <td>${escHtml(report.location)}</td>
    <td>
      <button class="row-menu" type="button" aria-label="Row actions" data-id="${report.id}" data-status="${escHtml(report.status)}">
        ⋯
      </button>
    </td>
  `;

  // Row menu: mark resolved / delete
  tr.querySelector('.row-menu').addEventListener('click', () => openRowMenu(report, tr));

  return tr;
}

// ── Simple inline action menu ───────────────────────────────────────────────
function openRowMenu(report, tr) {
  // Remove any existing menus
  document.querySelectorAll('.row-action-menu').forEach(m => m.remove());

  const menu = document.createElement('div');
  menu.className = 'row-action-menu';
  menu.style.cssText = 'position:fixed;background:var(--surface,#1e1e2e);border:1px solid var(--border,#333);border-radius:8px;padding:6px;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.4);min-width:160px;';

  const items = [];

  if (report.status !== 'resolved') {
    items.push({ label: '✓ Mark Resolved', action: () => updateStatus(report.id, 'resolved', tr) });
  }
  if (report.status !== 'claimed' && report.type === 'found') {
    items.push({ label: '🤝 Mark Claimed',  action: () => updateStatus(report.id, 'claimed',  tr) });
  }
  items.push({ label: '🗑 Delete',          action: () => deleteReport(report.id, tr) });

  items.forEach(({ label, action }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = 'display:block;width:100%;text-align:left;background:none;border:none;color:inherit;padding:8px 12px;border-radius:6px;cursor:pointer;font-size:.875rem;';
    btn.textContent = label;
    btn.addEventListener('mouseenter', () => btn.style.background = 'rgba(255,255,255,.08)');
    btn.addEventListener('mouseleave', () => btn.style.background = 'none');
    btn.addEventListener('click', () => { menu.remove(); action(); });
    menu.appendChild(btn);
  });

  // Position near button
  const btn = tr.querySelector('.row-menu');
  const rect = btn.getBoundingClientRect();
  menu.style.top  = `${rect.bottom + 4}px`;
  menu.style.left = `${rect.left}px`;

  document.body.appendChild(menu);
  setTimeout(() => document.addEventListener('click', () => menu.remove(), { once: true }), 0);
}

// ── PATCH status ────────────────────────────────────────────────────────────
async function updateStatus(id, status, tr) {
  try {
    const res = await fetch(`/api/reports/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.message || `HTTP ${res.status}`);
    }
    // Update row in place
    tr.dataset.status = status;
    const statusCell = tr.querySelector('td:nth-child(3) .badge');
    statusCell.className = `badge ${status === 'resolved' || status === 'claimed' ? 'badge--resolved' : 'badge--open'}`;
    statusCell.textContent = status;
    const label = status === 'resolved' ? 'resolved ✓' : status === 'claimed' ? 'claimed 🤝' : status;
    showToast(`Report marked as ${label}.`, 'success');
    updateCount();
  } catch (err) {
    console.error('Failed to update status:', err);
    showToast(err.message || 'Could not update status. Please try again.', 'error');
  }
}

// ── DELETE report ───────────────────────────────────────────────────────────
function deleteReport(id, tr) {
  // Styled inline confirm
  showDeleteConfirm(id, tr);
}

function showDeleteConfirm(id, tr) {
  // Remove any existing confirm banners
  document.querySelectorAll('.delete-confirm-row').forEach(r => r.remove());

  const confirmRow = document.createElement('tr');
  confirmRow.className = 'delete-confirm-row';
  confirmRow.innerHTML = `
    <td colspan="6" style="
      padding: 14px 16px;
      background: #fef2f2;
      border-top: 1px solid #fca5a5;
      border-bottom: 1px solid #fca5a5;
    ">
      <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.5" style="flex-shrink:0">
          <circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>
        </svg>
        <span style="font-size:13px;font-weight:600;color:#dc2626;flex:1">Delete this report? This action cannot be undone.</span>
        <button id="confirm-delete-yes" style="
          padding:7px 16px;border:none;border-radius:8px;
          background:#dc2626;color:#fff;font-size:13px;font-weight:700;
          cursor:pointer;transition:background 0.15s;
        ">Yes, delete</button>
        <button id="confirm-delete-no" style="
          padding:7px 16px;border:1px solid #e2e8f0;border-radius:8px;
          background:#fff;color:#1e293b;font-size:13px;font-weight:700;
          cursor:pointer;transition:background 0.15s;
        ">Cancel</button>
      </div>
    </td>
  `;

  tr.insertAdjacentElement('afterend', confirmRow);

  confirmRow.querySelector('#confirm-delete-yes').addEventListener('click', async () => {
    confirmRow.remove();
    try {
      const res = await fetch(`/api/reports/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `HTTP ${res.status}`);
      }
      tr.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      tr.style.opacity = '0';
      tr.style.transform = 'translateX(-8px)';
      setTimeout(() => { tr.remove(); updateCount(); }, 260);
      showToast('Report deleted.', 'success');
    } catch (err) {
      console.error('Failed to delete report:', err);
      showToast(err.message || 'Could not delete report. Please try again.', 'error');
    }
  });

  confirmRow.querySelector('#confirm-delete-no').addEventListener('click', () => confirmRow.remove());

  // Auto-dismiss on outside click
  setTimeout(() => {
    document.addEventListener('click', (e) => {
      if (!confirmRow.contains(e.target) && !tr.contains(e.target)) confirmRow.remove();
    }, { once: true });
  }, 0);
}

// ── All reports cache ────────────────────────────────────────────────────────
let currentFilter = 'all';

// ── Count helper ─────────────────────────────────────────────────────────────
function updateCount() {
  const visibleRows = reportsTbody.querySelectorAll('tr:not([hidden])').length;
  reportsCount.textContent = `Showing ${visibleRows} report${visibleRows !== 1 ? 's' : ''}.`;
}

// ── Apply tab filter ─────────────────────────────────────────────────────────
function applyFilter(filter) {
  currentFilter = filter;
  const rows = reportsTbody.querySelectorAll('tr[data-type]');
  let visibleCount = 0;

  rows.forEach(row => {
    const rowType   = row.dataset.type;
    const rowStatus = row.dataset.status;

    const shouldShow =
      filter === 'all'      ||
      filter === rowType    ||
      (filter === 'resolved' && (rowStatus === 'resolved' || rowStatus === 'claimed'));

    row.hidden = !shouldShow;
    if (shouldShow) visibleCount++;
  });

  reportsCount.textContent = `Showing ${visibleCount} report${visibleCount !== 1 ? 's' : ''}.`;
}

// ── Tab click listeners ───────────────────────────────────────────────────────
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('is-active'));
    tab.classList.add('is-active');
    applyFilter(tab.dataset.filter);
  });
});

// ── Fetch & render ────────────────────────────────────────────────────────────
async function loadMyReports() {
  reportsTbody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);padding:1.5rem;">Loading your reports…</td></tr>`;

  try {
    const res = await fetch('/api/reports/mine');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const reports = await res.json();

    reportsTbody.innerHTML = '';

    if (reports.length === 0) {
      reportsTbody.innerHTML = `<tr><td colspan="6" style="color:var(--muted);padding:1.5rem;">No reports yet. <a href="/report-item">File one now →</a></td></tr>`;
      reportsCount.textContent = 'Showing 0 reports.';
      return;
    }

    reports.forEach(r => reportsTbody.appendChild(buildRow(r)));
    applyFilter(currentFilter);

  } catch (err) {
    console.error('Failed to load reports:', err);
    reportsTbody.innerHTML = `
      <tr>
        <td colspan="6" style="padding:1.5rem;">
          <div style="display:flex;align-items:center;gap:10px;color:#dc2626;font-size:13px;font-weight:600;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="12" cy="12" r="9"/><path d="M12 8v4M12 16h.01"/>
            </svg>
            Could not load reports. <a href="javascript:location.reload()" style="color:inherit;text-decoration:underline;margin-left:4px;">Try refreshing →</a>
          </div>
        </td>
      </tr>`;
    showToast('Failed to load your reports. Please refresh.', 'error');
  }
}

loadMyReports();