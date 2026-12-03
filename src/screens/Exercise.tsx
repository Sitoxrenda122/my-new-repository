import { useMemo, useState } from 'preact/hooks';
import { t } from '../i18n';
import { addResult, getState, type ReviewItem } from '../store';
import { PACKS, orderedSubjects, shuffle, subjectName, type Question } from '../content';
import { grade } from '../exams/paper';
import { Mock } from './Mock';
import { Header, Row, Timer, go } from '../components/ui';

const LETTERS = 'ABCDEFGHIJ';

export function Exercise({ route }: { route: string[] }) {
  const [, kind, id] = route;
  if ((kind === 'quiz' || kind === 'mock') && id && PACKS[id])
    return kind === 'quiz' ? <Quiz id={id} key={route.join('/')} /> : <Mock id={id} key={route.join('/')} />;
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
                    <span class="pill">{grade(r.exam, pct)}</span>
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
          {pct}% · {t('grade')} <span class="pill">{grade(r.exam, pct)}</span>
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
        const written = it.max != null && it.correct.startsWith('• ');
        const ok = it.max != null ? it.got === it.max : it.given === it.correct;
        return (
          <div class="review">
            <p>
              <b>{i + 1}.</b> {it.q}
              {it.max != null && (
                <span class="note">
                  {' '}
                  ({it.got}/{it.max})
                </span>
              )}
            </p>
            <p class={ok ? 'ok' : 'bad'} style={{ whiteSpace: 'pre-wrap' }}>
              {t('yourAnswer')}: {it.given ?? (written ? t('answeredOnPaper') : t('noAnswer'))}
            </p>
            {!ok && !written && <p class="ok">{t('correct')}: {it.correct}</p>}
            {written && (
              <p class="note" style={{ whiteSpace: 'pre-wrap' }}>
                {t('markingPoints')}:{'\n'}
                {it.correct}
              </p>
            )}
            {it.explain && <p class="note">{it.explain}</p>}
          </div>
        );
      })}
    </main>
  );
}
