

// =============================================================================
// 1. App State
// =============================================================================

let reports = [];
let currentPage = 1;
const ITEMS_PER_PAGE = 4;
let activeFilters = {
  q: "",
  category: "",
  status: ""
};

// =============================================================================
// 2. API Helpers — Fetch, Update, Delete
// =============================================================================

async function fetchReportsFromServer() {
  try {
    const res = await fetch("/api/reports");
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    const rows = await res.json();

    reports = rows.map((r) => ({
      id: r.id,
      name: r.name || "Untitled Item",
      description: r.description || "",
      category: (r.category || "other").toLowerCase(),
      type: (r.type || "lost").toLowerCase(),
      status: (r.status || "active").toLowerCase(),
      date: formatDate(r.date || r.created_at),
      location: r.location || "Unknown",
      reportedBy: r.reported_by || r.reportedBy || "Anonymous",
      contactEmail: r.email || "",
      contactPhone: r.phone || "",
      thumb: getThumbClass(r.name, r.category)
    }));

    updateDashboard();
  } catch (err) {
    console.error("Failed to fetch reports from server:", err);
    showToast("Could not load reports from server.", "error");
  }
}

/**
 * Update a report's status on the server, then re-fetch.
 */
async function updateReportStatusOnServer(id, newStatus) {
  try {
    const res = await fetch(`/api/reports/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus })
    });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    await fetchReportsFromServer();
  } catch (err) {
    console.error("Failed to update report status:", err);
    showToast("Could not update status on server.", "error");
  }
}

/**
 * Delete a report on the server, then re-fetch.
 */
async function deleteReportOnServer(id) {
  try {
    const res = await fetch(`/api/reports/${id}`, {
      method: "DELETE"
    });
    if (!res.ok) throw new Error(`Server responded ${res.status}`);
    await fetchReportsFromServer();
  } catch (err) {
    console.error("Failed to delete report:", err);
    showToast("Could not delete report on server.", "error");
  }
}

/**
 * Format a date value into a readable string.
 */
function formatDate(dateVal) {
  if (!dateVal) return "N/A";
  try {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return String(dateVal);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  } catch {
    return String(dateVal);
  }
}

function getThumbClass(name = "", category = "") {
  const n = name.toLowerCase();
  const c = category.toLowerCase();
  if (n.includes("wallet") || n.includes("purse") || n.includes("card")) return "wallet";
  if (n.includes("phone") || n.includes("iphone") || n.includes("pod") || n.includes("airpod")) return "phone";
  if (n.includes("id") || n.includes("card") || n.includes("license") || c === "documents") return "id";
  if (n.includes("charger") || n.includes("laptop") || n.includes("cable") || n.includes("calc")) return "charger";
  if (n.includes("bottle") || n.includes("flask") || n.includes("cup")) return "bottle";
  if (n.includes("hoodie") || n.includes("jacket") || n.includes("shirt") || c === "clothing") return "hoodie";
  if (n.includes("umbrella")) return "umbrella";
  return "wallet";
}


// =============================================================================
// 3. Stats Calculation & Animated Counters
// =============================================================================

function updateStats() {
  const totalLost = reports.filter((r) => r.type === "lost").length;
  const totalFound = reports.filter((r) => r.type === "found").length;
  const totalResolved = reports.filter((r) => r.status === "resolved").length;

  const lostBox = document.querySelector(".stat-icon--lost")?.closest(".box");
  const foundBox = document.querySelector(".stat-icon--found")?.closest(".box");
  const resolvedBox = document.querySelector(".stat-icon--resolved")?.closest(".box");

  if (lostBox) animateCounter(lostBox.querySelector("h2"), totalLost);
  if (foundBox) animateCounter(foundBox.querySelector("h2"), totalFound);
  if (resolvedBox) animateCounter(resolvedBox.querySelector("h2"), totalResolved);
}

function animateCounter(elem, target) {
  if (!elem) return;
  const current = parseInt(elem.textContent, 10) || 0;
  if (current === target) return;

  const duration = 400;
  const steps = 15;
  const stepTime = duration / steps;
  let step = 0;

  const interval = setInterval(() => {
    step++;
    const progress = step / steps;
    const value = Math.round(current + (target - current) * progress);
    elem.textContent = value;
    if (step >= steps) {
      elem.textContent = target;
      clearInterval(interval);
    }
  }, stepTime);
}

// =============================================================================
// 4. Filtering & Pagination Logic
// =============================================================================

function getFilteredReports() {
  const query = activeFilters.q.trim().toLowerCase();
  const cat = activeFilters.category.toLowerCase();
  const stat = activeFilters.status.toLowerCase();

  return reports.filter((item) => {
    // Search query matches name, description, location, or reportedBy
    if (query) {
      const matchName = (item.name || "").toLowerCase().includes(query);
      const matchDesc = (item.description || "").toLowerCase().includes(query);
      const matchLoc = (item.location || "").toLowerCase().includes(query);
      const matchRep = (item.reportedBy || "").toLowerCase().includes(query);
      if (!matchName && !matchDesc && !matchLoc && !matchRep) {
        return false;
      }
    }

    // Category filter
    if (cat && (item.category || "").toLowerCase() !== cat) {
      return false;
    }

    // Status filter (options: lost, found, resolved)
    if (stat) {
      if (stat === "lost" && item.type !== "lost") return false;
      if (stat === "found" && item.type !== "found") return false;
      if (stat === "resolved" && item.status !== "resolved") return false;
    }

    return true;
  });
}

function renderTable() {
  const tbody = document.querySelector(".recent-reports table tbody");
  const footerInfo = document.querySelector(".table-footer p");
  const paginationNav = document.querySelector(".pagination");
  if (!tbody) return;

  const filtered = getFilteredReports();
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const startIdx = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIdx = Math.min(startIdx + ITEMS_PER_PAGE, totalItems);
  const pageItems = filtered.slice(startIdx, endIdx);

  // Render Table Rows
  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; padding: 48px 16px; color: var(--text-secondary);">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="opacity: 0.5;">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            <strong style="font-size: 15px; color: var(--text-primary);">No matching reports found</strong>
            <span style="font-size: 13px;">Try clearing filters or adjusting your search term.</span>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems
      .map((item) => {
        const thumbClass = `item-thumb--${item.thumb || getThumbClass(item.name, item.category)}`;
        const typeBadge = item.type === "lost" ? "badge--lost" : "badge--found";
        const statusBadge = item.status === "resolved" ? "badge--resolved" : "badge--open";

        return `
          <tr data-id="${escapeHtml(item.id)}">
            <td>
              <div class="item-cell">
                <span class="item-thumb ${thumbClass}" aria-hidden="true"></span>
                <div>
                  <strong>${escapeHtml(item.name)}</strong>
                  <span>${escapeHtml(item.description || "No description")}</span>
                </div>
              </div>
            </td>
            <td><span class="badge ${typeBadge}">${capitalize(item.type)}</span></td>
            <td><span class="badge ${statusBadge}">${capitalize(item.status)}</span></td>
            <td>${escapeHtml(item.date)}</td>
            <td>${escapeHtml(item.location)}</td>
            <td>${escapeHtml(item.reportedBy)}</td>
            <td class="col-actions">
              <button
                class="row-menu"
                type="button"
                aria-label="Row actions for ${escapeHtml(item.name)}"
                data-id="${escapeHtml(item.id)}"
              >⋯</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // Update Footer Counter Info
  if (footerInfo) {
    if (totalItems === 0) {
      footerInfo.textContent = "Showing 0 reports.";
    } else {
      footerInfo.textContent = `Showing ${startIdx + 1} to ${endIdx} of ${totalItems} reports.`;
    }
  }

  // Render Pagination Buttons
  if (paginationNav) {
    let paginationHtml = `
      <button type="button" class="page-prev" aria-label="Previous page" ${currentPage === 1 ? "disabled style='opacity:0.4; cursor:not-allowed;'" : ""}>‹</button>
    `;

    for (let p = 1; p <= totalPages; p++) {
      const isActive = p === currentPage ? "is-active" : "";
      const ariaAttr = p === currentPage ? 'aria-current="page"' : "";
      paginationHtml += `
        <button type="button" class="page-num ${isActive}" data-page="${p}" ${ariaAttr}>${p}</button>
      `;
    }

    paginationHtml += `
      <button type="button" class="page-next" aria-label="Next page" ${currentPage === totalPages ? "disabled style='opacity:0.4; cursor:not-allowed;'" : ""}>›</button>
    `;

    paginationNav.innerHTML = paginationHtml;
  }
}

function updateDashboard() {
  updateStats();
  renderTable();
}

// =============================================================================
// 5. Row Context Menu (⋯)
// =============================================================================

let activeContextMenu = null;

function closeContextMenu() {
  if (activeContextMenu) {
    activeContextMenu.remove();
    activeContextMenu = null;
  }
}

function openContextMenu(button, itemId) {
  closeContextMenu();

  const item = reports.find((r) => r.id === itemId);
  if (!item) return;

  const menu = document.createElement("div");
  menu.className = "row-context-menu";

  const isResolved = item.status === "resolved";

  menu.innerHTML = `
    <button type="button" data-action="view">
      <span style="display:inline-block; width:18px;">👁</span> View Details
    </button>
    <button type="button" data-action="toggle-status">
      <span style="display:inline-block; width:18px;">${isResolved ? "↺" : "✓"}</span> ${isResolved ? "Reopen Report" : "Mark as Resolved"}
    </button>
    <button type="button" class="danger" data-action="delete">
      <span style="display:inline-block; width:18px;">✕</span> Delete Report
    </button>
  `;

  document.body.appendChild(menu);

  // Position relative to button
  const rect = button.getBoundingClientRect();
  const menuWidth = 175;
  let left = rect.right - menuWidth;
  let top = rect.bottom + window.scrollY + 6;

  if (left < 10) left = 10;
  menu.style.position = "absolute";
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;

  menu.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;
    const action = actionBtn.getAttribute("data-action");

    closeContextMenu();

    if (action === "view") {
      openDetailsModal(item);
    } else if (action === "toggle-status") {
      toggleReportStatus(item.id);
    } else if (action === "delete") {
      deleteReport(item.id);
    }
  });

  activeContextMenu = menu;
}

