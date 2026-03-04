// ============================================================
// TRANSACTIONS.JS — Add / Edit Transaction Form
// ============================================================

const Transactions = {

  getHeaderHTML(contactId, state) {
    const contact = state.contacts.find(c => c.id === contactId);
    return `
      <div class="app-header">
        <button class="back-btn" id="tx-back-btn">← Back</button>
        <div style="text-align:center;">
          <div class="header-title">Add Transaction</div>
          ${contact ? `<div class="header-subtitle">${sanitize(contact.name)}</div>` : ''}
        </div>
        <div></div>
      </div>
    `;
  },

  getFormHTML(contactId, state, existingTx = null) {
    const sym = state.settings.currency_symbol || '₹';
    const today = getTodayString();
    const tx = existingTx || {};
    const selectedType = tx.type || '';

    const paymentMethods = ['Cash', 'UPI', 'Bank Transfer', 'Cheque', 'Other'];

    return `
      <div class="p-16">

        <div class="transaction-type-toggle">
          <button class="type-btn gave ${selectedType === 'you_gave' ? 'selected' : ''}" id="type-gave">
            <span class="type-icon">📤</span>
            <span class="type-label">You Gave</span>
            <span class="type-desc">Money left your pocket</span>
          </button>
          <button class="type-btn got ${selectedType === 'you_got' ? 'selected' : ''}" id="type-got">
            <span class="type-icon">📥</span>
            <span class="type-label">You Got</span>
            <span class="type-desc">Money came to you</span>
          </button>
        </div>
        <div class="form-error hidden" id="type-error" style="margin-bottom:12px;">Please select a transaction type</div>

        <div class="form-group">
          <label class="form-label">Amount *</label>
          <div class="amount-input-wrapper">
            <span class="currency-prefix">${sanitize(sym)}</span>
            <input type="number" class="form-input" id="tx-amount" placeholder="0.00" min="0.01" max="99999999" step="0.01" value="${tx.amount || ''}" />
          </div>
          <div class="form-error hidden" id="amount-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label">Date *</label>
          <input type="date" class="form-input" id="tx-date" value="${tx.date || today}" />
          <div class="form-error hidden" id="date-error"></div>
        </div>

        <div class="form-group">
          <label class="form-label">Note (optional)</label>
          <input type="text" class="form-input" id="tx-note" placeholder="e.g. Rent, Loan, Goods..." value="${sanitize(tx.note || '')}" maxlength="300" />
          <div class="form-hint">Max 300 characters</div>
        </div>

        <div class="form-group">
          <label class="form-label">Payment Method</label>
          <select class="form-select" id="tx-payment">
            ${paymentMethods.map(m => `<option value="${m}" ${(tx.payment_method || 'Cash') === m ? 'selected' : ''}>${m}</option>`).join('')}
          </select>
        </div>

        <button class="btn btn-primary btn-full btn-lg mt-16" id="save-tx-btn" disabled>
          ${existingTx ? 'Save Changes' : 'Add Transaction'}
        </button>
      </div>
    `;
  },

  bindFormEvents(contactId, existingTx = null) {
    let selectedType = existingTx?.type || null;

    const saveBtn = document.getElementById('save-tx-btn');

    document.getElementById('tx-back-btn')?.addEventListener('click', () => Router.back());

    // Type selection
    const gaveBtn = document.getElementById('type-gave');
    const gotBtn = document.getElementById('type-got');

    const selectType = (type) => {
      selectedType = type;
      gaveBtn.classList.toggle('selected', type === 'you_gave');
      gotBtn.classList.toggle('selected', type === 'you_got');
      document.getElementById('type-error').classList.add('hidden');
      validateAndToggleSave();
    };

    gaveBtn.addEventListener('click', () => selectType('you_gave'));
    gotBtn.addEventListener('click', () => selectType('you_got'));

    const validateAndToggleSave = () => {
      const amount = document.getElementById('tx-amount').value;
      const amountErr = validateAmount(amount);
      saveBtn.disabled = !selectedType || !!amountErr;
    };

    document.getElementById('tx-amount')?.addEventListener('input', () => {
      const err = validateAmount(document.getElementById('tx-amount').value);
      const errEl = document.getElementById('amount-error');
      if (err && document.getElementById('tx-amount').value) {
        errEl.textContent = err;
        errEl.classList.remove('hidden');
      } else {
        errEl.classList.add('hidden');
      }
      validateAndToggleSave();
    });

    saveBtn.addEventListener('click', async () => {
      const amount = parseFloat(document.getElementById('tx-amount').value);
      const date = document.getElementById('tx-date').value;
      const note = document.getElementById('tx-note').value.trim();
      const payment_method = document.getElementById('tx-payment').value;

      // Final validations
      if (!selectedType) {
        document.getElementById('type-error').classList.remove('hidden');
        return;
      }
      const amountErr = validateAmount(String(amount));
      if (amountErr) {
        document.getElementById('amount-error').textContent = amountErr;
        document.getElementById('amount-error').classList.remove('hidden');
        return;
      }
      if (!date) {
        document.getElementById('date-error').textContent = 'Date is required';
        document.getElementById('date-error').classList.remove('hidden');
        return;
      }

      if (existingTx) {
        await Storage.updateTransaction(existingTx.id, { type: selectedType, amount, date, note: note || null, payment_method });
        showToast('Transaction updated', 'success');
      } else {
        const newTx = {
          id: generateUUID(),
          contact_id: contactId,
          type: selectedType,
          amount,
          date,
          note: note || null,
          payment_method,
          created_at: new Date().toISOString(),
          updated_at: null
        };
        await Storage.addTransaction(newTx);
        showToast('Transaction added ✓', 'success');
      }

      await App.refresh();
      Router.navigate('contact-ledger', { contactId });
    });
  }
};
