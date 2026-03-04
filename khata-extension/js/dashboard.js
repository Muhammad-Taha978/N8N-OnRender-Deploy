// ============================================================
// DASHBOARD.JS — Home Screen
// ============================================================

const Dashboard = {

  getHeaderHTML() {
    return `
      <div class="app-header">
        <div>
          <div class="header-title">Khata Extension</div>
          <div class="header-subtitle">Your money, your records</div>
        </div>
      </div>
    `;
  },

  getContentHTML(state) {
    const { contacts, transactions, settings } = state;
    const sym = settings.currency_symbol || '₹';

    // Calculate totals
    let totalReceivable = 0, totalPayable = 0, txToday = 0;
    const today = getTodayString();

    const contactsWithBalance = contacts.map(contact => {
      const contactTxs = transactions.filter(t => t.contact_id === contact.id);
      const balance = Storage.calculateBalance(contactTxs);
      if (balance > 0) totalReceivable += balance;
      if (balance < 0) totalPayable += Math.abs(balance);
      return { ...contact, balance };
    });

    txToday = transactions.filter(t => t.date === today).length;
    const netBalance = totalReceivable - totalPayable;

    // Sort contacts
    const sorted = [...contactsWithBalance].sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));
    const active = sorted.filter(c => c.balance !== 0);
    const settled = sorted.filter(c => c.balance === 0);

    // Greeting
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    return `
      <div class="dashboard-summary">
        <div class="dashboard-greeting">${greeting} 👋</div>
        <div class="dashboard-business-name">${sanitize(settings.business_name || 'My Khata')}</div>
        <div class="summary-cards">
          <div class="summary-card">
            <div class="summary-card-label">To Receive</div>
            <div class="summary-card-amount">${formatCurrency(totalReceivable, sym)}</div>
          </div>
          <div class="summary-card">
            <div class="summary-card-label">To Pay</div>
            <div class="summary-card-amount">${formatCurrency(totalPayable, sym)}</div>
          </div>
          <div class="summary-card net">
            <div class="summary-card-label">Net Balance</div>
            <div class="summary-card-amount ${netBalance >= 0 ? 'net-positive' : 'net-negative'}">
              ${netBalance >= 0 ? '+' : '-'}${formatCurrency(Math.abs(netBalance), sym)}
            </div>
          </div>
        </div>
      </div>

      <div class="quick-stats">
        <div class="quick-stat">
          <div class="quick-stat-value">${contacts.length}</div>
          <div class="quick-stat-label">Contacts</div>
        </div>
        <div class="quick-stat">
          <div class="quick-stat-value">${transactions.length}</div>
          <div class="quick-stat-label">Total Txns</div>
        </div>
        <div class="quick-stat">
          <div class="quick-stat-value">${txToday}</div>
          <div class="quick-stat-label">Today</div>
        </div>
      </div>

      ${contacts.length === 0 ? this.getEmptyState() : `
        <div class="section-header">
          <span class="section-title">Active Accounts (${active.length})</span>
          <button class="btn btn-primary btn-sm" id="dash-add-contact-btn">+ Add Contact</button>
        </div>

        <div class="contact-list" id="dashboard-contact-list">
          ${active.length === 0
            ? `<div style="padding: 16px; text-align:center; color:var(--text-muted); font-size:13px;">All accounts are settled 🎉</div>`
            : active.map(c => this.getContactCardHTML(c, sym)).join('')}
        </div>

        ${settled.length > 0 ? `
          <div style="padding: 0 12px 12px;">
            <button class="settled-toggle" id="settled-toggle">
              📁 ${settled.length} Settled Account${settled.length > 1 ? 's' : ''} — Click to view
            </button>
            <div id="settled-list" class="hidden" style="margin-top:8px;">
              ${settled.map(c => this.getContactCardHTML(c, sym)).join('')}
            </div>
          </div>
        ` : ''}
      `}
    `;
  },

  getContactCardHTML(contact, sym) {
    const balance = contact.balance;
    const balanceClass = balance > 0 ? 'positive' : balance < 0 ? 'negative' : 'zero';
    const balanceLabel = balance > 0 ? 'will receive' : balance < 0 ? 'will pay' : 'settled';
    const lastTx = contact.last_transaction_at ? getRelativeTime(contact.last_transaction_at) : 'No transactions';

    return `
      <div class="contact-card" data-contact-id="${contact.id}">
        <div class="contact-avatar">${getInitials(contact.name)}</div>
        <div class="contact-info">
          <div class="contact-name">${sanitize(contact.name)}</div>
          <div class="contact-meta">${lastTx}</div>
        </div>
        <div class="contact-balance">
          <div class="balance-amount ${balanceClass}">${formatCurrency(Math.abs(balance), sym)}</div>
          <div class="balance-label ${balanceClass}">${balanceLabel}</div>
        </div>
        <button class="quick-add-btn" data-contact-id="${contact.id}" title="Add transaction" style="z-index:2;">+</button>
      </div>
    `;
  },

  getEmptyState() {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">📒</div>
        <div class="empty-state-title">Your Khata is empty</div>
        <div class="empty-state-text">Add your first contact to start tracking money</div>
        <button class="btn btn-primary mt-12" id="dash-add-contact-btn">+ Add First Contact</button>
      </div>
    `;
  },

  bindEvents() {
    // Contact card clicks
    document.querySelectorAll('.contact-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('quick-add-btn')) return;
        Router.navigate('contact-ledger', { contactId: card.dataset.contactId });
      });
    });

    // Quick add buttons
    document.querySelectorAll('.quick-add-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        Router.navigate('add-transaction', { contactId: btn.dataset.contactId });
      });
    });

    // Add contact buttons
    document.querySelectorAll('#dash-add-contact-btn').forEach(btn => {
      btn.addEventListener('click', () => Router.navigate('add-contact'));
    });

    // Settled toggle
    const settledToggle = document.getElementById('settled-toggle');
    if (settledToggle) {
      settledToggle.addEventListener('click', () => {
        const list = document.getElementById('settled-list');
        list.classList.toggle('hidden');
        settledToggle.textContent = list.classList.contains('hidden')
          ? settledToggle.textContent.replace('▲', '').trim() + ' ▼'
          : '▲ ' + settledToggle.textContent.replace('▼', '').replace('▲','').trim();
      });
    }
  }
};