// =============================================================================
// 6. Report Actions: Toggle Status & Delete
// =============================================================================

function toggleReportStatus(itemId) {
  const item = reports.find((r) => r.id === itemId);
  if (!item) return;

  const newStatus = item.status === "resolved" ? "active" : "resolved";
  const displayName = item.name;

  // Optimistic UI update
  item.status = newStatus;
  updateDashboard();

  showToast(
    `"${displayName}" marked as ${newStatus === "resolved" ? "Resolved" : "Active"}!`,
    newStatus === "resolved" ? "success" : "info"
  );

  // Persist to MySQL
  updateReportStatusOnServer(itemId, newStatus);
}

function deleteReport(itemId) {
  const item = reports.find((r) => r.id === itemId);
  if (!item) return;

  const displayName = item.name;

  // Optimistic UI update
  reports = reports.filter((r) => r.id !== itemId);
  updateDashboard();

  showToast(`"${displayName}" was removed.`, "error");

  // Persist to MySQL
  deleteReportOnServer(itemId);
}

// =============================================================================
// 7. Item Details Modal
// =============================================================================

let activeModalBackdrop = null;

function closeModal() {
  if (!activeModalBackdrop) return;
  activeModalBackdrop.classList.add("is-closing");
  setTimeout(() => {
    if (activeModalBackdrop) {
      activeModalBackdrop.remove();
      activeModalBackdrop = null;
    }
  }, 220);
}

