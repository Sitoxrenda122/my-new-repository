import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { getState, setState } from '../store';
import { PACKS, subjectName } from '../content';
import { Header, Row, go } from '../components/ui';
import {
  EXAMS, PAPER_YEARS, addMyPaper, builtInPapers, examForClass, getMyPaper, myPapers, removeMyPaper, nectaLinks, openExternal,
  type Exam, type MyPaper,
} from '../papers';

const MAX_MB = 30;
const examLabel = (e: Exam) => EXAMS.find((x) => x.id === e)!.label;

/** study/<subject>/papers[/<exam>[/add[/<year>] | /view/b/<year> | /view/u/<id>]] */
export function Papers({ id, rest }: { id: string; rest: string[] }) {
  const exam = (EXAMS.some((e) => e.id === rest[0]) ? rest[0] : examForClass(getState().user?.cls)) as Exam;
  if (rest[1] === 'add') return <AddPaper id={id} exam={exam} year={Number(rest[2]) || PAPER_YEARS[1]} />;
  if (rest[1] === 'view') return <Viewer id={id} exam={exam} source={rest[2]} keyId={rest[3]} />;
  return <PaperList id={id} exam={exam} />;
}

function PaperList({ id, exam }: { id: string; exam: Exam }) {
  const [built, setBuilt] = useState<Record<string, string> | null>(null);
  const [mine, setMine] = useState<MyPaper[]>([]);
  useEffect(() => {
    setBuilt(null);
    builtInPapers(exam, id).then(setBuilt);
    myPapers(exam, id).then(setMine);
    if (PACKS[id]) setState({ last: { subject: id, kind: 'papers' } });
  }, [id, exam]);

  const count = Object.keys(built ?? {}).length + mine.length;

  return (
    <main class="page">
      <Header title={`${t('pastPapers')} · ${subjectName(id)}`} back />
      <div class="exam-tabs" role="tablist">
        {EXAMS.map((e) => (
          <button role="tab" aria-selected={e.id === exam} class={e.id === exam ? 'on' : ''} onClick={() => location.replace(`#/study/${id}/papers/${e.id}`)}>
            {e.label}
          </button>
        ))}
      </div>
      <h2>{t('nectaOfficial')}</h2>
      <p class="note">{t('nectaOfficialDesc')}</p>
      <div class="list" style={{ marginBottom: 16 }}>
        <Row icon="globe" title={`${t('nectaReports')} · ${examLabel(exam)}`} sub={t('nectaReportsDesc')} onClick={() => openExternal(nectaLinks(exam).reports)} />
        <Row icon="globe" title={`${t('nectaExamInfo')} · ${examLabel(exam)}`} onClick={() => openExternal(nectaLinks(exam).info)} />
        <Row icon="globe" title={`${t('nectaResults')} · ${examLabel(exam)}`} onClick={() => openExternal(nectaLinks(exam).results)} />
      </div>
      <h2>{t('myPapersTitle')}</h2>
      <p class="note">
        {count} {count === 1 ? t('paperOne') : t('papersCount')} · {t('papersRange')}
      </p>
      <button class="btn" onClick={() => go(`study/${id}/papers/${exam}/add`)}>
        + {t('addPaper')}
      </button>
      <div class="list" style={{ marginTop: 16 }}>
        {PAPER_YEARS.map((y) => {
          const path = built?.[String(y)];
          const own = mine.filter((p) => p.year === y);
          const title = `NECTA ${examLabel(exam)} ${y}`;
          return (
            <>
              {path && <Row icon="paper" title={title} sub={t('available')} onClick={() => go(`study/${id}/papers/${exam}/view/b/${y}`)} />}
              {own.map((p) => (
                <Row icon="paper" title={title} sub={`${t('addedByYou')} · ${p.name}`} onClick={() => go(`study/${id}/papers/${exam}/view/u/${p.id}`)} />
              ))}
              {!path && !own.length && (
                <Row title={title} sub={t('tapToAdd')} muted onClick={() => go(`study/${id}/papers/${exam}/add/${y}`)} />
              )}
            </>
          );
        })}
      </div>
    </main>
  );
}

function AddPaper({ id, exam: startExam, year: startYear }: { id: string; exam: Exam; year: number }) {
  const [exam, setExam] = useState<Exam>(startExam);
  const [year, setYear] = useState(startYear);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0] ?? null;
    setErr('');
    if (f && !(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) return setErr(t('notPdf')), setFile(null);
    if (f && f.size > MAX_MB * 1024 * 1024) return setErr(t('tooBig')), setFile(null);
    setFile(f);
  };

  const save = async () => {
    if (!file) return setErr(t('notPdf'));
    setBusy(true);
    try {
      await addMyPaper(file, { exam, subject: id, year, name: file.name.replace(/\.pdf$/i, '') });
      location.replace(`#/study/${id}/papers/${exam}`);
    } catch {
      setErr(t('paperError'));
      setBusy(false);
    }
  };

  return (
    <main class="page">
      <Header title={t('addPaper')} back />
      <p class="note">{t('addPaperDesc')}</p>

      <div class="field">
        <span>{t('subject')}</span>
        <div class="input static">{subjectName(id)}</div>
      </div>
      <div class="field">
        <span>{t('exam')}</span>
        <div class="exam-tabs">
          {EXAMS.map((e) => (
            <button type="button" class={e.id === exam ? 'on' : ''} aria-pressed={e.id === exam} onClick={() => setExam(e.id)}>
              {e.label}
            </button>
          ))}
        </div>
      </div>
      <label class="field">
        <span>{t('year')}</span>
        <select class="input" value={year} onChange={(e) => setYear(Number((e.target as HTMLSelectElement).value))}>
          {PAPER_YEARS.map((y) => (
            <option value={y}>{y}</option>
          ))}
        </select>
      </label>
      <label class="field">
        <span>{t('pdfFile')}</span>
        <span class="file-pick">
          <input type="file" accept="application/pdf,.pdf" onChange={pick} />
          <span class="btn plain">{file ? file.name : t('choosePdf')}</span>
        </span>
        {err && <small class="err">{err}</small>}
      </label>
      <button class="btn" disabled={!file || busy} onClick={save}>
        {busy ? '…' : t('save')}
      </button>
    </main>
  );
}

