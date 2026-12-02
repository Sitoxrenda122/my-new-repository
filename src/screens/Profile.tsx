import { className, t } from '../i18n';
import { getState, logOut, setState } from '../store';
import { PACKS, orderedSubjects, subjectName, subjectProgress } from '../content';
import { Bar, Header, Row, go } from '../components/ui';
import { AccountForm } from './Onboarding';
import { disableNativeReminder, enableNativeReminder, isNative } from '../native';

export function Profile({ route }: { route: string[] }) {
  const s = getState();
  const u = s.user!;
  if (route[1] === 'edit')
    return <AccountForm initial={u} title={t('editProfile')} submitLabel={t('save')} back onDone={() => history.back()} />;
  const initials = u.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const subjects = orderedSubjects().filter((id) => u.subjects.includes(id) && PACKS[id]);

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

  return (
    <main class="page">
      <Header title={t('profile')} />
      <div class="me">
        <div class="me-badge" aria-hidden="true">{initials}</div>
        <div>
          <h2>{u.name}</h2>
          <p>{className(u.cls)}</p>
        </div>
      </div>
      <div class="list">
        <Row icon="book" title={u.school} sub={t('school')} />
        <Row icon="notes" title={u.email} sub={t('email')} />
        <Row icon="pencil" title={t('editProfile')} onClick={() => go('profile/edit')} />
      </div>

      <h2>{t('progressPerSubject')}</h2>
      {subjects.length ? (
        subjects.map((id) => (
          <div style={{ margin: '14px 0' }}>
            <div class="bar-label">
              <span>{subjectName(id)}</span>
              <span>{subjectProgress(id)}%</span>
            </div>
            <Bar value={subjectProgress(id)} />
          </div>
        ))
      ) : (
        <p class="note">{t('contentComing')}</p>
      )}

      <h2>{t('settings')}</h2>
      <div class="list">
        <Row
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
        <Row
          title={t('notifications')}
          sub={t('notifyDesc')}
          right={<button class={`toggle ${s.notify ? 'on' : ''}`} role="switch" aria-checked={s.notify} aria-label={t('notifications')} onClick={toggleNotify} />}
        />
        <Row
          title={t('logOut')}
          onClick={() => {
            if (confirm(t('logOutConfirm'))) {
              if (isNative) disableNativeReminder().catch(() => {});
              logOut();
              location.hash = '';
            }
          }}
        />
      </div>
      <p class="note" style={{ textAlign: 'center', marginTop: 24 }}>
        {t('free')}
      </p>
    </main>
  );
}