function openDetailsModal(item) {
  closeModal();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";

  const isResolved = item.status === "resolved";
  const typeBadgeClass = item.type === "lost" ? "badge--lost" : "badge--found";
  const statusBadgeClass = isResolved ? "badge--resolved" : "badge--open";

  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-item-title">
      <div class="modal__header">
        <h3 class="modal__title" id="modal-item-title">${escapeHtml(item.name)}</h3>
        <button class="modal__close" type="button" aria-label="Close modal">✕</button>
      </div>
      <div class="modal__body">
        <p class="modal__desc">${escapeHtml(item.description || "No further details provided.")}</p>
        <dl class="detail-list">
          <dt>Type</dt>
          <dd><span class="badge ${typeBadgeClass}">${capitalize(item.type)}</span></dd>

          <dt>Status</dt>
          <dd><span class="badge ${statusBadgeClass}">${capitalize(item.status)}</span></dd>

          <dt>Category</dt>
          <dd>${capitalize(item.category || "General")}</dd>

          <dt>Location</dt>
          <dd>${escapeHtml(item.location || "Not specified")}</dd>

          <dt>Date</dt>
          <dd>${escapeHtml(item.date || "Not specified")}</dd>

          <dt>Reported By</dt>
          <dd>${escapeHtml(item.reportedBy || "Anonymous")}</dd>

          ${
            item.contactEmail
              ? `<dt>Email</dt><dd><a href="mailto:${escapeHtml(item.contactEmail)}" style="color: var(--nav-active); text-decoration: underline;">${escapeHtml(item.contactEmail)}</a></dd>`
              : ""
          }
          ${
            item.contactPhone
              ? `<dt>Phone</dt><dd>${escapeHtml(item.contactPhone)}</dd>`
              : ""
          }
        </dl>
      </div>
      <div class="modal__footer">
        <button class="ghost-btn modal-status-btn" type="button">
          ${isResolved ? "Reopen Report" : "Mark as Resolved"}
        </button>
        <button class="report-btn modal-dismiss-btn" type="button">Done</button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);
  activeModalBackdrop = backdrop;

  // Event Listeners for Modal
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  const closeBtn = backdrop.querySelector(".modal__close");
  const dismissBtn = backdrop.querySelector(".modal-dismiss-btn");
  const statusBtn = backdrop.querySelector(".modal-status-btn");

  if (closeBtn) closeBtn.addEventListener("click", closeModal);
  if (dismissBtn) dismissBtn.addEventListener("click", closeModal);

  if (statusBtn) {
    statusBtn.addEventListener("click", () => {
      toggleReportStatus(item.id);
      closeModal();
    });
  }
}

