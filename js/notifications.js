// notifications.js — einfache Vordergrund-Benachrichtigungen (kein Server, daher kein echter Push)
async function requestNotificationPermission() {
  if (!('Notification' in window)) return 'nicht-unterstuetzt';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return await Notification.requestPermission();
}

function notify(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    showToast(`${title} — ${body}`);
    return;
  }
  try {
    new Notification(title, { body, icon: 'icons/icon-192.png' });
  } catch (e) {
    showToast(`${title} — ${body}`);
  }
}
