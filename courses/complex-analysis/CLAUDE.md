# Project notes for Claude

Interactive course "Complex Analysis: a short, visual introduction, from the square root of −1 to the Riemann
Hypothesis". Plan, decisions and progress: docs/PLAN.md. Read it first. Lives in `courses/complex-analysis/` of the
Interactive Courses monorepo. Scaffolded from *The Prime Staircase* (`courses/primes/`).

- Reader: a software engineer with first-year calculus. Short course: 16 chapters (0–15), about 45 minutes each.
- Proofs: picture first; short proofs in full, long ones sketched. Theorems carry `status=proved|sketched|stated`.
- The Riemann Hypothesis: stated as proved (2026) in one sentence in Ch. 15; nothing about the proof itself.
- Single npm package: SvelteKit 2 + Svelte 5 static site. Output in `dist/`. Base path: BASE_PATH, or
  COURSES_BASE_PATH + /complex-analysis when built from the monorepo root.
- Chapters: `content/chapters/<nn>-<slug>/index.md` + `widgets/*.svelte`. Navigation: `content/outline.ts`.
- Markdown compiler: `tools/markdown/compile.ts`. Directives as in The Prime Staircase (`:::theorem{status}`,
  `:::proof`, `::::zoom` + `:::level`, callouts, `::widget-name{props}`; JSON props in single quotes:
  `zeros='[[0, 1]]'`). Exercises: `quiz`, `numeric`, `prove`, `construct` (reader types a `cx` function, checked by
  property: `zeros-poles`, `equal`, `points`, `disc-to-half-plane`; see `src/lib/cx/check.ts`).
- `cx` language (`src/lib/cx`): parse → GLSL (`glsl.ts`, also the complex GLSL library and colour maps) and Float64
  JS (`js.ts`). Library `src/lib/complex` (complex, special: Gamma, zeta, xi, Z(t), zeros). Tests:
  `src/lib/complex/complex.test.ts`.
- Figures: `src/lib/plane/PhasePortrait.svelte` (one shared WebGL2 context draws every portrait; SVG overlay snippet
  gets a `Plane`), `Handle.svelte` (draggable points), `colour.ts` (the phase wheel, mirrors COLOUR_GLSL).
  Shared widgets in `src/lib/widgets/` (register in `index.ts`); chapter widgets in the chapter's `widgets/`.
- Design: minimal. Tokens in `src/app.css`; fonts Source Serif 4 (display and prose), Inter (UI), JetBrains Mono.
  The figures carry the colour; the page stays quiet.
- Checks before finishing: `npm test`, `npm run check`, `NODE_OPTIONS=--experimental-strip-types npm run build`.
- British English. Facts: every date and number must be right; cite in `content/bibliography.yaml` or compute in a test.
