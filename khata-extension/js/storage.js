// ============================================================
// STORAGE.JS — Chrome Storage Abstraction Layer
// ============================================================

const Storage = {

  /**
   * Get all data from storage
   * Returns: { contacts: [], transactions: [], reminders: [], settings: {} }
   */
  async getAll() {
    return new Promise((resolve) => {
      chrome.storage.local.get(['contacts', 'transactions', 'reminders', 'settings'], (result) => {
        resolve({
          contacts: result.contacts || [],
          transactions: result.transactions || [],
          reminders: result.reminders || [],
          settings: result.settings || Storage.defaultSettings()
        });
      });
    });
  },

  /**
   * Default settings object
   */
  defaultSettings() {
    return {
      currency_symbol: '₹',
      currency_code: 'INR',
      business_name: 'My Khata',
      theme: 'light',
      notifications_enabled: true,
      date_format: 'DD MMM YYYY'
    };
  },

  // ── CONTACTS ────────────────────────────────────────────

  async getContacts() {
    return new Promise((resolve) => {
      chrome.storage.local.get('contacts', (r) => resolve(r.contacts || []));
    });
  },

  async saveContacts(contacts) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ contacts }, resolve);
    });
  },

  async addContact(contact) {
    const contacts = await this.getContacts();
    contacts.push(contact);
    await this.saveContacts(contacts);
    return contact;
  },

  async updateContact(id, updates) {
    const contacts = await this.getContacts();
    const idx = contacts.findIndex(c => c.id === id);
    if (idx === -1) throw new Error('Contact not found');
    contacts[idx] = { ...contacts[idx], ...updates };
    await this.saveContacts(contacts);
    return contacts[idx];
  },

  async deleteContact(id) {
    const contacts = await this.getContacts();
    const filtered = contacts.filter(c => c.id !== id);
    await this.saveContacts(filtered);
    // Also delete all transactions for this contact
    const transactions = await this.getTransactions();
    const filteredTx = transactions.filter(t => t.contact_id !== id);
    await this.saveTransactions(filteredTx);
    // Also delete reminders for this contact
    const reminders = await this.getReminders();
    const filteredRm = reminders.filter(r => r.contact_id !== id);
    await this.saveReminders(filteredRm);
  },

  // ── TRANSACTIONS ─────────────────────────────────────────

  async getTransactions(contactId = null) {
    return new Promise((resolve) => {
      chrome.storage.local.get('transactions', (r) => {
        const all = r.transactions || [];
        resolve(contactId ? all.filter(t => t.contact_id === contactId) : all);
      });
    });
  },

  async saveTransactions(transactions) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ transactions }, resolve);
    });
  },

  async addTransaction(transaction) {
    const transactions = await this.getTransactions();
    transactions.push(transaction);
    await this.saveTransactions(transactions);
    // Update contact's last_transaction_at
    await this.updateContact(transaction.contact_id, {
      last_transaction_at: new Date().toISOString()
    });
    return transaction;
  },

  async updateTransaction(id, updates) {
    const transactions = await this.getTransactions();
    const idx = transactions.findIndex(t => t.id === id);
    if (idx === -1) throw new Error('Transaction not found');
    transactions[idx] = { ...transactions[idx], ...updates, updated_at: new Date().toISOString() };
    await this.saveTransactions(transactions);
    return transactions[idx];
  },

  async deleteTransaction(id) {
    const transactions = await this.getTransactions();
    const tx = transactions.find(t => t.id === id);
    const filtered = transactions.filter(t => t.id !== id);
    await this.saveTransactions(filtered);
    return tx;
  },

  // ── REMINDERS ────────────────────────────────────────────

  async getReminders() {
    return new Promise((resolve) => {
      chrome.storage.local.get('reminders', (r) => resolve(r.reminders || []));
    });
  },

  async saveReminders(reminders) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ reminders }, resolve);
    });
  },

  async addReminder(reminder) {
    const reminders = await this.getReminders();
    reminders.push(reminder);
    await this.saveReminders(reminders);
    return reminder;
  },

  async updateReminder(id, updates) {
    const reminders = await this.getReminders();
    const idx = reminders.findIndex(r => r.id === id);
    if (idx !== -1) {
      reminders[idx] = { ...reminders[idx], ...updates };
      await this.saveReminders(reminders);
    }
  },

  async deleteReminder(id) {
    // Also cancel the Chrome alarm
    chrome.alarms.clear('reminder_' + id);
    const reminders = await this.getReminders();
    const filtered = reminders.filter(r => r.id !== id);
    await this.saveReminders(filtered);
  },

  // ── SETTINGS ─────────────────────────────────────────────

  async getSettings() {
    return new Promise((resolve) => {
      chrome.storage.local.get('settings', (r) => {
        resolve({ ...this.defaultSettings(), ...(r.settings || {}) });
      });
    });
  },

  async saveSettings(settings) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ settings }, resolve);
    });
  },

  async updateSettings(updates) {
    const settings = await this.getSettings();
    const merged = { ...settings, ...updates };
    await this.saveSettings(merged);
    return merged;
  },

  // ── CALCULATIONS ─────────────────────────────────────────

  /**
   * Calculate balance for a contact from their transactions
   * Positive = they owe you | Negative = you owe them
   */
  calculateBalance(transactions) {
    return transactions.reduce((acc, tx) => {
      if (tx.type === 'you_gave') return acc + tx.amount;
      if (tx.type === 'you_got') return acc - tx.amount;
      return acc;
    }, 0);
  },

  /**
   * Get transactions with running balance for ledger view
   */
  getTransactionsWithRunningBalance(transactions) {
    const sorted = [...transactions].sort((a, b) => {
      const da = new Date(a.date + 'T00:00:00');
      const db = new Date(b.date + 'T00:00:00');
      if (da.getTime() !== db.getTime()) return da - db;
      return new Date(a.created_at) - new Date(b.created_at);
    });
    let running = 0;
    return sorted.map(tx => {
      if (tx.type === 'you_gave') running += tx.amount;
      else running -= tx.amount;
      return { ...tx, running_balance: running };
    });
  },

  /**
   * Get storage usage info
   */
  async getStorageInfo() {
    return new Promise((resolve) => {
      chrome.storage.local.getBytesInUse(null, (bytes) => {
        const maxBytes = 10 * 1024 * 1024; // 10MB
        resolve({ used: bytes, max: maxBytes, percent: Math.round((bytes / maxBytes) * 100) });
      });
    });
  },

  /**
   * Wipe all data
   */
  async clearAll() {
    return new Promise((resolve) => {
      chrome.storage.local.clear(() => {
        // Cancel all alarms
        chrome.alarms.clearAll();
        resolve();
      });
    });
  },

  /**
   * Export all data as JSON string (for recovery)
   */
  async exportRawJSON() {
    const data = await this.getAll();
    return JSON.stringify(data, null, 2);
  }
};
