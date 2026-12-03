import { useEffect, useRef, useState } from 'preact/hooks';
import { t } from '../i18n';
import { getState, setState } from '../store';
import { PACKS, subjectName } from '../content';
import { Header, Row, go } from '../components/ui';
import { EXAMS, PAPER_YEARS, builtInPapers, examForClass, nectaLinks, openExternal, type Exam } from '../papers';

const examLabel = (e: Exam) => EXAMS.find((x) => x.id === e)!.label;

/** study/<subject>/papers[/<exam>[/view/<year>]] */
export function Papers({ id, rest }: { id: string; rest: string[] }) {
  const exam = (EXAMS.some((e) => e.id === rest[0]) ? rest[0] : examForClass(getState().user?.cls)) as Exam;
  if (rest[1] === 'view') return <Viewer id={id} exam={exam} year={rest[2]} />;
  return <PaperList id={id} exam={exam} />;
}

function PaperList({ id, exam }: { id: string; exam: Exam }) {
  const [built, setBuilt] = useState<Record<string, string> | null>(null);
  useEffect(() => {
    setBuilt(null);
    builtInPapers(exam, id).then(setBuilt);
    if (PACKS[id]) setState({ last: { subject: id, kind: 'papers' } });
  }, [id, exam]);

  // Papers bundled with the app (public/papers/index.json); none are listed until real ones are added.
  const years = PAPER_YEARS.filter((y) => built?.[String(y)]);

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
      {years.length > 0 && (
        <div class="list" style={{ marginTop: 16 }}>
          {years.map((y) => (
            <Row icon="paper" title={`NECTA ${examLabel(exam)} ${y}`} sub={t('available')} onClick={() => go(`study/${id}/papers/${exam}/view/${y}`)} />
          ))}
        </div>
      )}
    </main>
  );
}

function Viewer({ id, exam, year }: { id: string; exam: Exam; year: string }) {
  const pagesRef = useRef<HTMLDivElement>(null);
  const [state, setLoad] = useState<'loading' | 'ok' | 'error'>('loading');
  const [pages, setPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let doc: { destroy: () => Promise<void> } | null = null;
    let observer: IntersectionObserver | null = null;

    (async () => {
      try {
        // PDF.js is loaded only when a paper is opened, keeping the rest of the app small.
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;

        const path = (await builtInPapers(exam, id))[year];
        if (!path) throw new Error('missing');
        const task = pdfjs.getDocument({ url: import.meta.env.BASE_URL + path.replace(/^\//, '') });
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
  }, [exam, year]);

  return (
    <main class="page">
      <Header title={`NECTA ${examLabel(exam)} ${year} · ${subjectName(id)}`} back />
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
    </main>
  );
}