// =============================================================================
// 8. Toast Notifications
// =============================================================================

let toastTimeout = null;

const TOAST_ICONS_MAP = { success: '✓', error: '✕', info: 'i', warning: '!' };

function showToast(message, type = "info") {
  const toast = document.getElementById("toast");
  if (!toast) return;

  clearTimeout(toastTimeout);

  toast.className = `toast toast--${type}`;
  toast.innerHTML = `
    <span class="toast__icon">${TOAST_ICONS_MAP[type] || '•'}</span>
    <span class="toast__msg">${message}</span>
  `;
  toast.classList.add("is-visible");

  toastTimeout = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 4000);
}


// =============================================================================
// 9. Mobile Responsive Sidebar Toggle
// =============================================================================

function setupMobileSidebar() {
  const sidebar = document.querySelector(".sidebar");
  if (!sidebar) return;

  // Ensure hamburger toggle exists in DOM
  let toggle = document.querySelector(".sidebar-toggle");
  let overlay = document.querySelector(".sidebar-overlay");

  if (!toggle) {
    toggle = document.createElement("button");
    toggle.className = "sidebar-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Toggle sidebar navigation");
    toggle.innerHTML = `
      <span class="hamburger-bar"></span>
      <span class="hamburger-bar"></span>
      <span class="hamburger-bar"></span>
    `;
    document.body.appendChild(toggle);
  }

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.className = "sidebar-overlay";
    document.body.appendChild(overlay);
  }

  function toggleSidebar(open) {
    const willOpen = open !== undefined ? open : !sidebar.classList.contains("is-open");
    sidebar.classList.toggle("is-open", willOpen);
    toggle.classList.toggle("is-active", willOpen);
    overlay.classList.toggle("is-visible", willOpen);
  }

  toggle.addEventListener("click", () => toggleSidebar());
  overlay.addEventListener("click", () => toggleSidebar(false));

  // Close when navigation item is clicked
  sidebar.querySelectorAll(".nav-item").forEach((link) => {
    link.addEventListener("click", () => {
      if (window.innerWidth <= 860) {
        toggleSidebar(false);
      }
    });
  });
}

