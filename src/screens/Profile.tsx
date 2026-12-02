import { className, t } from '../i18n';
import { getState, logOut, setState } from '../store';
import { PACKS, orderedSubjects, subjectName, subjectProgress } from '../content';
import { Bar, Header, Row } from '../components/ui';

export function Profile() {
  const s = getState();
  const u = s.user!;
  const subjects = orderedSubjects().filter((id) => u.subjects.includes(id) && PACKS[id]);

  const toggleNotify = async () => {
    if (s.notify) return setState({ notify: false });
    if (!('Notification' in window)) return alert(t('notifyBlocked'));
    const perm = await Notification.requestPermission();
    if (perm === 'granted') setState({ notify: true });
    else alert(t('notifyBlocked'));
  };

  return (
    <main class="page">
      <Header title={t('profile')} />
      <div class="list">
        <Row icon="user" title={u.name} sub={t('name')} />
        <Row icon="book" title={u.school} sub={t('school')} />
        <Row icon="pencil" title={className(u.cls)} sub={t('class')} />
        <Row icon="notes" title={u.email} sub={t('email')} />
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
              <button class={s.lang === 'en' ? 'on' : ''} aria-pressed={s.lang === 'en'} onClick={() => setState({ lang: 'en' })}>
                EN
              </button>
              <button class={s.lang === 'sw' ? 'on' : ''} aria-pressed={s.lang === 'sw'} onClick={() => setState({ lang: 'sw' })}>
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
