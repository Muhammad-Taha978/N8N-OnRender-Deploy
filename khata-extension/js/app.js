// ============================================================
// APP.JS — Main Application Controller
// ============================================================

const App = {
  state: {
    contacts: [],
    transactions: [],
    reminders: [],
    settings: {}
  },

  async init() {
    // Load all data
    const data = await Storage.getAll();
    this.state = data;

    // Apply theme
    document.body.setAttribute('data-theme', data.settings.theme || 'light');

    // Render initial screen
    this.renderShell();
    Router.switchTab('dashboard');
  },

  /**
   * Render the app shell (header area + nav + content area)
   */
  renderShell() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div id="screen-header"></div>
      <div class="screen-content" id="screen-content"></div>
      <nav class="bottom-nav" id="bottom-nav">
        ${this.getNavHTML()}
      </nav>
    `;
    this.bindNavEvents();
  },

  getNavHTML() {
    const tabs = [
      { id: 'dashboard', icon: '⊞', label: 'Home' },
      { id: 'contacts',  icon: '👥', label: 'Contacts' },
      { id: 'reminders', icon: '🔔', label: 'Reminders' },
      { id: 'settings',  icon: '⚙', label: 'Settings' },
    ];
    return tabs.map(t => `
      <button class="nav-item" data-tab="${t.id}" title="${t.label}">
        <span class="nav-icon">${t.icon}</span>
        <span>${t.label}</span>
      </button>
    `).join('');
  },

  bindNavEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        Router.switchTab(btn.dataset.tab);
      });
    });
  },

  updateNavBar(activeTab) {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
  },

  /**
   * Render a specific screen into the content area
   */
  renderScreen(screen, params = {}) {
    const header = document.getElementById('screen-header');
    const content = document.getElementById('screen-content');
    if (!header || !content) return;

    // Reset scroll
    content.scrollTop = 0;

    switch(screen) {
      case 'dashboard':
        header.innerHTML = Dashboard.getHeaderHTML();
        content.innerHTML = Dashboard.getContentHTML(this.state);
        Dashboard.bindEvents();
        break;
      case 'contacts':
        header.innerHTML = Contacts.getHeaderHTML();
        content.innerHTML = Contacts.getContentHTML(this.state);
        Contacts.bindEvents();
        break;
      case 'contact-ledger':
        header.innerHTML = Contacts.getLedgerHeaderHTML(params.contactId, this.state);
        content.innerHTML = Contacts.getLedgerContentHTML(params.contactId, this.state);
        Contacts.bindLedgerEvents(params.contactId);
        break;
      case 'add-contact':
        header.innerHTML = Contacts.getAddHeaderHTML(!!params.contact);
        content.innerHTML = Contacts.getAddFormHTML(params.contact || null);
        Contacts.bindAddFormEvents(params.contact || null);
        break;
      case 'add-transaction':
        header.innerHTML = Transactions.getHeaderHTML(params.contactId, this.state);
        content.innerHTML = Transactions.getFormHTML(params.contactId, this.state, params.transaction || null);
        Transactions.bindFormEvents(params.contactId, params.transaction || null);
        break;
      case 'reminders':
        header.innerHTML = Reminders.getHeaderHTML();
        content.innerHTML = Reminders.getContentHTML(this.state);
        Reminders.bindEvents();
        break;
      case 'add-reminder':
        header.innerHTML = Reminders.getAddHeaderHTML();
        content.innerHTML = Reminders.getAddFormHTML(this.state);
        Reminders.bindAddFormEvents();
        break;
      case 'settings':
        header.innerHTML = Settings.getHeaderHTML();
        content.innerHTML = Settings.getContentHTML(this.state);
        Settings.bindEvents();
        break;
      default:
        content.innerHTML = '<div class="empty-state"><p>Screen not found</p></div>';
    }
  },

  /**
   * Refresh current screen (reload data + re-render)
   */
  async refresh() {
    const data = await Storage.getAll();
    this.state = data;
    this.renderScreen(Router.currentScreen, Router.params);
  }
};

// Start the app
document.addEventListener('DOMContentLoaded', () => App.init());
