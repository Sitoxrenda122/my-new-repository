# Past papers built into the app

Put real NECTA past-paper PDFs here (only papers you have permission to distribute), then list them
in `index.json` by exam → subject → year:

```json
{
  "csee":  { "biology": { "2019": "papers/csee/biology/2019.pdf" } },
  "psle":  { "mathematics": { "2022": "papers/psle/mathematics/2022.pdf" } },
  "acsee": { "physics": { "2021": "papers/acsee/physics/2021.pdf" } }
}
```

Exams: `psle`, `csee`, `acsee`. Subject ids are in `src/content.ts`. Years run 2015–2026.
Built-in papers are cached for offline use. Learners can also add their own PDFs inside the app
(Study → subject → Past Papers → Add a paper); those stay on their phone only.
