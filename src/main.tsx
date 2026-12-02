import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { getState, today } from './store';
import { t } from './i18n';
import './styles.css';

render(<App />, document.getElementById('app')!);

registerSW({ immediate: true });

// Evening reminder: if notifications are on and the learner hasn't studied today.
async function remind() {
  const s = getState();
  if (!s.user || !s.notify || s.lastStudyDay === today()) return;
  if (new Date().getHours() < 17) return;
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (localStorage.getItem('shulevibes.reminded') === today()) return;
  localStorage.setItem('shulevibes.reminded', today());
  const reg = await navigator.serviceWorker?.ready;
  const opts = { body: t('reminderBody'), icon: '/icon-192.png' };
  if (reg) reg.showNotification(t('reminderTitle'), opts);
  else new Notification(t('reminderTitle'), opts);
}
remind().catch(() => {});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') remind().catch(() => {});
});
