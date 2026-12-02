import { className, t } from '../i18n';
import { getState } from '../store';
import { PACKS, orderedSubjects, subjectName, subjectProgress } from '../content';
import { Bar, Header, Row, go } from '../components/ui';
import { AccountForm } from './Onboarding';
import { Settings } from './Settings';

export function Profile({ route }: { route: string[] }) {
  const s = getState();
  const u = s.user!;
  if (route[1] === 'edit')
    return <AccountForm initial={u} title={t('editProfile')} submitLabel={t('save')} back onDone={() => history.back()} />;
  if (route[1] === 'settings') return <Settings />;
  const initials = u.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const subjects = orderedSubjects().filter((id) => u.subjects.includes(id) && PACKS[id]);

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

      <div class="list" style={{ marginTop: 24 }}>
        <Row icon="gear" title={t('settings')} onClick={() => go('profile/settings')} />
      </div>
      <p class="note" style={{ textAlign: 'center', marginTop: 24 }}>
        {t('free')}
      </p>
    </main>
  );
}
