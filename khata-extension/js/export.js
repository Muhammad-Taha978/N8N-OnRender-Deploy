// ============================================================
// EXPORT.JS — CSV Export Functionality
// ============================================================

const Export = {

  /**
   * Export all data to CSV
   */
  async exportAllCSV(state) {
    const { contacts, transactions, settings } = state;
    const sym = settings.currency_symbol || '₹';
    const dateFormat = settings.date_format || 'DD MMM YYYY';

    const headers = ['contact_name', 'contact_phone', 'transaction_date', 'transaction_type',
                     'amount', 'currency', 'payment_method', 'note', 'running_balance', 'exported_at'];

    const rows = [];
    const exportedAt = new Date().toISOString();

    for (const contact of contacts) {
      const txs = transactions.filter(t => t.contact_id === contact.id);
      const txWithBalance = Storage.getTransactionsWithRunningBalance(txs);
      for (const tx of txWithBalance) {
        rows.push([
          this.csvEscape(contact.name),
          this.csvEscape(contact.phone || ''),
          tx.date,
          tx.type,
          formatForCSV(tx.amount),
          settings.currency_code || 'INR',
          tx.payment_method || 'Cash',
          this.csvEscape(tx.note || ''),
          formatForCSV(tx.running_balance),
          exportedAt
        ]);
      }
    }

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const today = getTodayString();
    this.downloadCSV(csv, `khata_export_${today}.csv`);
    showToast(`Exported ${rows.length} transactions`, 'success');
  },

  /**
   * Export single contact to CSV
   */
  exportContactCSV(contactId, state) {
    const { contacts, transactions, settings } = state;
    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return;

    const headers = ['date', 'type', 'amount', 'payment_method', 'note', 'running_balance'];
    const txs = transactions.filter(t => t.contact_id === contactId);
    const txWithBalance = Storage.getTransactionsWithRunningBalance(txs);

    const rows = txWithBalance.map(tx => [
      tx.date,
      tx.type,
      formatForCSV(tx.amount),
      tx.payment_method || 'Cash',
      this.csvEscape(tx.note || ''),
      formatForCSV(tx.running_balance)
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const safeName = contact.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    this.downloadCSV(csv, `khata_${safeName}_${getTodayString()}.csv`);
    showToast(`Exported ${rows.length} transactions for ${contact.name}`, 'success');
  },

  csvEscape(str) {
    if (str === null || str === undefined) return '';
    const s = String(str);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  },

  downloadCSV(csv, filename) {
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
};