// =============================================================================
// 10. User Account Menu
// =============================================================================

function setupUserMenu() {
  const userMenuBtn = document.querySelector(".user-menu");
  if (!userMenuBtn) return;

  userMenuBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    showToast("Signed in as Guest User (guest@gmail.com)", "info");
  });
}

// =============================================================================
// 11. Utilities
// =============================================================================

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// =============================================================================
// 12. Main Initialization & Event Bindings
// =============================================================================

document.addEventListener("DOMContentLoaded", () => {
  // 1. Setup Filter Form
  const filterForm = document.getElementById("dashboard-filter");
  if (filterForm) {
    const searchInput = filterForm.querySelector('input[name="q"]');
    const categorySelect = filterForm.querySelector('select[name="category"]');
    const statusSelect = filterForm.querySelector('select[name="status"]');

    function onFilterChange() {
      activeFilters.q = searchInput ? searchInput.value : "";
      activeFilters.category = categorySelect ? categorySelect.value : "";
      activeFilters.status = statusSelect ? statusSelect.value : "";
      currentPage = 1;
      renderTable();
    }

    if (searchInput) {
      searchInput.addEventListener("input", onFilterChange);
    }
    if (categorySelect) {
      categorySelect.addEventListener("change", onFilterChange);
    }
    if (statusSelect) {
      statusSelect.addEventListener("change", onFilterChange);
    }

    filterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      onFilterChange();
    });
  }

  // 2. Setup Table & Pagination Click Delegation
  const tableWrap = document.querySelector(".recent-reports");
  if (tableWrap) {
    tableWrap.addEventListener("click", (e) => {
      // Row action button (⋯)
      const menuBtn = e.target.closest(".row-menu");
      if (menuBtn) {
        e.stopPropagation();
        // Parse as number since MySQL IDs are integers
        const rawId = menuBtn.getAttribute("data-id");
        const itemId = isNaN(rawId) ? rawId : Number(rawId);
        openContextMenu(menuBtn, itemId);
        return;
      }

      // Pagination clicks
      const pageBtn = e.target.closest(".pagination button");
      if (pageBtn) {
        const filtered = getFilteredReports();
        const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));

        if (pageBtn.classList.contains("page-prev")) {
          if (currentPage > 1) {
            currentPage--;
            renderTable();
          }
        } else if (pageBtn.classList.contains("page-next")) {
          if (currentPage < totalPages) {
            currentPage++;
            renderTable();
          }
        } else if (pageBtn.dataset.page) {
          const targetPage = parseInt(pageBtn.dataset.page, 10);
          if (targetPage && targetPage !== currentPage) {
            currentPage = targetPage;
            renderTable();
          }
        }
      }
    });
  }

  // 3. Close Context Menu or Modals on Global Clicks & Keydown
  document.addEventListener("click", (e) => {
    if (activeContextMenu && !activeContextMenu.contains(e.target)) {
      closeContextMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeContextMenu();
      closeModal();
    }
  });

  // 4. Mobile navigation & user menu
  setupMobileSidebar();
  setupUserMenu();

  // 5. Fetch data from MySQL backend and render dashboard
  fetchReportsFromServer();
});
