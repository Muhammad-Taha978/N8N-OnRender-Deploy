// ============================================================
// SETTINGS.JS — Settings Screen
// ============================================================

const Settings = {

  getHeaderHTML() {
    return `
      <div class="app-header">
        <div class="header-title">Settings</div>
      </div>
    `;
  },

  getContentHTML(state) {
    const { settings } = state;
    const sym = settings.currency_symbol || '₹';
    const code = settings.currency_code || 'INR';
    const name = settings.business_name || 'My Khata';
    const theme = settings.theme || 'light';
    const notif = settings.notifications_enabled !== false;
    const dateFormat = settings.date_format || 'DD MMM YYYY';

    return `
      <!-- ACCOUNT SECTION -->
      <div class="settings-section">
        <div class="settings-section-label">Account</div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Business / Your Name</div>
            <div class="settings-item-desc">Displayed on the home screen</div>
          </div>
          <input type="text" class="settings-inline-input" id="setting-business-name" value="${sanitize(name)}" maxlength="50" />
        </div>
      </div>

      <!-- DISPLAY SECTION -->
      <div class="settings-section">
        <div class="settings-section-label">Display</div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Currency Symbol</div>
            <div class="settings-item-desc">Shown before all amounts</div>
          </div>
          <input type="text" class="settings-inline-input" id="setting-currency-symbol" value="${sanitize(sym)}" maxlength="5" style="width:80px;" />
        </div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Currency Code</div>
            <div class="settings-item-desc">Used in CSV exports (e.g. INR, USD)</div>
          </div>
          <input type="text" class="settings-inline-input" id="setting-currency-code" value="${sanitize(code)}" maxlength="3" style="width:80px;text-transform:uppercase;" />
        </div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Date Format</div>
          </div>
          <select class="settings-inline-input" id="setting-date-format" style="width:140px;">
            <option value="DD MMM YYYY" ${dateFormat === 'DD MMM YYYY' ? 'selected' : ''}>14 Mar 2026</option>
            <option value="DD/MM/YYYY" ${dateFormat === 'DD/MM/YYYY' ? 'selected' : ''}>14/03/2026</option>
            <option value="MM-DD-YYYY" ${dateFormat === 'MM-DD-YYYY' ? 'selected' : ''}>03-14-2026</option>
          </select>
        </div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Dark Mode</div>
            <div class="settings-item-desc">Toggle dark/light theme</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="setting-theme" ${theme === 'dark' ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>

      <!-- NOTIFICATIONS SECTION -->
      <div class="settings-section">
        <div class="settings-section-label">Notifications</div>
        <div class="settings-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Enable Reminders</div>
            <div class="settings-item-desc">Desktop notifications for payment reminders</div>
          </div>
          <label class="toggle-switch">
            <input type="checkbox" id="setting-notifications" ${notif ? 'checked' : ''} />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>

      <!-- DATA SECTION -->
      <div class="settings-section">
        <div class="settings-section-label">Data</div>
        <div class="settings-item" id="export-all-setting" style="cursor:pointer;">
          <div class="settings-item-info">
            <div class="settings-item-title">Export All Data</div>
            <div class="settings-item-desc">Download complete ledger as CSV</div>
          </div>
          <span style="color:var(--color-primary);font-size:18px;">⬇</span>
        </div>
        <div class="settings-item" id="storage-info-item">
          <div class="settings-item-info">
            <div class="settings-item-title">Storage Used</div>
            <div id="storage-info-text" class="settings-item-desc">Calculating...</div>
            <div class="storage-bar">
              <div class="storage-bar-fill" id="storage-bar-fill" style="width:0%"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- DANGER ZONE -->
      <div class="settings-section">
        <div class="settings-section-label">Danger Zone</div>
        <div style="padding:12px 16px;">
          <div class="danger-zone">
            <div class="danger-zone-title">⚠️ Clear All Data</div>
            <div class="danger-zone-text">Permanently delete all contacts, transactions, and reminders. This cannot be undone.</div>
            <button class="btn btn-danger btn-sm" id="clear-all-btn">Clear All Data</button>
          </div>
        </div>
      </div>

      <div style="padding:16px;text-align:center;color:var(--text-muted);font-size:11px;">
        Khata Extension v1.0.0 · Offline · No data leaves your device
      </div>
    `;
  },

  bindEvents() {
    // Save all settings on change
    const saveSettings = debounce(async () => {
      const updates = {
        business_name: document.getElementById('setting-business-name')?.value?.trim() || 'My Khata',
        currency_symbol: document.getElementById('setting-currency-symbol')?.value?.trim() || '₹',
        currency_code: document.getElementById('setting-currency-code')?.value?.trim().toUpperCase() || 'INR',
        date_format: document.getElementById('setting-date-format')?.value || 'DD MMM YYYY',
        theme: document.getElementById('setting-theme')?.checked ? 'dark' : 'light',
        notifications_enabled: document.getElementById('setting-notifications')?.checked !== false
      };
      await Storage.updateSettings(updates);
      document.body.setAttribute('data-theme', updates.theme);
      App.state.settings = { ...App.state.settings, ...updates };
    }, 400);

    ['setting-business-name', 'setting-currency-symbol', 'setting-currency-code',
     'setting-date-format', 'setting-theme', 'setting-notifications'].forEach(id => {
      document.getElementById(id)?.addEventListener('change', saveSettings);
      document.getElementById(id)?.addEventListener('input', saveSettings);
    });

    // Export all
    document.getElementById('export-all-setting')?.addEventListener('click', () => {
      Export.exportAllCSV(App.state);
    });

    // Storage info
    Storage.getStorageInfo().then(info => {
      const text = document.getElementById('storage-info-text');
      const bar = document.getElementById('storage-bar-fill');
      if (text) text.textContent = `${(info.used / 1024).toFixed(1)} KB of 10 MB used (${info.percent}%)`;
      if (bar) {
        bar.style.width = `${info.percent}%`;
        if (info.percent > 80) bar.classList.add('danger');
        else if (info.percent > 60) bar.classList.add('warning');
      }
    });

    // Clear all data
    document.getElementById('clear-all-btn')?.addEventListener('click', () => {
      this.showClearAllModal();
    });
  },

  showClearAllModal() {
    showModal(`
      <div class="modal-title" style="color:var(--color-danger);">⚠️ Clear All Data?</div>
      <p style="color:var(--text-secondary);font-size:13px;margin-bottom:16px;">
        This will permanently delete ALL contacts, transactions, and reminders. This action <strong>cannot be undone</strong>.
      </p>
      <p style="color:var(--text-secondary);font-size:12px;margin-bottom:8px;">Type <strong>DELETE</strong> to confirm:</p>
      <input type="text" class="confirm-type-input" id="confirm-delete-input" placeholder="Type DELETE here" />
      <div class="modal-actions">
        <button class="btn btn-outline" id="cancel-clear-all">Cancel</button>
        <button class="btn btn-danger" id="confirm-clear-all" disabled>Wipe All Data</button>
      </div>
    `);

    document.getElementById('cancel-clear-all').addEventListener('click', closeModal);

    document.getElementById('confirm-delete-input').addEventListener('input', (e) => {
      document.getElementById('confirm-clear-all').disabled = e.target.value !== 'DELETE';
    });

    document.getElementById('confirm-clear-all').addEventListener('click', async () => {
      await Storage.clearAll();
      closeModal();
      showToast('All data cleared', 'info');
      App.state = { contacts: [], transactions: [], reminders: [], settings: Storage.defaultSettings() };
      await App.refresh();
    });
  }
};
