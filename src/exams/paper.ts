// Builds a mock paper that follows the official NECTA format for the subject (src/exams/*.json),
// drawing items from the subject's content pack.
import csee from './csee.json';
import { shuffle, type Card, type Pack, type Question, type Written } from '../content';

export type ExamId = 'psle' | 'csee' | 'acsee';
type Kind = 'mcq' | 'match' | 'short' | 'long';
type SectionSpec = { id: string; kind: Kind; items?: number; questions?: number; marksEach: number; attempt?: number };
type PaperSpec = { code?: string; title: string; minutes: number; totalMarks: number; sections: SectionSpec[]; compulsoryFirstLong?: boolean };

const SPECS: Record<ExamId, Record<string, Partial<PaperSpec>>> = { csee: csee as Record<string, Partial<PaperSpec>>, psle: {}, acsee: {} };

export type Section =
  | { id: string; kind: 'mcq'; marksEach: number; items: Question[] }
  | { id: string; kind: 'match'; marksEach: number; items: Card[]; listB: string[] }
  | { id: string; kind: 'short' | 'long'; marksEach: number; items: Written[]; attempt: number; compulsoryFirst: boolean };

export type Paper = { exam: ExamId; subject: string; code?: string; title: string; minutes: number; totalMarks: number; sections: Section[] };

export function paperSpec(exam: ExamId, subject: string): PaperSpec | null {
  const all = SPECS[exam];
  const base = all.default;
  const own = all[subject];
  if (!base && !own?.sections) return null;
  return { ...base, ...own } as PaperSpec;
}

/** True when the pack has enough items to sit the full official paper. */
export function canSitPaper(exam: ExamId, pack: Pack): boolean {
  const spec = paperSpec(exam, pack.id);
  if (!spec) return false;
  return spec.sections.every((s) => available(pack, s.kind) >= (s.items ?? s.questions ?? 0));
}

function available(pack: Pack, kind: Kind): number {
  if (kind === 'mcq') return pack.questions.length;
  if (kind === 'match') return pack.flashcards.length;
  return (kind === 'short' ? pack.short : pack.long)?.length ?? 0;
}

export function buildPaper(exam: ExamId, pack: Pack): Paper | null {
  const spec = paperSpec(exam, pack.id);
  if (!spec || !canSitPaper(exam, pack)) return null;
  const sections: Section[] = spec.sections.map((s) => {
    const n = s.items ?? s.questions ?? 0;
    if (s.kind === 'mcq') return { id: s.id, kind: 'mcq', marksEach: s.marksEach, items: shuffle(pack.questions).slice(0, n) };
    if (s.kind === 'match') {
      // List B holds the right answers plus three distractors, as NECTA matching questions do.
      const cards = shuffle(pack.flashcards);
      return { id: s.id, kind: 'match', marksEach: s.marksEach, items: cards.slice(0, n), listB: shuffle(cards.slice(0, n + 3).map((c) => c.a)) };
    }
    const bank = (s.kind === 'short' ? pack.short : pack.long) ?? [];
    return {
      id: s.id,
      kind: s.kind,
      marksEach: s.marksEach,
      items: shuffle(bank).slice(0, n),
      attempt: s.attempt ?? n,
      compulsoryFirst: s.kind === 'long' && !!spec.compulsoryFirstLong,
    };
  });
  return { exam, subject: pack.id, code: spec.code, title: spec.title, minutes: spec.minutes, totalMarks: spec.totalMarks, sections };
}

/** NECTA grade for a percentage, on the scale of the given exam. */
export function grade(exam: ExamId | undefined, percent: number): string {
  if (exam === 'acsee') {
    for (const [min, g] of [[80, 'A'], [70, 'B'], [60, 'C'], [50, 'D'], [40, 'E'], [35, 'S']] as const) if (percent >= min) return g;
    return 'F';
  }
  if (exam === 'psle') {
    for (const [min, g] of [[81, 'A'], [61, 'B'], [41, 'C'], [21, 'D']] as const) if (percent >= min) return g;
    return 'E';
  }
  for (const [min, g] of [[75, 'A'], [65, 'B'], [45, 'C'], [30, 'D']] as const) if (percent >= min) return g;
  return 'F';
}

/** Marks for a written answer from the marking points the learner ticked. */
export const writtenMarks = (marks: number, ticked: number, points: number) => (points ? Math.round((marks * ticked) / points) : 0);
