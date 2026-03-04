// ============================================================
// UTILS.JS — Utility helper functions
// ============================================================

/**
 * Generate a UUID v4
 */
function generateUUID() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Format a number as currency string
 * @param {number} amount
 * @param {string} symbol - currency symbol
 * @returns {string}
 */
function formatCurrency(amount, symbol = '₹') {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${symbol}${formatted}`;
}

/**
 * Format a date string for display
 * @param {string} dateStr - ISO date string or date-only string
 * @param {string} format - 'DD MMM YYYY' | 'DD/MM/YYYY' | 'MM-DD-YYYY'
 * @returns {string}
 */
function formatDate(dateStr, format = 'DD MMM YYYY') {
  const d = new Date(dateStr + (dateStr.length === 10 ? 'T00:00:00' : ''));
  if (isNaN(d)) return dateStr;
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const month = months[d.getMonth()];
  const monthNum = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  if (format === 'DD/MM/YYYY') return `${day}/${monthNum}/${year}`;
  if (format === 'MM-DD-YYYY') return `${monthNum}-${day}-${year}`;
  return `${day} ${month} ${year}`;
}

/**
 * Get today's date as YYYY-MM-DD string
 */
function getTodayString() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

/**
 * Get relative time string (e.g., "2 days ago", "Just now")
 */
function getRelativeTime(isoString) {
  const now = new Date();
  const then = new Date(isoString);
  const diffMs = now - then;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHrs = Math.floor(diffMin / 60);
  const diffDays = Math.floor(diffHrs / 24);
  if (diffSec < 60) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatDate(isoString);
}

/**
 * Get first letter(s) of a name for avatar
 */
function getInitials(name) {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/**
 * Show a toast notification
 * @param {string} message
 * @param {'success'|'error'|'info'} type
 */
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 250);
  }, 3000);
}

/**
 * Show a modal with custom content
 * @param {string} html - inner HTML for modal
 */
function showModal(html) {
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  content.innerHTML = `<div class="modal-handle"></div>${html}`;
  overlay.classList.remove('hidden');
  // Close on overlay click
  overlay.onclick = (e) => {
    if (e.target === overlay) closeModal();
  };
}

/**
 * Close the active modal
 */
function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.add('hidden');
  document.getElementById('modal-content').innerHTML = '';
}

/**
 * Debounce function
 */
function debounce(fn, delay) {
  let timer;
  return function(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
}

/**
 * Sanitize text for display (prevent XSS)
 */
function sanitize(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

/**
 * Validate amount input
 * Returns null if valid, error message if invalid
 */
function validateAmount(value) {
  const num = parseFloat(value);
  if (!value || value.trim() === '') return 'Amount is required';
  if (isNaN(num)) return 'Amount must be a number';
  if (num <= 0) return 'Amount must be greater than 0';
  if (num > 99999999) return 'Amount too large';
  const decPart = value.toString().split('.')[1];
  if (decPart && decPart.length > 2) return 'Max 2 decimal places';
  return null;
}

/**
 * Format number for CSV (no symbol, raw decimal)
 */
function formatForCSV(amount) {
  return Math.abs(amount).toFixed(2);
}
