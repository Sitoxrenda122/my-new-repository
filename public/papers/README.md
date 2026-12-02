# Past papers

Put real NECTA past papers here as PDFs, then list them in `index.json`:

```json
{
  "biology": { "2019": "papers/biology/2019.pdf", "2020": "papers/biology/2020.pdf" },
  "mathematics": { "2022": "papers/mathematics/2022.pdf" }
}
```

Keys are subject ids (see `src/content.ts`). Years 2015-2026 without an entry show "Not added yet".
Added papers are cached for offline use after the next app update.
