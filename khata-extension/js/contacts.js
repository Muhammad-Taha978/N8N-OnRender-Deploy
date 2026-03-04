// ============================================================
// CONTACTS.JS — Contact Management Screen & Ledger View
// ============================================================

const Contacts = {
  searchQuery: '',
  activeFilter: 'all',
  sortOrder: 'asc', // 'asc' | 'desc'

  getHeaderHTML() {
    return `
      <div class="app-header">
        <div>
          <div class="header-title">Contacts</div>
        </div>
        <button class="btn btn-primary btn-sm" id="contacts-add-btn">+ Add</button>
      </div>
    `;
  },

  getContentHTML(state) {
    const { contacts, transactions, settings } = state;
    const sym = settings.currency_symbol || '₹';

    const contactsWithBalance = contacts.map(c => ({
      ...c,
      balance: Storage.calculateBalance(transactions.filter(t => t.contact_id === c.id)),
      txCount: transactions.filter(t => t.contact_id === c.id).length
    }));

    return `
      <div class="search-wrapper">
        <input type="text" class="search-input" id="contact-search" placeholder="Search contacts..." value="${sanitize(this.searchQuery)}" />
      </div>
      <div class="contact-list" id="contacts-list">
        ${this.renderContactList(contactsWithBalance, sym)}
      </div>
    `;
  },

  renderContactList(contactsWithBalance, sym) {
    let filtered = contactsWithBalance;
    if (this.searchQuery) {
      const q = this.searchQuery.toLowerCase();
      filtered = filtered.filter(c => c.name.toLowerCase().includes(q) || (c.phone || '').includes(q));
    }

    if (filtered.length === 0) {
      if (this.searchQuery) {
        return `<div class="empty-state">
          <div class="empty-state-icon">🔍</div>
          <div class="empty-state-title">No results</div>
          <div class="empty-state-text">No contacts match "${sanitize(this.searchQuery)}"</div>
        </div>`;
      }
      return `<div class="empty-state">
        <div class="empty-state-icon">👥</div>
        <div class="empty-state-title">No contacts yet</div>
        <div class="empty-state-text">Add a contact to start tracking transactions</div>
        <button class="btn btn-primary mt-12" id="empty-add-btn">+ Add Contact</button>
      </div>`;
    }

    const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    return sorted.map(c => this.getContactRowHTML(c, sym)).join('');
  },

  getContactRowHTML(contact, sym) {
    const balance = contact.balance;
    const balanceClass = balance > 0 ? 'positive' : balance < 0 ? 'negative' : 'zero';
    const balanceLabel = balance > 0 ? '↑ will receive' : balance < 0 ? '↓ will pay' : '✓ settled';

    return `
      <div class="contact-card" data-contact-id="${contact.id}">
        <div class="contact-avatar">${getInitials(contact.name)}</div>
        <div class="contact-info">
          <div class="contact-name">${sanitize(contact.name)}</div>
          <div class="contact-meta">${contact.txCount} transaction${contact.txCount !== 1 ? 's' : ''}${contact.phone ? ' · ' + sanitize(contact.phone) : ''}</div>
        </div>
        <div class="contact-balance">
          <div class="balance-amount ${balanceClass}">${formatCurrency(Math.abs(balance), sym)}</div>
          <div class="balance-label ${balanceClass}">${balanceLabel}</div>
        </div>
        <button class="quick-add-btn" data-contact-id="${contact.id}" title="Quick add transaction">+</button>
      </div>
    `;
  },

  getLedgerHeaderHTML(contactId, state) {
    const contact = state.contacts.find(c => c.id === contactId);
    if (!contact) return '';
    return `
      <div class="app-header">
        <button class="back-btn" id="ledger-back-btn">← Back</button>
        <div style="text-align:right;">
          <div class="header-title">${sanitize(contact.name)}</div>
          ${contact.phone ? `<div class="header-subtitle">${sanitize(contact.phone)}</div>` : ''}
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-ghost btn-sm" id="edit-contact-btn" title="Edit contact">✏️</button>
          <button class="btn btn-ghost btn-sm" id="delete-contact-btn" title="Delete contact">🗑️</button>
        </div>
      </div>
    `;
  },

  getLedgerContentHTML(contactId, state) {
    const { contacts, transactions, settings } = state;
    const sym = settings.currency_symbol || '₹';
    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return '<div class="empty-state"><p>Contact not found.</p></div>';

    const contactTxs = transactions.filter(t => t.contact_id === contactId);
    const balance = Storage.calculateBalance(contactTxs);
    const balanceClass = balance > 0 ? 'positive' : balance < 0 ? 'negative' : 'zero';
    const balanceLabel = balance > 0 ? `${sanitize(contact.name)} owes you` : balance < 0 ? `You owe ${sanitize(contact.name)}` : 'Settled';

    const txWithBalance = Storage.getTransactionsWithRunningBalance(contactTxs);

    return `
      <div class="ledger-summary">
        <div>
          <div style="font-size:12px;color:var(--text-secondary);">${balanceLabel}</div>
          <div class="ledger-balance-amount ${balanceClass}">${formatCurrency(Math.abs(balance), sym)}</div>
        </div>
        <button class="btn btn-primary btn-sm" id="add-tx-btn">+ Transaction</button>
      </div>

      <div class="ledger-filters">
        <button class="filter-chip active" data-filter="all">All</button>
        <button class="filter-chip" data-filter="gave">You Gave</button>
        <button class="filter-chip" data-filter="got">You Got</button>
        <button class="filter-chip" id="export-contact-btn" style="margin-left:auto;">⬇ Export</button>
      </div>

      <div id="ledger-entries">
        ${txWithBalance.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon">📋</div>
              <div class="empty-state-title">No transactions yet</div>
              <div class="empty-state-text">Add your first transaction with ${sanitize(contact.name)}</div>
             </div>`
          : txWithBalance.map(tx => this.getLedgerEntryHTML(tx, sym, settings.date_format)).join('')
        }
      </div>
    `;
  },

  getLedgerEntryHTML(tx, sym, dateFormat) {
    const isGave = tx.type === 'you_gave';
    const runningBalanceAbs = Math.abs(tx.running_balance);
    const runningLabel = tx.running_balance > 0 ? 'owes' : tx.running_balance < 0 ? 'owed' : 'settled';

    return `
      <div class="ledger-entry" data-tx-id="${tx.id}">
        <div class="entry-indicator ${isGave ? 'gave' : 'got'}"></div>
        <div class="entry-details">
          <div class="entry-note">${tx.note ? sanitize(tx.note) : (isGave ? 'Money given' : 'Money received')}</div>
          <div class="entry-meta">${formatDate(tx.date, dateFormat)} · ${tx.payment_method || 'Cash'}</div>
        </div>
        <div class="entry-amounts">
          <div class="entry-amount ${isGave ? 'gave' : 'got'}">
            ${isGave ? '−' : '+'}${formatCurrency(tx.amount, sym)}
          </div>
          <div class="entry-running-balance">${runningLabel}: ${formatCurrency(runningBalanceAbs, sym)}</div>
        </div>
        <div class="entry-actions">
          <button class="entry-action-btn edit-tx-btn" data-tx-id="${tx.id}" title="Edit">✏</button>
          <button class="entry-action-btn delete delete-tx-btn" data-tx-id="${tx.id}" title="Delete">✕</button>
        </div>
      </div>
    `;
  },

  getAddHeaderHTML(isEdit = false) {
    return `
      <div class="app-header">
        <button class="back-btn" id="add-contact-back">← Back</button>
        <div class="header-title">${isEdit ? 'Edit Contact' : 'New Contact'}</div>
        <div></div>
      </div>
    `;
  },

  getAddFormHTML(existingContact = null) {
    const c = existingContact || {};
    return `
      <div class="p-16">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" class="form-input" id="contact-name-input" placeholder="e.g. Rahul Gupta" value="${sanitize(c.name || '')}" maxlength="100" autocomplete="off" />
          <div class="form-error hidden" id="name-error"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Phone Number</label>
          <input type="tel" class="form-input" id="contact-phone-input" placeholder="e.g. +91 98765 43210" value="${sanitize(c.phone || '')}" maxlength="15" />
        </div>
        <div class="form-group">
          <label class="form-label">Label / Notes</label>
          <input type="text" class="form-input" id="contact-notes-input" placeholder="e.g. Client, Supplier, Friend" value="${sanitize(c.notes || '')}" maxlength="200" />
        </div>
        <button class="btn btn-primary btn-full btn-lg mt-16" id="save-contact-btn">
          ${existingContact ? 'Save Changes' : 'Add Contact'}
        </button>
      </div>
    `;
  },

  // ── EVENT BINDERS ─────────────────────────────────────────

  bindEvents() {
    document.getElementById('contacts-add-btn')?.addEventListener('click', () => {
      Router.navigate('add-contact');
    });

    document.getElementById('empty-add-btn')?.addEventListener('click', () => {
      Router.navigate('add-contact');
    });

    // Search
    const search = document.getElementById('contact-search');
    if (search) {
      search.addEventListener('input', debounce(() => {
        this.searchQuery = search.value;
        const state = App.state;
        const sym = state.settings.currency_symbol || '₹';
        const contactsWithBalance = state.contacts.map(c => ({
          ...c,
          balance: Storage.calculateBalance(state.transactions.filter(t => t.contact_id === c.id)),
          txCount: state.transactions.filter(t => t.contact_id === c.id).length
        }));
        document.getElementById('contacts-list').innerHTML = this.renderContactList(contactsWithBalance, sym);
        this.bindContactRowEvents();
      }, 200));
    }

    this.bindContactRowEvents();
  },

  bindContactRowEvents() {
    document.querySelectorAll('.contact-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('quick-add-btn')) return;
        Router.navigate('contact-ledger', { contactId: card.dataset.contactId });
      });
    });
    document.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        Router.navigate('add-transaction', { contactId: btn.dataset.contactId });
      });
    });
  },

  bindLedgerEvents(contactId) {
    document.getElementById('ledger-back-btn')?.addEventListener('click', () => Router.back());

    document.getElementById('add-tx-btn')?.addEventListener('click', () => {
      Router.navigate('add-transaction', { contactId });
    });

    // Filter chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
      if (chip.id === 'export-contact-btn') return;
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.applyLedgerFilter(chip.dataset.filter, contactId);
      });
    });

    // Edit contact
    document.getElementById('edit-contact-btn')?.addEventListener('click', () => {
      const contact = App.state.contacts.find(c => c.id === contactId);
      Router.navigate('add-contact', { contact });
    });

    // Delete contact
    document.getElementById('delete-contact-btn')?.addEventListener('click', () => {
      this.confirmDeleteContact(contactId);
    });

    // Edit/Delete transaction buttons
    document.querySelectorAll('.edit-tx-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tx = App.state.transactions.find(t => t.id === btn.dataset.txId);
        if (tx) Router.navigate('add-transaction', { contactId, transaction: tx });
      });
    });

    document.querySelectorAll('.delete-tx-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.confirmDeleteTransaction(btn.dataset.txId, contactId);
      });
    });

    // Export
    document.getElementById('export-contact-btn')?.addEventListener('click', () => {
      const contact = App.state.contacts.find(c => c.id === contactId);
      Export.exportContactCSV(contactId, App.state);
    });
  },

  applyLedgerFilter(filter, contactId) {
    const state = App.state;
    const sym = state.settings.currency_symbol || '₹';
    let txs = state.transactions.filter(t => t.contact_id === contactId);
    if (filter === 'gave') txs = txs.filter(t => t.type === 'you_gave');
    if (filter === 'got') txs = txs.filter(t => t.type === 'you_got');
    const txWithBalance = Storage.getTransactionsWithRunningBalance(txs);
    const container = document.getElementById('ledger-entries');
    if (!container) return;
    container.innerHTML = txWithBalance.length === 0
      ? '<div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-title">No transactions</div></div>'
      : txWithBalance.map(tx => this.getLedgerEntryHTML(tx, sym, state.settings.date_format)).join('');
    // Re-bind edit/delete buttons
    this.bindLedgerEvents(contactId);
  },

  bindAddFormEvents(existingContact = null) {
    document.getElementById('add-contact-back')?.addEventListener('click', () => Router.back());

    document.getElementById('save-contact-btn')?.addEventListener('click', async () => {
      const name = document.getElementById('contact-name-input').value.trim();
      const phone = document.getElementById('contact-phone-input').value.trim();
      const notes = document.getElementById('contact-notes-input').value.trim();
      const nameError = document.getElementById('name-error');

      // Validate
      if (!name || name.length < 2) {
        nameError.textContent = 'Name must be at least 2 characters';
        nameError.classList.remove('hidden');
        document.getElementById('contact-name-input').classList.add('error');
        return;
      }

      // Check duplicate (case-insensitive), skip current if editing
      const existing = App.state.contacts.find(c =>
        c.name.toLowerCase() === name.toLowerCase() && (!existingContact || c.id !== existingContact.id)
      );
      if (existing) {
        nameError.textContent = 'A contact with this name already exists';
        nameError.classList.remove('hidden');
        document.getElementById('contact-name-input').classList.add('error');
        return;
      }

      if (existingContact) {
        await Storage.updateContact(existingContact.id, { name, phone: phone || null, notes: notes || null });
        showToast('Contact updated', 'success');
      } else {
        const newContact = {
          id: generateUUID(),
          name, phone: phone || null, notes: notes || null,
          created_at: new Date().toISOString(),
          last_transaction_at: null
        };
        await Storage.addContact(newContact);
        showToast('Contact added', 'success');
      }

      await App.refresh();
      Router.back();
    });

    // Clear error on input
    document.getElementById('contact-name-input')?.addEventListener('input', () => {
      document.getElementById('name-error').classList.add('hidden');
      document.getElementById('contact-name-input').classList.remove('error');
    });
  },

  async confirmDeleteContact(contactId) {
    const contact = App.state.contacts.find(c => c.id === contactId);
    const txs = App.state.transactions.filter(t => t.contact_id === contactId);
    const balance = Storage.calculateBalance(txs);
    const sym = App.state.settings.currency_symbol || '₹';

    showModal(`
      <div class="modal-title">Delete Contact?</div>
      <p style="color:var(--text-secondary);font-size:13px;margin-bottom:12px;">
        You are about to delete <strong>${sanitize(contact.name)}</strong> and all ${txs.length} transaction${txs.length !== 1 ? 's' : ''}.
      </p>
      ${balance !== 0 ? `
        <div style="padding:10px 12px;background:var(--color-danger-light);border:1px solid var(--color-danger-border);border-radius:var(--radius-md);margin-bottom:12px;color:var(--color-danger);font-size:13px;">
          ⚠️ Outstanding balance: <strong>${formatCurrency(Math.abs(balance), sym)}</strong>
        </div>
      ` : ''}
      <p style="color:var(--text-secondary);font-size:12px;margin-bottom:16px;">This action cannot be undone.</p>
      <div class="modal-actions">
        <button class="btn btn-outline" id="cancel-delete-contact">Cancel</button>
        <button class="btn btn-danger" id="confirm-delete-contact">Yes, Delete</button>
      </div>
    `);

    document.getElementById('cancel-delete-contact').addEventListener('click', closeModal);
    document.getElementById('confirm-delete-contact').addEventListener('click', async () => {
      await Storage.deleteContact(contactId);
      closeModal();
      showToast('Contact deleted', 'info');
      await App.refresh();
      Router.navigate('contacts');
    });
  },

  async confirmDeleteTransaction(txId, contactId) {
    const tx = App.state.transactions.find(t => t.id === txId);
    const sym = App.state.settings.currency_symbol || '₹';

    showModal(`
      <div class="modal-title">Delete Transaction?</div>
      <p style="color:var(--text-secondary);font-size:13px;margin-bottom:16px;">
        Delete <strong>${tx.type === 'you_gave' ? 'gave' : 'got'} ${formatCurrency(tx.amount, sym)}</strong>
        ${tx.note ? ` — "${sanitize(tx.note)}"` : ''}?<br/>This cannot be undone.
      </p>
      <div class="modal-actions">
        <button class="btn btn-outline" id="cancel-delete-tx">Cancel</button>
        <button class="btn btn-danger" id="confirm-delete-tx">Delete</button>
      </div>
    `);

    document.getElementById('cancel-delete-tx').addEventListener('click', closeModal);
    document.getElementById('confirm-delete-tx').addEventListener('click', async () => {
      await Storage.deleteTransaction(txId);
      closeModal();
      showToast('Transaction deleted', 'info');
      await App.refresh();
      Router.navigate('contact-ledger', { contactId });
    });
  }
};
