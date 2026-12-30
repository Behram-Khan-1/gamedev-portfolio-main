# Portfolio Writing & Editing Rules

1. **Use bullet points or numbered lists instead of inline "First..., Second..., Third..." sequences** inside prose paragraphs, unless explicitly asked otherwise.
2. **Use `**bold**` cleanly** for key design/technical terms, and ensure every block in `BlockRenderer.vue` formats them properly.
3. **Always run `humanize-writing` after finishing a project**: direct, first-person when appropriate, varied sentence rhythm, no AI puffery or press-release buzzwords.
4. **Always verify** with `npm run typecheck` and `npm run build` after code or data changes.
5. **Keep Core Loop blocks very simple**: describe only the basic player action → feedback loop in plain steps—no feature dumping or complex implementation details inside Core Loop steps.
6. **One decision per Decision block**: keep each `decision` block focused on a single design problem, choice, and result—never bundle multiple unrelated decisions into one block.
7. **Confirm design blocks before writing**: before writing `designBlocks` into `src/data/games.json`, share a 1–2 line summary of each proposed block with the user and wait for confirmation.
8. **Write Systems & Code for readers without the source code**: explain what each system does, how it works conceptually, and why that approach was chosen in plain engineering terms—avoid dumping raw internal method, field, or variable names (`TryAddSegment`, `segmentRanges`, `_safetyTimer`, etc.) that only make sense if someone is reading the repo.
