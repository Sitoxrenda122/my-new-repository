import { useState } from 'preact/hooks';
import { t } from '../i18n';
import { addResult, type ReviewItem } from '../store';
import { PACKS, subjectName } from '../content';
import { Header, Timer } from '../components/ui';
import { buildPaper, writtenMarks, type ExamId, type Paper, type Section } from '../exams/paper';

const LETTERS = 'ABCDEFGHIJ';

/** Which NECTA exam a pack prepares for. */
export function examForPack(level: string): ExamId {
  return level === 'alevel' ? 'acsee' : level === 'primary' ? 'psle' : 'csee';
}

// A paper in progress is saved after every change, so a phone call or the app being closed loses nothing.
type Draft = {
  paper: Paper;
  startedAt: number;
  mc: Record<string, number>; // `${section}-${item}` -> option / List B index
  text: Record<string, string>; // written answers
  chosen: Record<string, boolean>; // long questions the learner chose to answer
  ticks: Record<string, number[]>; // marking points ticked while self-marking
  stage: 'sit' | 'mark';
};
const draftKey = (id: string) => `shulevibes.mock.${id}`;

function loadDraft(id: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey(id)) || 'null') as Draft | null;
    return d && d.paper?.sections ? d : null;
  } catch {
    return null;
  }
}

function storeDraft(id: string, d: Draft | null) {
  try {
    if (d) localStorage.setItem(draftKey(id), JSON.stringify(d));
    else localStorage.removeItem(draftKey(id));
  } catch {
    /* storage full or blocked: the paper still works, it just won't survive a restart */
  }
}

/** Question numbers as on the NECTA paper: one number per MCQ/matching block, one per written question. */
function numbering(paper: Paper): number[][] {
  let n = 1;
  return paper.sections.map((s) => (s.kind === 'mcq' || s.kind === 'match' ? [n++] : s.items.map(() => n++)));
}

export function Mock({ id }: { id: string }) {
  const pack = PACKS[id];
  const [resumed] = useState(() => !!loadDraft(id));
  const [d, setD] = useState<Draft | null>(() => {
    const old = loadDraft(id);
    if (old) return old;
    const paper = buildPaper(examForPack(pack.level), pack);
    if (!paper) return null;
    const fresh: Draft = { paper, startedAt: Date.now(), mc: {}, text: {}, chosen: {}, ticks: {}, stage: 'sit' };
    storeDraft(id, fresh);
    return fresh;
  });

  if (!d) {
    return (
      <main class="page no-nav">
        <Header title={`${t('mock')} · ${subjectName(id)}`} back />
        <p class="note">{t('paperComing')}</p>
      </main>
    );
  }

  const update = (patch: Partial<Draft>) => {
    const next = { ...d, ...patch };
    storeDraft(id, next);
    setD(next);
  };

  const hasWritten = d.paper.sections.some((s) => s.kind === 'short' || s.kind === 'long');
  const submit = () => (hasWritten ? update({ stage: 'mark' }) : finish(d));
  const finish = (dr: Draft) => {
    storeDraft(id, null);
    saveResult(id, dr);
  };

  return d.stage === 'mark' ? <MarkPaper d={d} update={update} onDone={() => finish(d)} /> : (
    <SitPaper d={d} update={update} resumed={resumed} onSubmit={submit} />
  );
}

