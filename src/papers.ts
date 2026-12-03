// NECTA past papers: links to NECTA's official site + papers bundled with the app (public/papers/index.json).

export type Exam = 'psle' | 'csee' | 'acsee';
export const EXAMS: { id: Exam; label: string }[] = [
  { id: 'psle', label: 'PSLE' },
  { id: 'csee', label: 'CSEE' },
  { id: 'acsee', label: 'ACSEE' },
];

export const PAPER_YEARS = Array.from({ length: 12 }, (_, i) => 2026 - i); // 2026 … 2015

/** The exam a learner sits: Std 1–7 → PSLE, Form 1–4 → CSEE, Form 5–6 → ACSEE. */
export function examForClass(cls: string | undefined): Exam {
  if (!cls || cls.startsWith('std')) return cls ? 'psle' : 'csee';
  return Number(cls.replace('form', '')) >= 5 ? 'acsee' : 'csee';
}

// ---------- NECTA official links (opened online; nothing is copied into the app) ----------
export const NECTA = 'https://necta.go.tz';
export const nectaLinks = (exam: Exam) => ({
  info: `${NECTA}/pages/${exam}`,
  reports: `${NECTA}/publications/all`,
  results: `${NECTA}/results/view/${exam}`,
});

/** Opens a web page outside the app (system browser on Android, new tab on the web). */
export function openExternal(url: string) {
  window.open(url, '_blank', 'noopener');
}

// ---------- built-in papers ----------
// index.json shape: { "csee": { "biology": { "2019": "papers/csee/biology/2019.pdf" } } }
type Catalog = Partial<Record<Exam, Record<string, Record<string, string>>>>;
let catalog: Catalog | null = null;

export function resetPapersCache() {
  catalog = null;
}

export async function builtInPapers(exam: Exam, subject: string): Promise<Record<string, string>> {
  if (!catalog) {
    try {
      const res = await fetch(`${import.meta.env.BASE_URL}papers/index.json`);
      catalog = res.ok ? await res.json() : {};
    } catch {
      catalog = {};
    }
  }
  return catalog?.[exam]?.[subject] ?? {};
}

// ---------- PDFs learners added in earlier versions (stored in IndexedDB) ----------
// Adding papers was removed; Delete Account still clears any that were saved before.
const DB = 'shulevibes-papers';
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('meta', { keyPath: 'id' });
      req.result.createObjectStore('files');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function done(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

/** Removes every paper the learner added (used by Delete Account). */
export async function removeAllMyPapers() {
  try {
    const d = await db();
    const tx = d.transaction(['meta', 'files'], 'readwrite');
    tx.objectStore('meta').clear();
    tx.objectStore('files').clear();
    await done(tx);
  } catch {
    /* nothing stored */
  }
}
