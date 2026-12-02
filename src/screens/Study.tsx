import { useEffect, useState } from 'preact/hooks';
import { t } from '../i18n';
import { getState, markCardSeen, markNoteRead, setState } from '../store';
import { PACKS, PAPER_YEARS, loadPapers, orderedSubjects, subjectName, subjectProgress } from '../content';
import { Bar, Header, Row, go } from '../components/ui';

export function Study({ route }: { route: string[] }) {
  const [, id, kind, arg] = route;
  if (!id) return <SubjectList />;
  if (kind === 'notes' && arg != null) return <NotePage id={id} topic={Number(arg)} />;
  if (kind === 'notes') return <NotesList id={id} />;
  if (kind === 'cards') return <Flashcards id={id} />;
  if (kind === 'papers') return <Papers id={id} />;
  return <Subject id={id} />;
}

function SubjectList() {
  return (
    <main class="page">
      <Header title={t('study')} />
      <div class="list">
        {orderedSubjects()
          .filter((id) => PACKS[id] || getState().user?.subjects.includes(id))
          .map((id) =>
          PACKS[id] ? (
            <Row icon="book" title={subjectName(id)} sub={`${t('formLevel')} · ${subjectProgress(id)}%`} onClick={() => go(`study/${id}`)} />
          ) : (
            <Row icon="book" title={subjectName(id)} sub={`${t('pastPapers')} · ${t('contentComing')}`} onClick={() => go(`study/${id}`)} muted />
          ),
        )}
      </div>
    </main>
  );
}

function Subject({ id }: { id: string }) {
  const p = PACKS[id];
  const read = getState().notesRead[id]?.length ?? 0;
  return (
    <main class="page">
      <Header title={subjectName(id)} back />
      {p && (
        <div class="box">
          <div class="bar-label">
            <span>{t('yourProgress')}</span>
            <span>{subjectProgress(id)}%</span>
          </div>
          <Bar value={subjectProgress(id)} />
        </div>
      )}
      <div class="list">
        <Row icon="paper" title={t('pastPapers')} sub={t('papersRange')} onClick={() => go(`study/${id}/papers`)} />
        {p ? (
          <>
            <Row icon="notes" title={t('notes')} sub={`${read}/${p.notes.length} ${t('topics')}`} onClick={() => go(`study/${id}/notes`)} />
            <Row icon="cards" title={t('flashcards')} sub={`${p.flashcards.length} ${t('cards')}`} onClick={() => go(`study/${id}/cards`)} />
          </>
        ) : (
          <Row icon="notes" title={t('notes')} sub={t('contentComing')} muted />
        )}
      </div>
    </main>
  );
}

function NotesList({ id }: { id: string }) {
  const p = PACKS[id];
  if (!p) return <Subject id={id} />;
  const read = getState().notesRead[id] ?? [];
  return (
    <main class="page">
      <Header title={`${t('notes')} · ${subjectName(id)}`} back />
      <div class="list">
        {p.notes.map((n, i) => (
          <Row
            icon="notes"
            title={n.topic}
            sub={read.includes(i) ? t('read') : undefined}
            onClick={() => go(`study/${id}/notes/${i}`)}
          />
        ))}
      </div>
    </main>
  );
}

function NotePage({ id, topic }: { id: string; topic: number }) {
  const p = PACKS[id];
  const note = p?.notes[topic];
  useEffect(() => {
    if (note) markNoteRead(id, topic);
  }, [id, topic]);
  if (!note) return <NotesList id={id} />;
  const hasNext = topic + 1 < p.notes.length;
  return (
    <main class="page">
      <Header title={subjectName(id)} back />
      <h2 style={{ fontSize: 22 }}>{note.topic}</h2>
      <ul class="points">
        {note.points.map((pt) => (
          <li>{pt}</li>
        ))}
      </ul>
      {hasNext ? (
        <button class="btn" onClick={() => go(`study/${id}/notes/${topic + 1}`)}>
          {t('next')}: {p.notes[topic + 1].topic}
        </button>
      ) : (
        <button class="btn" onClick={() => go(`exercise/quiz/${id}`)}>
          {t('takeQuiz')}
        </button>
      )}
    </main>
  );
}

function Flashcards({ id }: { id: string }) {
  const p = PACKS[id];
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => setState({ last: { subject: id, kind: 'cards', topic: 0 } }), [id]);
  if (!p) return <Subject id={id} />;
  const card = p.flashcards[i];
  const move = (d: number) => {
    setFlipped(false);
    setI((i + d + p.flashcards.length) % p.flashcards.length);
  };
  return (
    <main class="page">
      <Header title={`${t('flashcards')} · ${subjectName(id)}`} back />
      <p class="note">
        {i + 1} {t('of')} {p.flashcards.length} · {t('tapToFlip')}
      </p>
      <button class={`flash ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)} aria-live="polite">
        <small>{flipped ? t('correct') : t('question')}</small>
        {flipped ? card.a : card.q}
      </button>
      <div class="two">
        <button class="btn plain" onClick={() => move(-1)}>
          {t('prev')}
        </button>
        <button
          class="btn"
          onClick={() => {
            markCardSeen(id, i);
            move(1);
          }}
        >
          {flipped ? t('gotIt') : t('next')}
        </button>
      </div>
    </main>
  );
}

function Papers({ id }: { id: string }) {
  const [papers, setPapers] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    loadPapers().then((all) => setPapers(all[id] ?? {}));
    if (PACKS[id]) setState({ last: { subject: id, kind: 'papers' } });
  }, [id]);
  return (
    <main class="page">
      <Header title={`${t('pastPapers')} · ${subjectName(id)}`} back />
      <div class="list">
        {PAPER_YEARS.map((y) => {
          const url = papers?.[String(y)];
          return url ? (
            <Row icon="paper" title={`NECTA ${y}`} onClick={() => window.open('/' + url.replace(/^\//, ''), '_blank')} />
          ) : (
            <Row icon="paper" title={`NECTA ${y}`} sub={t('notAdded')} muted />
          );
        })}
      </div>
    </main>
  );
}
