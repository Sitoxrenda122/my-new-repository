// NECTA past papers: built-in papers (public/papers/index.json) + PDFs a learner adds from their phone (IndexedDB).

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

// ---------- papers added by the learner ----------
export type MyPaper = { id: string; exam: Exam; subject: string; year: number; name: string; addedAt: string };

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

export async function addMyPaper(file: Blob, meta: Omit<MyPaper, 'id' | 'addedAt'>): Promise<MyPaper> {
  const paper: MyPaper = { ...meta, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), addedAt: new Date().toISOString() };
  const d = await db();
  const tx = d.transaction(['meta', 'files'], 'readwrite');
  tx.objectStore('meta').put(paper);
  tx.objectStore('files').put(file, paper.id);
  await done(tx);
  return paper;
}

export async function myPapers(exam: Exam, subject: string): Promise<MyPaper[]> {
  try {
    const d = await db();
    const all = await new Promise<MyPaper[]>((resolve, reject) => {
      const req = d.transaction('meta').objectStore('meta').getAll();
      req.onsuccess = () => resolve(req.result as MyPaper[]);
      req.onerror = () => reject(req.error);
    });
    return all.filter((p) => p.exam === exam && p.subject === subject);
  } catch {
    return [];
  }
}

export async function getMyPaper(id: string): Promise<{ meta: MyPaper; file: Blob } | null> {
  const d = await db();
  const tx = d.transaction(['meta', 'files']);
  const get = <T,>(store: string) =>
    new Promise<T>((resolve, reject) => {
      const req = tx.objectStore(store).get(id);
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    });
  const [meta, file] = await Promise.all([get<MyPaper>('meta'), get<Blob>('files')]);
  return meta && file ? { meta, file } : null;
}

export async function removeMyPaper(id: string) {
  const d = await db();
  const tx = d.transaction(['meta', 'files'], 'readwrite');
  tx.objectStore('meta').delete(id);
  tx.objectStore('files').delete(id);
  await done(tx);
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
