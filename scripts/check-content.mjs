import { readdirSync, readFileSync } from 'node:fs';

// Items each pack needs so a full NECTA-format mock can be built (see src/exams/*.json).
const csee = JSON.parse(readFileSync('src/exams/csee.json', 'utf8'));
const need = (id) => {
  const spec = { ...csee.default, ...csee[id] };
  const n = { mcq: 0, match: 0, short: 0, long: 0 };
  for (const s of spec.sections) n[s.kind] = Math.max(n[s.kind], s.items ?? s.questions);
  return n;
};

let bad = 0;
for (const f of readdirSync('src/content')) {
  const p = JSON.parse(readFileSync(`src/content/${f}`, 'utf8'));
  const errs = [];
  if (p.id + '.json' !== f) errs.push('id mismatch');
  p.questions.forEach((q, i) => {
    if (q.options.length !== 4) errs.push(`q${i}: ${q.options.length} options`);
    if (!(q.answer >= 0 && q.answer < q.options.length)) errs.push(`q${i}: bad answer`);
  });
  const answers = p.flashcards.map((c) => c.a);
  if (new Set(answers).size !== answers.length) errs.push('duplicate flashcard answers');
  for (const kind of ['short', 'long']) {
    (p[kind] ?? []).forEach((w, i) => {
      if (typeof w.q !== 'string' || !w.q.trim()) errs.push(`${kind}${i}: empty question`);
      if (!Array.isArray(w.points) || w.points.length < 2 || w.points.some((x) => typeof x !== 'string' || !x.trim()))
        errs.push(`${kind}${i}: needs 2+ marking points`);
    });
  }
  if (p.level === 'olevel') {
    const n = need(p.id);
    const have = { mcq: p.questions.length, match: p.flashcards.length, short: p.short?.length ?? 0, long: p.long?.length ?? 0 };
    for (const k of Object.keys(n)) if (have[k] < n[k]) errs.push(`mock needs ${n[k]} ${k}, has ${have[k]}`);
  }
  console.log(
    `${f}: ${p.notes.length} notes, ${p.flashcards.length} cards, ${p.questions.length} mcq, ${p.short?.length ?? 0} short, ${p.long?.length ?? 0} long ${errs.length ? 'ERR ' + errs.join('; ') : 'ok'}`,
  );
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