function SitPaper({ d, update, resumed, onSubmit }: { d: Draft; update: (p: Partial<Draft>) => void; resumed: boolean; onSubmit: () => void }) {
  const { paper } = d;
  const nums = numbering(paper);
  const left = Math.max(1, Math.round(paper.minutes * 60 - (Date.now() - d.startedAt) / 1000));
  const unanswered = paper.sections.reduce((n, s, si) => {
    if (s.kind === 'mcq' || s.kind === 'match') return n + s.items.filter((_, ii) => d.mc[`${si}-${ii}`] == null).length;
    return n;
  }, 0);
  const hrs = paper.minutes / 60;

  let lastSection = '';
  return (
    <main class="page no-nav">
      <Header title={`${t('mock')} · ${subjectName(paper.subject)}`} back />
      <div class="box paper-head">
        <b>
          NECTA {paper.exam.toUpperCase()} {paper.code ?? ''} · {subjectName(paper.subject)}
        </b>
        <span class="note">
          {Number.isInteger(hrs) ? hrs : hrs.toFixed(1)} {t('hoursWord')} · {paper.totalMarks} {t('marksWord')}
        </span>
      </div>
      <div class="quiz-top">
        <span>{resumed ? t('resumedPaper') : ''}</span>
        <Timer seconds={left} onEnd={() => { alert(t('timeUp')); onSubmit(); }} />
      </div>

      {paper.sections.map((s, si) => {
        const header = s.id !== lastSection;
        lastSection = s.id;
        const sectionMarks = paper.sections
          .filter((x) => x.id === s.id)
          .reduce((m, x) => m + x.marksEach * (x.kind === 'short' || x.kind === 'long' ? x.attempt : x.items.length), 0);
        return (
          <>
            {header && (
              <>
                <p class="section-title">
                  {t('section')} {s.id} ({sectionMarks} {t('marksWord')})
                </p>
                <p class="note">
                  {s.kind === 'long' && s.attempt < s.items.length
                    ? t('answerAnyN').replace('{n}', String(s.attempt))
                    : t('answerAllSection')}
                  {s.kind === 'long' && s.compulsoryFirst ? ' ' + t('compulsoryQ').replace('{n}', String(nums[si][0])) : ''}
                </p>
              </>
            )}
            <SectionView s={s} si={si} nums={nums[si]} d={d} update={update} />
          </>
        );
      })}

      <p class="note">
        {unanswered} {t('unanswered')}
      </p>
      <button class="btn" onClick={() => confirm(t('submitConfirm')) && onSubmit()}>
        {t('submit')}
      </button>
    </main>
  );
}

function SectionView({ s, si, nums, d, update }: { s: Section; si: number; nums: number[]; d: Draft; update: (p: Partial<Draft>) => void }) {
  const pick = (key: string, v: number | null) => {
    const mc = { ...d.mc };
    if (v == null) delete mc[key];
    else mc[key] = v;
    update({ mc });
  };

  if (s.kind === 'mcq')
    return (
      <div>
        <p class="qtext">
          {nums[0]}. {t('sectionAInfo')} ({s.items.length * s.marksEach} {t('marksWord')})
        </p>
        {s.items.map((q, ii) => (
          <div class="review">
            <p class="qtext" style={{ fontSize: 18 }}>
              ({romanize(ii + 1)}) {q.q}
            </p>
            {q.options.map((o, k) => {
              const on = d.mc[`${si}-${ii}`] === k;
              return (
                <button class={`opt ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pick(`${si}-${ii}`, k)}>
                  <b>{LETTERS[k]}.</b> <span>{o}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );

  if (s.kind === 'match')
    return (
      <div>
        <p class="qtext">
          {nums[0]}. {t('sectionBInfo')} ({s.items.length * s.marksEach} {t('marksWord')})
        </p>
        <div class="box">
          <b>{t('listB')}</b>
          <ul class="listb">
            {s.listB.map((b, k) => (
              <li>
                <b>{LETTERS[k]}.</b> {b}
              </li>
            ))}
          </ul>
        </div>
        {s.items.map((c, ii) => (
          <label class="match">
            <span>
              <b>({romanize(ii + 1)})</b> {c.q}
            </span>
            <select
              class="input"
              value={d.mc[`${si}-${ii}`] ?? ''}
              onChange={(e) => {
                const v = (e.target as HTMLSelectElement).value;
                pick(`${si}-${ii}`, v === '' ? null : Number(v));
              }}
            >
              <option value="">{t('choose')}</option>
              {s.listB.map((_, k) => (
                <option value={k}>{LETTERS[k]}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );

  // Written questions: short answers are all answered; for long ones the learner picks `attempt` of them.
  // The compulsory question counts towards the number the learner may answer.
  const chosenCount = s.items.filter((_, ii) => d.chosen[`${si}-${ii}`] || (s.compulsoryFirst && ii === 0)).length;
  return (
    <div>
      {s.items.map((w, ii) => {
        const key = `${si}-${ii}`;
        const optional = s.kind === 'long' && s.attempt < s.items.length;
        const compulsory = s.compulsoryFirst && ii === 0;
        const answering = !optional || compulsory || !!d.chosen[key];
        const canChoose = answering || chosenCount < s.attempt;
        return (
          <div class="review">
            <p class="qtext" style={{ fontSize: 18 }}>
              {nums[ii]}. {w.q} <span class="note">({s.marksEach} {t('marksWord')})</span>
            </p>
            {optional && !compulsory && (
              <button
                class={`opt ${answering ? 'on' : ''}`}
                aria-pressed={answering}
                disabled={!canChoose}
                onClick={() => update({ chosen: { ...d.chosen, [key]: !d.chosen[key] } })}
              >
                <span>{answering ? '✓ ' + t('answeringThis') : t('answerThis')}</span>
              </button>
            )}
            {answering && (
              <textarea
                class="input answer"
                placeholder={t('writeHere')}
                value={d.text[key] ?? ''}
                onInput={(e) => update({ text: { ...d.text, [key]: (e.target as HTMLTextAreaElement).value } })}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Written answers are self-marked against the marking points, then the result is saved. */
function MarkPaper({ d, update, onDone }: { d: Draft; update: (p: Partial<Draft>) => void; onDone: () => void }) {
  const nums = numbering(d.paper);
  return (
    <main class="page no-nav">
      <Header title={t('markTitle')} />
      <p class="note">{t('markInfo')}</p>
      {d.paper.sections.map((s, si) => {
        if (s.kind !== 'short' && s.kind !== 'long') return null;
        return s.items.map((w, ii) => {
          const key = `${si}-${ii}`;
          if (!isAnswering(s, ii, d)) return null;
          const ticks = d.ticks[key] ?? [];
          const toggle = (p: number) =>
            update({ ticks: { ...d.ticks, [key]: ticks.includes(p) ? ticks.filter((x) => x !== p) : [...ticks, p] } });
          return (
            <div class="review">
              <p>
                <b>{nums[si][ii]}.</b> {w.q}
              </p>
              <div class="box answer-given">
                <span class="note">{t('yourAnswer')}</span>
                <p>{d.text[key]?.trim() || t('answeredOnPaper')}</p>
              </div>
              <p class="note">{t('markingPoints')}</p>
              {w.points.map((pt, k) => {
                const on = ticks.includes(k);
                return (
                  <button class={`opt ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggle(k)}>
                    <b>{on ? '✓' : '○'}</b> <span>{pt}</span>
                  </button>
                );
              })}
              <p style={{ fontWeight: 700, textAlign: 'right' }}>
                {writtenMarks(s.marksEach, ticks.length, w.points.length)}/{s.marksEach}
              </p>
            </div>
          );
        });
      })}
      <button class="btn" onClick={onDone}>
        {t('seeGrade')}
      </button>
    </main>
  );
}

