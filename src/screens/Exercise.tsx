import { useMemo, useState } from 'preact/hooks';
import { t } from '../i18n';
import { addResult, getState, type ReviewItem } from '../store';
import { PACKS, necta, orderedSubjects, shuffle, subjectName, type Question } from '../content';
import { Header, Row, Timer, go } from '../components/ui';

const LETTERS = 'ABCDEFGHIJ';

export function Exercise({ route }: { route: string[] }) {
  const [, kind, id] = route;
  if ((kind === 'quiz' || kind === 'mock') && id && PACKS[id])
    return kind === 'quiz' ? <Quiz id={id} key={location.hash} /> : <Mock id={id} key={location.hash} />;
  if (kind === 'quiz' || kind === 'mock') return <PickSubject kind={kind} />;
  if (kind === 'result' && id) return <ResultPage rid={id} />;
  return <Hub />;
}

function Hub() {
  const results = getState().results;
  return (
    <main class="page">
      <Header title={t('exercise')} />
      <div class="list">
        <Row icon="pencil" title={t('quiz')} sub={t('quizDesc')} onClick={() => go('exercise/quiz')} />
        <Row icon="clock" title={t('mock')} sub={t('mockDesc')} onClick={() => go('exercise/mock')} />
      </div>
      <h2>{t('pastResults')}</h2>
      <div class="list">
        {results.length ? (
          results.map((r) => {
            const pct = Math.round((r.score / r.total) * 100);
            return (
              <Row
                title={`${subjectName(r.subject)} · ${r.type === 'quiz' ? t('quiz') : t('mock')}`}
                sub={new Date(r.date).toLocaleString(getState().lang === 'sw' ? 'sw-TZ' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                right={
                  <span style={{ textAlign: 'right', fontWeight: 700 }}>
                    {r.score}/{r.total}
                    <br />
                    <span class="pill">{necta(pct)}</span>
                  </span>
                }
                onClick={() => go(`exercise/result/${r.id}`)}
              />
            );
          })
        ) : (
          <Row title={t('noResults')} muted />
        )}
      </div>
    </main>
  );
}

function PickSubject({ kind }: { kind: 'quiz' | 'mock' }) {
  return (
    <main class="page">
      <Header title={`${kind === 'quiz' ? t('quiz') : t('mock')} · ${t('chooseSubject')}`} back />
      <div class="list">
        {orderedSubjects()
          .filter((id) => PACKS[id])
          .map((id) => (
            <Row icon="book" title={subjectName(id)} onClick={() => go(`exercise/${kind}/${id}`)} />
          ))}
      </div>
    </main>
  );
}

function save(type: 'quiz' | 'mock', subject: string, review: ReviewItem[]) {
  const rid = Date.now().toString(36);
  addResult({
    id: rid,
    type,
    subject,
    score: review.filter((r) => r.given === r.correct).length,
    total: review.length,
    date: new Date().toISOString(),
    review,
  });
  location.replace(`#/exercise/result/${rid}`);
}

function mcReview(qs: Question[], answers: (number | null)[]): ReviewItem[] {
  return qs.map((q, i) => ({
    q: q.q,
    correct: q.options[q.answer],
    given: answers[i] == null ? null : q.options[answers[i]!],
    explain: q.explain,
  }));
}

function Quiz({ id }: { id: string }) {
  const qs = useMemo(() => shuffle(PACKS[id].questions).slice(0, 10), [id]);
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => qs.map(() => null));
  const finish = () => save('quiz', id, mcReview(qs, answers));
  const q = qs[i];
  return (
    <main class="page no-nav">
      <Header title={`${t('quiz')} · ${subjectName(id)}`} back />
      <div class="quiz-top">
        <span>
          {t('question')} {i + 1} {t('of')} {qs.length}
        </span>
        <Timer seconds={600} onEnd={() => { alert(t('timeUp')); finish(); }} />
      </div>
      <p class="qtext">{q.q}</p>
      {q.options.map((o, k) => (
        <button
          class={`opt ${answers[i] === k ? 'on' : ''}`}
          aria-pressed={answers[i] === k}
          onClick={() => setAnswers(answers.map((a, j) => (j === i ? k : a)))}
        >
          <b>{LETTERS[k]}.</b> <span>{o}</span>
        </button>
      ))}
      <div class="two" style={{ marginTop: 16 }}>
        <button class="btn plain" disabled={i === 0} onClick={() => setI(i - 1)}>
          {t('prev')}
        </button>
        {i + 1 < qs.length ? (
          <button class="btn" onClick={() => setI(i + 1)}>
            {t('next')}
          </button>
        ) : (
          <button class="btn" onClick={finish}>
            {t('finish')}
          </button>
        )}
      </div>
    </main>
  );
}

function Mock({ id }: { id: string }) {
  const p = PACKS[id];
  const qs = useMemo(() => shuffle(p.questions).slice(0, 20), [id]);
  // Section B: 5 matching items from flashcards, List B has 2 extra distractors.
  const { listA, listB } = useMemo(() => {
    const cards = shuffle(p.flashcards);
    const a = cards.slice(0, 5);
    return { listA: a, listB: shuffle(cards.slice(0, 7).map((c) => c.a)) };
  }, [id]);
  const [mc, setMc] = useState<(number | null)[]>(() => qs.map(() => null));
  const [mt, setMt] = useState<(number | null)[]>(() => listA.map(() => null));

  const finish = () => {
    const review = [
      ...mcReview(qs, mc),
      ...listA.map((c, i) => ({ q: c.q, correct: c.a, given: mt[i] == null ? null : listB[mt[i]!] })),
    ];
    save('mock', id, review);
  };
  const left = mc.filter((x) => x == null).length + mt.filter((x) => x == null).length;

  return (
    <main class="page no-nav">
      <Header title={`${t('mock')} · ${subjectName(id)}`} back />
      <div class="quiz-top">
        <span>NECTA · {qs.length + listA.length} {t('questions')}</span>
        <Timer seconds={45 * 60} onEnd={() => { alert(t('timeUp')); finish(); }} />
      </div>

      <p class="section-title">{t('sectionA')}</p>
      <p class="note">{t('sectionAInfo')}</p>
      {qs.map((q, i) => (
        <div class="review">
          <p class="qtext" style={{ fontSize: 18 }}>
            ({romanize(i + 1)}) {q.q}
          </p>
          {q.options.map((o, k) => (
            <button
              class={`opt ${mc[i] === k ? 'on' : ''}`}
              aria-pressed={mc[i] === k}
              onClick={() => setMc(mc.map((a, j) => (j === i ? k : a)))}
            >
              <b>{LETTERS[k]}.</b> <span>{o}</span>
            </button>
          ))}
        </div>
      ))}

      <p class="section-title">{t('sectionB')}</p>
      <p class="note">{t('sectionBInfo')}</p>
      <div class="box">
        <b>{t('listB')}</b>
        <ul class="listb">
          {listB.map((b, k) => (
            <li>
              <b>{LETTERS[k]}.</b> {b}
            </li>
          ))}
        </ul>
      </div>
      {listA.map((c, i) => (
        <label class="match">
          <span>
            <b>({romanize(i + 1)})</b> {c.q}
          </span>
          <select
            class="input"
            value={mt[i] ?? ''}
            onChange={(e) => {
              const v = (e.target as HTMLSelectElement).value;
              setMt(mt.map((a, j) => (j === i ? (v === '' ? null : Number(v)) : a)));
            }}
          >
            <option value="">{t('choose')}</option>
            {listB.map((_, k) => (
              <option value={k}>{LETTERS[k]}</option>
            ))}
          </select>
        </label>
      ))}

      <p class="note">
        {left} {t('unanswered')}
      </p>
      <button class="btn" onClick={() => confirm(t('submitConfirm')) && finish()}>
        {t('submit')}
      </button>
    </main>
  );
}

function romanize(n: number): string {
  const map: [number, string][] = [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}

function ResultPage({ rid }: { rid: string }) {
  const r = getState().results.find((x) => x.id === rid);
  if (!r) return <Hub />;
  const pct = Math.round((r.score / r.total) * 100);
  return (
    <main class="page no-nav">
      <Header title={`${subjectName(r.subject)} · ${r.type === 'quiz' ? t('quiz') : t('mock')}`} back />
      <div class="box" style={{ textAlign: 'center' }}>
        <div class="note">{t('score')}</div>
        <p class="score">
          {r.score}/{r.total}
        </p>
        <p style={{ margin: 0, fontWeight: 700 }}>
          {pct}% · {t('grade')} <span class="pill">{necta(pct)}</span>
        </p>
      </div>
      <button class="btn" onClick={() => location.replace(`#/exercise/${r.type}/${r.subject}`)}>
        {t('tryAgain')}
      </button>
      <button class="btn plain" onClick={() => go('exercise')}>
        {t('done')}
      </button>
      <h2>{t('correct')}</h2>
      {r.review.map((it, i) => {
        const ok = it.given === it.correct;
        return (
          <div class="review">
            <p>
              <b>{i + 1}.</b> {it.q}
            </p>
            <p class={ok ? 'ok' : 'bad'}>
              {t('yourAnswer')}: {it.given ?? t('noAnswer')}
            </p>
            {!ok && <p class="ok">{t('correct')}: {it.correct}</p>}
            {it.explain && <p class="note">{it.explain}</p>}
          </div>
        );
      })}
    </main>
  );
}
