import { readdirSync, readFileSync } from 'node:fs';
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
  console.log(`${f}: ${p.notes.length} notes, ${p.flashcards.length} cards, ${p.questions.length} questions ${errs.length ? 'ERR ' + errs.join('; ') : 'ok'}`);
  bad += errs.length;
}
process.exit(bad ? 1 : 0);