function isAnswering(s: Extract<Section, { kind: 'short' | 'long' }>, ii: number, d: Draft): boolean {
  const si = d.paper.sections.indexOf(s);
  if (s.kind === 'short' || s.attempt >= s.items.length) return true;
  return (s.compulsoryFirst && ii === 0) || !!d.chosen[`${si}-${ii}`];
}

function saveResult(id: string, d: Draft) {
  const review: ReviewItem[] = [];
  d.paper.sections.forEach((s, si) => {
    if (s.kind === 'mcq')
      s.items.forEach((q, ii) => {
        const g = d.mc[`${si}-${ii}`];
        const ok = g === q.answer;
        review.push({ q: q.q, correct: q.options[q.answer], given: g == null ? null : q.options[g], explain: q.explain, got: ok ? s.marksEach : 0, max: s.marksEach, section: s.id });
      });
    else if (s.kind === 'match')
      s.items.forEach((c, ii) => {
        const g = d.mc[`${si}-${ii}`];
        const given = g == null ? null : s.listB[g];
        review.push({ q: c.q, correct: c.a, given, got: given === c.a ? s.marksEach : 0, max: s.marksEach, section: s.id });
      });
    else {
      // Only the questions the learner chose count; a skipped required question scores 0.
      let counted = 0;
      s.items.forEach((w, ii) => {
        if (!isAnswering(s, ii, d)) return;
        counted++;
        const key = `${si}-${ii}`;
        const got = writtenMarks(s.marksEach, (d.ticks[key] ?? []).length, w.points.length);
        review.push({ q: w.q, correct: w.points.map((p) => '• ' + p).join('\n'), given: d.text[key]?.trim() || null, got, max: s.marksEach, section: s.id });
      });
      for (; counted < s.attempt; counted++) review.push({ q: '—', correct: '', given: null, got: 0, max: s.marksEach, section: s.id });
    }
  });
  const rid = Date.now().toString(36);
  addResult({
    id: rid,
    type: 'mock',
    subject: id,
    exam: d.paper.exam,
    score: review.reduce((m, r) => m + (r.got ?? 0), 0),
    total: d.paper.totalMarks,
    date: new Date().toISOString(),
    review: review.filter((r) => r.q !== '—'),
  });
  location.replace(`#/exercise/result/${rid}`);
}

export function romanize(n: number): string {
  const map: [number, string][] = [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];
  let out = '';
  for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
  return out;
}
