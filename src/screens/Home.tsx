import { className, t } from '../i18n';
import { getState } from '../store';
import { PACKS, overallProgress, subjectName } from '../content';
import { Bar, Row, go } from '../components/ui';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? t('goodMorning') : h < 17 ? t('goodAfternoon') : t('goodEvening');
}

export function Home() {
  const s = getState();
  const user = s.user!;
  const progress = overallProgress();
  const mine = user.subjects.filter((id) => PACKS[id]);

  // Today's learning: next unread note per subject (max 3), then a quiz.
  const items: { title: string; sub: string; icon: 'notes' | 'pencil'; path: string }[] = [];
  for (const id of mine) {
    if (items.length >= 3) break;
    const read = s.notesRead[id] ?? [];
    const next = PACKS[id].notes.findIndex((_, i) => !read.includes(i));
    if (next >= 0)
      items.push({
        title: subjectName(id),
        sub: `${t('readNotes')} · ${PACKS[id].notes[next].topic}`,
        icon: 'notes',
        path: `study/${id}/notes/${next}`,
      });
  }
  if (mine.length) {
    const id = mine[new Date().getDate() % mine.length];
    items.push({ title: subjectName(id), sub: t('takeQuiz'), icon: 'pencil', path: `exercise/quiz/${id}` });
  }

  const last = s.last && PACKS[s.last.subject] ? s.last : null;
  let lastRow = null;
  if (last) {
    const p = PACKS[last.subject];
    const title =
      last.kind === 'notes' && last.topic != null
        ? p.notes[last.topic]?.topic ?? t('notes')
        : last.kind === 'cards'
          ? t('flashcards')
          : t('pastPapers');
    const path =
      last.kind === 'notes' ? `study/${last.subject}/notes/${last.topic ?? 0}` : `study/${last.subject}/${last.kind}`;
    lastRow = <Row icon={last.kind === 'notes' ? 'notes' : last.kind === 'cards' ? 'cards' : 'paper'} title={title} sub={subjectName(last.subject)} onClick={() => go(path)} />;
  }

  return (
    <main class="page">
      <h1 class="greet">
        {greeting()}, {user.name.split(' ')[0]}
      </h1>
      <p class="greet-sub">
        {className(user.cls)} · {user.school}
      </p>

      <h2>{t('todaysLearning')}</h2>
      <div class="list">
        {items.length ? (
          items.map((i) => <Row icon={i.icon} title={i.title} sub={i.sub} onClick={() => go(i.path)} />)
        ) : (
          <Row title={t('nothingYet')} muted onClick={() => go('study')} />
        )}
      </div>

      <h2>{t('yourProgress')}</h2>
      <div class="box">
        <p class="big-num">
          {progress}% <span>{t('complete')}</span>
        </p>
        <Bar value={progress} />
        <p class="note" style={{ margin: '8px 0 0' }}>
          {mine.map(subjectName).join(' · ') || '-'}
        </p>
      </div>

      <h2>{t('continueLeft')}</h2>
      <div class="list">{lastRow ?? <Row title={t('nothingYet')} muted onClick={() => go('study')} />}</div>
    </main>
  );
}
