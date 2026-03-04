// ============================================================
// REMINDERS.JS — Payment Reminders Screen
// ============================================================

const Reminders = {

  getHeaderHTML() {
    return `
      <div class="app-header">
        <div class="header-title">Reminders</div>
        <button class="btn btn-primary btn-sm" id="reminders-add-btn">+ Add</button>
      </div>
    `;
  },

  getContentHTML(state) {
    const { reminders, contacts } = state;
    const pending = reminders.filter(r => r.status === 'pending').sort((a, b) => new Date(a.remind_at) - new Date(b.remind_at));
    const fired = reminders.filter(r => r.status === 'fired').sort((a, b) => new Date(b.remind_at) - new Date(a.remind_at));

    if (reminders.length === 0) {
      return `
        <div class="empty-state">
          <div class="empty-state-icon">🔔</div>
          <div class="empty-state-title">No reminders</div>
          <div class="empty-state-text">Set reminders to follow up on payments</div>
          <button class="btn btn-primary mt-12" id="empty-reminder-btn">+ Set Reminder</button>
        </div>
      `;
    }

    const getContactName = (id) => {
      const c = contacts.find(c => c.id === id);
      return c ? c.name : 'Unknown Contact';
    };

    return `
      ${pending.length > 0 ? `
        <div class="section-header"><span class="section-title">Upcoming (${pending.length})</span></div>
        ${pending.map(r => this.getReminderCardHTML(r, getContactName(r.contact_id), 'pending')).join('')}
      ` : ''}
      ${fired.length > 0 ? `
        <div class="section-header"><span class="section-title">Past Reminders</span></div>
        ${fired.slice(0, 5).map(r => this.getReminderCardHTML(r, getContactName(r.contact_id), 'fired')).join('')}
      ` : ''}
    `;
  },

  getReminderCardHTML(reminder, contactName, status) {
    const dt = new Date(reminder.remind_at);
    const dateStr = `${dt.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })} at ${dt.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' })}`;

    return `
      <div class="reminder-card ${status}" data-reminder-id="${reminder.id}" style="margin: 0 12px 8px;">
        <div class="reminder-icon">${status === 'pending' ? '⏰' : '✅'}</div>
        <div class="reminder-info">
          <div class="reminder-contact">${sanitize(contactName)}</div>
          <div class="reminder-message">${sanitize(reminder.message)}</div>
          <div class="reminder-time ${status}">${status === 'fired' ? '✓ ' : ''}${dateStr}</div>
        </div>
        <button class="reminder-delete-btn" data-reminder-id="${reminder.id}">✕</button>
      </div>
    `;
  },

  getAddHeaderHTML() {
    return `
      <div class="app-header">
        <button class="back-btn" id="reminder-back-btn">← Back</button>
        <div class="header-title">New Reminder</div>
        <div></div>
      </div>
    `;
  },

  getAddFormHTML(state) {
    const { contacts } = state;
    const today = getTodayString();
    return `
      <div class="p-16">
        <div class="form-group">
          <label class="form-label">Contact *</label>
          <select class="form-select" id="reminder-contact">
            <option value="">Select a contact...</option>
            ${contacts.map(c => `<option value="${c.id}">${sanitize(c.name)}</option>`).join('')}
          </select>
          <div class="form-error hidden" id="reminder-contact-error">Please select a contact</div>
        </div>
        <div class="form-group">
          <label class="form-label">Reminder Date *</label>
          <input type="date" class="form-input" id="reminder-date" min="${today}" value="${today}" />
          <div class="form-error hidden" id="reminder-date-error"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Reminder Time *</label>
          <input type="time" class="form-input" id="reminder-time" value="09:00" />
        </div>
        <div class="form-group">
          <label class="form-label">Message</label>
          <input type="text" class="form-input" id="reminder-message" placeholder="Follow up about payment..." maxlength="150" />
          <div class="form-hint">Max 150 chars. Leave blank for default message.</div>
        </div>
        <button class="btn btn-primary btn-full btn-lg mt-16" id="save-reminder-btn">Set Reminder</button>
      </div>
    `;
  },

  bindEvents() {
    document.getElementById('reminders-add-btn')?.addEventListener('click', () => Router.navigate('add-reminder'));
    document.getElementById('empty-reminder-btn')?.addEventListener('click', () => Router.navigate('add-reminder'));

    document.querySelectorAll('.reminder-delete-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        await Storage.deleteReminder(btn.dataset.reminderId);
        showToast('Reminder deleted', 'info');
        await App.refresh();
      });
    });
  },

  bindAddFormEvents() {
    document.getElementById('reminder-back-btn')?.addEventListener('click', () => Router.back());

    document.getElementById('save-reminder-btn')?.addEventListener('click', async () => {
      const contactId = document.getElementById('reminder-contact').value;
      const date = document.getElementById('reminder-date').value;
      const time = document.getElementById('reminder-time').value;
      const message = document.getElementById('reminder-message').value.trim();

      // Validate
      if (!contactId) {
        document.getElementById('reminder-contact-error').classList.remove('hidden');
        return;
      }
      if (!date || !time) {
        document.getElementById('reminder-date-error').textContent = 'Date and time required';
        document.getElementById('reminder-date-error').classList.remove('hidden');
        return;
      }

      const remindAt = new Date(`${date}T${time}:00`);
      if (remindAt <= new Date()) {
        document.getElementById('reminder-date-error').textContent = 'Reminder must be in the future';
        document.getElementById('reminder-date-error').classList.remove('hidden');
        return;
      }

      const contact = App.state.contacts.find(c => c.id === contactId);
      const defaultMsg = `Follow up with ${contact?.name || 'contact'} about payment`;

      const reminder = {
        id: generateUUID(),
        contact_id: contactId,
        remind_at: remindAt.toISOString(),
        message: message || defaultMsg,
        status: 'pending',
        created_at: new Date().toISOString()
      };

      await Storage.addReminder(reminder);

      // Schedule Chrome alarm
      const delayInMinutes = (remindAt.getTime() - Date.now()) / 60000;
      chrome.alarms.create('reminder_' + reminder.id, { delayInMinutes });

      showToast('Reminder set ✓', 'success');
      await App.refresh();
      Router.navigate('reminders');
    });
  }
};
