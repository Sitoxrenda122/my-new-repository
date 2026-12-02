import type { Lang } from './i18n';

export type User = {
  name: string;
  school: string;
  cls: string;
  email: string;
  subjects: string[];
};

export type Result = {
  id: string;
  type: 'quiz' | 'mock';
  subject: string;
  score: number;
  total: number;
  date: string; // ISO
  review: ReviewItem[];
};

export type ReviewItem = { q: string; correct: string; given: string | null; explain?: string };

export type Last = { subject: string; kind: 'notes' | 'cards' | 'papers'; topic?: number };

export type State = {
  lang: Lang;
  user: User | null;
  notesRead: Record<string, number[]>;
  cardsSeen: Record<string, number[]>;
  results: Result[];
  last: Last | null;
  notify: boolean;
  lastStudyDay: string | null;
};

const KEY = 'shulevibes.v1';

const fresh = (lang: Lang = 'en'): State => ({
  lang,
  user: null,
  notesRead: {},
  cardsSeen: {},
  results: [],
  last: null,
  notify: false,
  lastStudyDay: null,
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...fresh(), ...JSON.parse(raw) };
  } catch {
    /* storage unavailable — run in memory */
  }
  return fresh();
}

let state = load();
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...p };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const today = () => new Date().toISOString().slice(0, 10);

export function markStudied() {
  if (state.lastStudyDay !== today()) setState({ lastStudyDay: today() });
}

export function logOut() {
  setState(fresh(state.lang));
}

function addUnique(list: number[] | undefined, n: number) {
  const l = list ?? [];
  return l.includes(n) ? l : [...l, n];
}

export function markNoteRead(subject: string, topic: number) {
  setState((s) => ({
    notesRead: { ...s.notesRead, [subject]: addUnique(s.notesRead[subject], topic) },
    last: { subject, kind: 'notes', topic },
    lastStudyDay: today(),
  }));
}

export function markCardSeen(subject: string, card: number) {
  setState((s) => ({
    cardsSeen: { ...s.cardsSeen, [subject]: addUnique(s.cardsSeen[subject], card) },
    last: { subject, kind: 'cards', topic: card },
    lastStudyDay: today(),
  }));
}

export function addResult(r: Result) {
  setState((s) => ({ results: [r, ...s.results].slice(0, 100), lastStudyDay: today() }));
}
