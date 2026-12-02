import { getState } from './store';

export type Note = { topic: string; points: string[] };
export type Card = { q: string; a: string };
export type Question = { q: string; options: string[]; answer: number; explain?: string };
export type Pack = {
  id: string;
  name: { en: string; sw: string };
  level: string;
  notes: Note[];
  flashcards: Card[];
  questions: Question[];
};

// Every JSON file in src/content is bundled (and therefore precached for offline use).
const modules = import.meta.glob<Pack>('./content/*.json', { eager: true, import: 'default' });
export const PACKS: Record<string, Pack> = {};
for (const p of Object.values(modules)) PACKS[p.id] = p;

/** All subjects offered at sign-up. Subjects without a pack show "content coming". */
export const SUBJECTS: { id: string; en: string; sw: string }[] = [
  { id: 'mathematics', en: 'Mathematics', sw: 'Hisabati' },
  { id: 'english', en: 'English', sw: 'Kiingereza' },
  { id: 'kiswahili', en: 'Kiswahili', sw: 'Kiswahili' },
  { id: 'biology', en: 'Biology', sw: 'Biolojia' },
  { id: 'chemistry', en: 'Chemistry', sw: 'Kemia' },
  { id: 'physics', en: 'Physics', sw: 'Fizikia' },
  { id: 'history', en: 'History', sw: 'Historia' },
  { id: 'geography', en: 'Geography', sw: 'Jiografia' },
  { id: 'civics', en: 'Civics', sw: 'Uraia' },
  { id: 'science', en: 'Science', sw: 'Sayansi' },
  { id: 'social-studies', en: 'Social Studies', sw: 'Maarifa ya Jamii' },
  { id: 'civic-moral', en: 'Civic and Moral Education', sw: 'Uraia na Maadili' },
  { id: 'commerce', en: 'Commerce', sw: 'Biashara' },
  { id: 'book-keeping', en: 'Book-keeping', sw: 'Utunzaji wa Hesabu' },
  { id: 'computer', en: 'Computer Studies', sw: 'Kompyuta' },
  { id: 'agriculture', en: 'Agriculture', sw: 'Kilimo' },
  { id: 'literature', en: 'Literature in English', sw: 'Fasihi ya Kiingereza' },
  { id: 'economics', en: 'Economics', sw: 'Uchumi' },
  { id: 'general-studies', en: 'General Studies', sw: 'Maarifa ya Jumla' },
];

export function subjectName(id: string): string {
  const s = SUBJECTS.find((x) => x.id === id);
  return s ? s[getState().lang] : PACKS[id]?.name[getState().lang] ?? id;
}

/** The user's subjects first, then the rest. */
export function orderedSubjects(): string[] {
  const mine = getState().user?.subjects ?? [];
  return [...mine, ...SUBJECTS.map((s) => s.id).filter((id) => !mine.includes(id))];
}

/** Progress 0–100: average of share of notes read and best test score. */
export function subjectProgress(id: string): number {
  const p = PACKS[id];
  if (!p) return 0;
  const s = getState();
  const notes = p.notes.length ? (s.notesRead[id]?.length ?? 0) / p.notes.length : 0;
  const scores = s.results.filter((r) => r.subject === id).map((r) => r.score / r.total);
  const best = scores.length ? Math.max(...scores) : 0;
  return Math.round(((notes + best) / 2) * 100);
}

export function overallProgress(): number {
  const ids = (getState().user?.subjects ?? []).filter((id) => PACKS[id]);
  if (!ids.length) return 0;
  return Math.round(ids.reduce((a, id) => a + subjectProgress(id), 0) / ids.length);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** NECTA CSEE grading scale. */
export function necta(percent: number): string {
  if (percent >= 75) return 'A';
  if (percent >= 65) return 'B';
  if (percent >= 45) return 'C';
  if (percent >= 30) return 'D';
  return 'F';
}

export const PAPER_YEARS = Array.from({ length: 12 }, (_, i) => 2026 - i);

let papersCache: Record<string, Record<string, string>> | null = null;
export async function loadPapers(): Promise<Record<string, Record<string, string>>> {
  if (papersCache) return papersCache;
  try {
    const res = await fetch('/papers/index.json');
    papersCache = res.ok ? await res.json() : {};
  } catch {
    papersCache = {};
  }
  return papersCache!;
}
