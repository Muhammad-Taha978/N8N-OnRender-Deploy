// ============================================================
// BACKGROUND.JS — Service Worker (Manifest V3)
// ============================================================

// Listen for alarms (reminders)
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (!alarm.name.startsWith('reminder_')) return;

  const reminderId = alarm.name.replace('reminder_', '');

  // Get reminder data
  const result = await chrome.storage.local.get('reminders');
  const reminders = result.reminders || [];
  const reminder = reminders.find(r => r.id === reminderId);
  if (!reminder) return;

  // Get contact name
  const contactsResult = await chrome.storage.local.get('contacts');
  const contacts = contactsResult.contacts || [];
  const contact = contacts.find(c => c.id === reminder.contact_id);
  const contactName = contact?.name || 'a contact';

  // Check if notifications are enabled
  const settingsResult = await chrome.storage.local.get('settings');
  const settings = settingsResult.settings || {};
  if (settings.notifications_enabled === false) return;

  // Fire notification
  chrome.notifications.create('reminder_notif_' + reminderId, {
    type: 'basic',
    iconUrl: 'icons/icon48.png',
    title: '💰 Khata Reminder',
    message: reminder.message || `Follow up with ${contactName} about payment`,
    priority: 2
  });

  // Update reminder status to fired
  const updatedReminders = reminders.map(r =>
    r.id === reminderId ? { ...r, status: 'fired' } : r
  );
  await chrome.storage.local.set({ reminders: updatedReminders });
});

// On notification click — open popup (Chrome doesn't allow focusing popup directly, but this is standard handling)
chrome.notifications.onClicked.addListener((notifId) => {
  chrome.notifications.clear(notifId);
});

// On install — initialize default settings if not present
chrome.runtime.onInstalled.addListener(async () => {
  const result = await chrome.storage.local.get('settings');
  if (!result.settings) {
    await chrome.storage.local.set({
      settings: {
        currency_symbol: '₹',
        currency_code: 'INR',
        business_name: 'My Khata',
        theme: 'light',
        notifications_enabled: true,
        date_format: 'DD MMM YYYY'
      },
      contacts: [],
      transactions: [],
      reminders: []
    });
  }
});
