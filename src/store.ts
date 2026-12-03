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
  /** The exam whose format and grade scale a mock followed. */
  exam?: 'psle' | 'csee' | 'acsee';
};

/** got/max are set for marked items (mock exams); without them an item is right when given === correct. */
export type ReviewItem = { q: string; correct: string; given: string | null; explain?: string; got?: number; max?: number; section?: string };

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
  theme: 'auto' | 'light' | 'dark';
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
  theme: 'auto',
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

// Progress of logged-out accounts, kept on this phone by email so signing back in restores it.
const SAVED = 'shulevibes.saved';
type Saved = Pick<State, 'notesRead' | 'cardsSeen' | 'results' | 'last'>;
const emailKey = (e: string) => e.trim().toLowerCase();

function readSaved(): Record<string, Saved> {
  try {
    return JSON.parse(localStorage.getItem(SAVED) || '{}');
  } catch {
    return {};
  }
}
function writeSaved(all: Record<string, Saved>) {
  try {
    localStorage.setItem(SAVED, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

/** Log out but keep this account's progress on the phone. */
export function logOut() {
  if (state.user) {
    const all = readSaved();
    all[emailKey(state.user.email)] = { notesRead: state.notesRead, cardsSeen: state.cardsSeen, results: state.results, last: state.last };
    writeSaved(all);
  }
  setState({ ...fresh(state.lang), theme: state.theme });
}

/** Delete the account and all its progress from this phone. */
export function deleteAccount() {
  if (state.user) {
    const all = readSaved();
    delete all[emailKey(state.user.email)];
    writeSaved(all);
  }
  setState({ ...fresh(state.lang), theme: state.theme });
}

/** Sign up / sign back in: restores saved progress when the email was used on this phone before. */
export function signIn(user: User) {
  const all = readSaved();
  const prev = all[emailKey(user.email)];
  if (prev) {
    delete all[emailKey(user.email)];
    writeSaved(all);
  }
  setState({ user, ...(prev ?? {}) });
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