function Viewer({ id, exam, source, keyId }: { id: string; exam: Exam; source: string; keyId: string }) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [state, setLoad] = useState<'loading' | 'ok' | 'error'>('loading');
  const [title, setTitle] = useState(`NECTA ${examLabel(exam)}`);
  const [pages, setPages] = useState(0);
  const [mine, setMine] = useState<MyPaper | null>(null);

  useEffect(() => {
    let cancelled = false;
    let doc: { destroy: () => Promise<void> } | null = null;
    let observer: IntersectionObserver | null = null;

    (async () => {
      try {
        // PDF.js is loaded only when a paper is opened, keeping the rest of the app small.
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;

        let src: { url: string } | { data: Uint8Array };
        if (source === 'b') {
          const path = (await builtInPapers(exam, id))[keyId];
          if (!path) throw new Error('missing');
          src = { url: import.meta.env.BASE_URL + path.replace(/^\//, '') };
          setTitle(`NECTA ${examLabel(exam)} ${keyId}`);
        } else {
          const p = await getMyPaper(keyId);
          if (!p) throw new Error('missing');
          setMine(p.meta);
          setTitle(`NECTA ${examLabel(p.meta.exam)} ${p.meta.year}`);
          src = { data: new Uint8Array(await p.file.arrayBuffer()) };
        }
        const task = pdfjs.getDocument(src);
        doc = task; // destroying the loading task frees the document and its worker
        const pdf = await task.promise;
        if (cancelled) return;
        setPages(pdf.numPages);
        setLoad('ok');

        // Size every page placeholder from page 1, then render each page only when it scrolls near view
        // (rendering all pages at once would use too much memory on cheap phones).
        const first = await pdf.getPage(1);
        const ratio = first.getViewport({ scale: 1 }).height / first.getViewport({ scale: 1 }).width;
        const holder = pagesRef.current!;
        const width = holder.clientWidth;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        observer = new IntersectionObserver(
          (entries) => {
            for (const en of entries) {
              const el = en.target as HTMLElement;
              if (!en.isIntersecting || el.dataset.done) continue;
              el.dataset.done = '1';
              observer!.unobserve(el);
              const n = Number(el.dataset.page);
              pdf.getPage(n).then((page) => {
                const vp = page.getViewport({ scale: (width * dpr) / page.getViewport({ scale: 1 }).width });
                const canvas = document.createElement('canvas');
                canvas.width = vp.width;
                canvas.height = vp.height;
                canvas.setAttribute('aria-label', `${t('page')} ${n}`);
                el.style.aspectRatio = `${vp.width} / ${vp.height}`;
                el.replaceChildren(canvas);
                return page.render({ canvas, viewport: vp }).promise;
              }).catch(() => {});
            }
          },
          { rootMargin: '800px 0px' },
        );
        holder.querySelectorAll<HTMLElement>('.pdf-page').forEach((el) => {
          el.style.aspectRatio = `1 / ${ratio}`;
          observer!.observe(el);
        });
      } catch {
        if (!cancelled) setLoad('error');
      }
    })();

    return () => {
      cancelled = true;
      observer?.disconnect();
      doc?.destroy().catch(() => {});
    };
  }, [source, keyId]);

  const remove = async () => {
    if (!mine || !confirm(t('removeConfirm'))) return;
    await removeMyPaper(mine.id);
    history.back();
  };

  return (
    <main class="page">
      <Header title={`${title} · ${subjectName(id)}`} back />
      {state === 'loading' && <p class="note">{t('loadingPaper')}</p>}
      {state === 'error' && <p class="err">{t('paperError')}</p>}
      {state === 'ok' && (
        <p class="note">
          {pages} {t('pagesCount')} · {t('pinchZoom')}
        </p>
      )}
      <div class="pdf" ref={pagesRef}>
        {Array.from({ length: pages }, (_, i) => (
          <div class="pdf-page" data-page={i + 1}>
            <span class="note">
              {t('page')} {i + 1}
            </span>
          </div>
        ))}
      </div>
      {mine && (
        <div class="list" style={{ marginTop: 16 }}>
          <Row icon="trash" danger title={t('removePaper')} onClick={remove} />
        </div>
      )}
    </main>
  );
}
