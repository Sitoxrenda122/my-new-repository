import { t } from '../i18n';
import { deleteAccount, getState, logOut, setState } from '../store';
import { removeAllMyPapers, resetPapersCache } from '../papers';
import { Header, Row } from '../components/ui';
import { disableNativeReminder, enableNativeReminder, isNative } from '../native';
import { isDark } from '../theme';

export function Settings() {
  const s = getState();

  // Re-schedule the Android reminder so its text follows the new language.
  const setLang = (lang: 'en' | 'sw') => {
    setState({ lang });
    if (isNative && s.notify) enableNativeReminder().catch(() => {});
  };

  const toggleNotify = async () => {
    if (isNative) {
      if (s.notify) {
        await disableNativeReminder();
        return setState({ notify: false });
      }
      return (await enableNativeReminder()) ? setState({ notify: true }) : alert(t('notifyBlocked'));
    }
    if (s.notify) return setState({ notify: false });
    if (!('Notification' in window)) return alert(t('notifyBlocked'));
    const perm = await Notification.requestPermission();
    if (perm === 'granted') setState({ notify: true });
    else alert(t('notifyBlocked'));
  };

  const dark = isDark();

  // Clears temporary files only. The offline copy of the app (Workbox precache) is kept,
  // otherwise the web version would stop working without internet.
  const clearCache = async () => {
    try {
      if ('caches' in window) {
        for (const name of await caches.keys()) if (!name.startsWith('workbox-precache')) await caches.delete(name);
      }
      sessionStorage.clear();
      localStorage.removeItem('shulevibes.reminded');
    } catch {
      /* nothing cached */
    }
    resetPapersCache();
    alert(t('cacheCleared'));
  };

  const leave = (action: () => void) => {
    if (isNative) disableNativeReminder().catch(() => {});
    action();
    location.hash = '';
  };

  return (
    <main class="page settings">
      <Header title={t('settings')} back />

      <h2>{t('language')}</h2>
      <div class="list">
        <Row
          icon="globe"
          title={t('language')}
          right={
            <span class="seg">
              <button class={s.lang === 'en' ? 'on' : ''} aria-pressed={s.lang === 'en'} onClick={() => setLang('en')}>
                EN
              </button>
              <button class={s.lang === 'sw' ? 'on' : ''} aria-pressed={s.lang === 'sw'} onClick={() => setLang('sw')}>
                SW
              </button>
            </span>
          }
        />
      </div>

      <h2>{t('preferences')}</h2>
      <div class="list">
        <Row
          icon="bell"
          title={t('notifications')}
          sub={t('notifyDesc')}
          right={<button class={`toggle ${s.notify ? 'on' : ''}`} role="switch" aria-checked={s.notify} aria-label={t('notifications')} onClick={toggleNotify} />}
        />
        <Row
          icon="moon"
          title={t('darkMode')}
          sub={s.theme === 'auto' ? t('darkModeDesc') : undefined}
          right={
            <button
              class={`toggle ${dark ? 'on' : ''}`}
              role="switch"
              aria-checked={dark}
              aria-label={t('darkMode')}
              onClick={() => setState({ theme: dark ? 'light' : 'dark' })}
            />
          }
        />
        <Row icon="broom" title={t('clearCache')} sub={t('clearCacheDesc')} right={<button class="yellow-btn" onClick={clearCache}>{t('clear')}</button>} />
      </div>

      <h2>{t('account')}</h2>
      <div class="list">
        <Row icon="logout" title={t('logOut')} danger onClick={() => confirm(t('logOutConfirm')) && leave(logOut)} />
        <Row icon="trash" title={t('deleteAccount')} danger onClick={() => confirm(t('deleteConfirm')) && (removeAllMyPapers(), leave(deleteAccount))} />
      </div>
    </main>
  );
}
