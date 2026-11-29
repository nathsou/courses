# Course plan — *Complex Analysis*

The living plan for the course: decisions, curriculum, visualisations, conventions and milestones. Update it
when decisions change or chapters land. Status: **agreed** (2026-11-28); in progress, see Milestones.

A **short introduction** to complex analysis, from the complex numbers to the residue theorem. It ends with the
Riemann zeta function and the Riemann Hypothesis, which was proved true in November 2026. Complex analysis comes
first; ζ is where the road ends, not what the course is about. It is a course you *look at*. Every function is
drawn, every theorem has a picture that shows why it is true, and the reader can type any function and see it.

One picture runs through it: the **phase portrait**. Colour each point $z$ by the argument of $f(z)$, and the
colours wind around zeros one way and around poles the other way. The prologue uses it to count zeros by eye.
Chapter 12 proves why that works (the argument principle). The last chapter counts the zeros of $\zeta$ with it.
The final figure is the phase portrait of $\zeta$, with every nontrivial zero on one vertical line.

## Decisions

| Topic | Decision | Status | Notes |
|---|---|---|---|
| Title | **Complex Analysis** | agreed | Slug `complex-analysis`, published at `/complex-analysis/`. Index tagline: *a short, visual introduction, from the square root of −1 to the Riemann Hypothesis*. |
| Length | **Short: 16 chapters, about 45 minutes each** | agreed | Roughly 12 hours in all. Each chapter does one thing. The bar for a topic is "a first course cannot do without it" or "the road to ζ needs it". §Left out lists what this costs. |
| Scope | **Complex analysis first, ending on RH** | agreed | Chapters 0–12 are the core theory. Chapters 13–15 go to ζ and RH. |
| The 2026 theorem | **Mentioned, not explained** | agreed | Chapter 15 says that the Riemann Hypothesis has been proved true (2026). Nothing about the proof itself. Status chip **stated**. |
| Reader | **A software engineer** with first-year calculus | proposed | Derivatives, integrals, Taylor series, 2×2 matrices. No complex analysis. One short appendix covers uniform convergence and Green's theorem. |
| Independence | **Self-contained** | proposed | The zeta chapters overlap *The Prime Staircase*; a `:::bridge` points there for the number theory. *The Prime Staircase* itself is not changed. |
| Proofs | **Picture first; proofs when short** | proposed | `::::zoom{levels="Picture, Proof"}`. Short proofs are given in full (Cauchy via Green, Liouville, the fundamental theorem of algebra, the residue and argument principles). Long ones are sketched (Goursat, the functional equation, the explicit formula). Status chips: **proved**, **sketched**, **stated**. |
| Reader's work | **Type functions, drag things, predict** | agreed (no code track) | *Predict-then-reveal*, *construct* (type a function with given zeros and poles; checked by property), *find the map*, *numeric* answers, quizzes. **No code exercises.** |
| Optional chapters | **Dropped** | agreed (with the shortening) | Iteration, and elliptic and modular functions, go with the other long-course material (§Left out). |
| Function language | `cx`, a small expression language | proposed | The reader types `(z^2 - 1)/(z - i)^2`, `exp(1/z)`, `sum(n, 1, 20, n^-z)`. One parser feeds a GLSL compiler (rendering), a Float64 evaluator (numerics and checks) (the microscope differentiates numerically). |
| Library | `src/lib/complex` | proposed | Pure TypeScript, no DOM, tested. §Engine. |
| Site | SvelteKit 2 + Svelte 5 (runes), `adapter-static`, TypeScript 6, the collection's Markdown-with-directives compiler (scaffolded from *The Prime Staircase*) | proposed | Single npm package, output `dist/`, base path `BASE_PATH` or `COURSES_BASE_PATH + /complex-analysis`. Wired into `scripts/build.mjs`, `site/index.html`, the README table and a CI workflow. |
| Rendering | **WebGL2 shaders** for portraits and maps, a small WebGL2 renderer for 3D, SVG overlays, Float64 CPU tiles for $\zeta$ | proposed | No three.js, no charting library. Respect `prefers-reduced-motion`. Static fallback without WebGL2. |
| Design | **Minimal** | agreed | §Look and feel. Shares the collection's `theme` key. |
| Language | British English | agreed | |

## Through-lines

1. **The phase portrait.** It is learnt in the prologue, read in every chapter, explained in Ch. 12 and pointed at
   $\zeta$ in Ch. 15.
2. **Local looks linear.** Under the microscope (Ch. 4), a holomorphic function looks like rotate-and-scale. That
   explains conformality, the Cauchy–Riemann equations, and why the landscape of $|f|$ has no peaks.
3. **Integrals count what is inside.** From $\oint dz/z = 2\pi i$ (Ch. 7) to counting the zeros of $\zeta$
   (Ch. 15), a contour integral measures the singularities it encloses.

## Chapter template

Front matter (`number`, `title`, `summary`, `duration`, `prerequisites`, `theorems`), then: an opening widget to
play with before any definition; two or three named sessions; theorems with status chips; one or two activities;
a `:::key` summary; a few exercises. Each chapter's **emblem** is a small live phase portrait of its signature
function (Ch. 10: $e^{1/z}$; Ch. 15: $\zeta$ near its first zero).

## Curriculum

**Vis** lists the widgets and what they show; **Do** lists the reader's activity. ★ marks the flagships, the
widgets to get exactly right.

### Prologue

**0 · Colours that count.** A polynomial's phase portrait. Drag its roots and the colour wheels follow; every
colour appears once around a simple root and twice around a double one; far away, a degree-$n$ polynomial winds
$n$ times.
- **Vis** ★ *Root garden*: a full-bleed phase portrait with draggable zeros (and, later, poles).
- **Do** Predict the degree of a hidden polynomial from its portrait on a large circle.

### Part I — Numbers and pictures

**1 · Complex numbers.** Bombelli's cubic $x^3 = 15x + 4$, whose real root needs $\sqrt{-121}$; complex numbers as
points with a multiplication; multiplying is rotating and scaling; polar form; Euler's formula from
$(1 + iθ/n)^n$; roots of unity.
- **Vis** *Multiplication machine*: drag $z$ and $w$, and the product is drawn as similar triangles. ★ *Euler's
  polygon*: $(1 + iθ/n)^n$ as a chain of $n$ small rotate-and-scale steps; slide $n$ up and it closes onto the unit
  circle.
- **Do** Predict where $z \cdot w$ lands before releasing the handle.

**2 · Seeing functions.** A complex function needs four dimensions to graph, so we use other pictures: the mapping
view, the phase portrait, the landscape of $|f|$. Zeros and poles, and their orders, read from the portrait. The
point at infinity and the Riemann sphere.
- **Vis** ★ *The Lens*: one function, three synchronised views, a shared cursor showing $z$, $f(z)$, $|f|$ and
  $\arg f$. *Riemann sphere*: the plane projected onto a sphere, with the portrait painted on it, so that $\infty$
  is just another point.
- **Do** *Construct*: type a rational function whose portrait matches the one shown.

**3 · Exponential and logarithm.** $e^z$ wraps a strip onto the plane, with period $2\pi i$. The logarithm undoes
it, but only up to $2\pi i$: branches, branch cuts, $\sqrt z$ and $z^a$. A first look at a Riemann surface.
- **Vis** *Strip to plane*: a picture on a strip wrapped onto the punctured plane by $\exp$. *Where to cut*: rotate
  the branch cut of $\log$ and only the colour seam moves. *Surface explorer*: the two sheets of $\sqrt z$, with a
  point that climbs to the other sheet as you circle 0.

### Part II — Derivatives

**4 · The complex derivative.** The limit must agree from every direction. The derivative as a rotation and a
scaling; the Cauchy–Riemann equations as "the Jacobian is a rotation-scale matrix"; $\bar z$ fails, $z^2$ and
$e^z$ pass. Holomorphic functions.
- **Vis** ★ *The microscope*: zoom into a point. For holomorphic $f$ a tiny grid maps to a rotated, scaled grid;
  for $\bar z$ or $z\,\mathrm{Re}\,z$, tiny circles become ellipses. The Jacobian is shown live.
- **Do** Predict, for five functions, circles or ellipses.

**5 · Conformal maps.** Holomorphic maps preserve angles where $f' \neq 0$. Möbius transformations: circles to
circles, 2×2 matrices, three points fix the map, and each is a motion of the Riemann sphere. The Joukowski map, a
wing and the flow around it, since real and imaginary parts are harmonic. The Riemann mapping theorem (stated).
- **Vis** ★ *Möbius on the sphere*: move and rotate the sphere; the projected grid undergoes the matching Möbius
  map. *Wing*: flow past a circle carried by Joukowski onto an airfoil, particles following the streamlines.
- **Do** *Find the map*: type a Möbius map sending the unit disc to the upper half-plane.

**6 · Power series.** Discs of convergence; $\exp$, $\sin$, $\cos$ as series. The puzzle: the Taylor series of
$1/(1+x^2)$ at 0 stops converging at $|x| = 1$ although the real graph is perfectly smooth. The reason is at
$\pm i$.
- **Vis** ★ *Taylor discs*: the portrait of a partial sum beside that of $f$; they agree inside a disc and
  disagree outside it. Drag the centre and the disc grows until it touches the nearest singularity.
- **Do** Predict the radius of convergence of $\tan z$ at 0.

### Part III — Integrals

**7 · Integrating along paths.** The contour integral as a sum of $f(z)\,\Delta z$; $\oint z^n\,dz$ round a
circle, and the one exception, $\oint dz/z = 2\pi i$; antiderivatives and path independence.
- **Vis** ★ *Path integrator*: draw a path; the terms $f(z_k)\,\Delta z_k$ appear as arrows head to tail, and their
  chain converges to the integral.
- **Do** Predict $\oint z^n\,dz$ for $n = -3, \dots, 3$ before it runs.

**8 · Cauchy's theorem and formula.** Cauchy's theorem (proved via Green, Goursat sketched); deforming contours;
the integral formula: the value at the centre is the average over a circle; holomorphic functions have derivatives
of every order and are power series.
- **Vis** ★ *Deform a contour*: drag a loop; the integral stays fixed until the loop crosses a pole, then jumps.
  *Mean value dial*: values on a circle averaged live, landing on $f(z_0)$.

**9 · What Cauchy buys.** Liouville's theorem; the fundamental theorem of algebra; the maximum modulus principle;
the identity theorem.
- **Vis** ★ *No peaks*: the 3D landscape of $|f|$ has pits at zeros and saddles, never a peak. Drag the zeros and
  try to make one.

### Part IV — Residues

**10 · Singularities.** Laurent series; removable singularities, poles and essential singularities;
Casorati–Weierstrass; Picard's theorem (stated).
- **Vis** ★ *Into the essential singularity*: zoom without end into $e^{1/z}$ at 0; every colour and brightness
  keeps returning.

**11 · The residue theorem.** Residues and how to compute them; the residue theorem; real integrals by closing
the contour (a rational integral, $\int \sin x/x$); $\sum 1/n^2 = \pi^2/6$ from $\pi\cot\pi z$.
- **Vis** *Residue ledger*: a contour over a field of poles, each enclosed residue tallied, matching the numerical
  integral. *Closing the contour*: the semicircle's contribution shrinking to 0 as its radius grows.
- **Do** Numeric: evaluate a real integral by residues.

**12 · Counting zeros.** The argument principle: the image of a closed curve winds round 0 once per zero inside,
minus once per pole. This is why the prologue's colour counting works. Rouché's theorem. In engineering, the
same principle decides whether a feedback loop is stable (the Nyquist criterion, one session).
- **Vis** ★ *Argument principle machine*: a contour and its image traced in sync, with a live winding counter.
  *Dog on a leash*: Rouché as a walker and a dog circling a lamp post.
- **Do** *Zero hunt*: locate every zero of a polynomial using only the counter.

### Part V — To the Riemann Hypothesis

**13 · Analytic continuation.** A power series knows the whole function: continuation by chains of discs, and
uniqueness. Some functions refuse to be continued (a natural boundary). The Gamma function, continued from
Euler's integral to the whole plane minus its poles.
- **Vis** *Disc chain*: overlapping discs carrying a power series around a singularity. *Γ landscape*: the 3D
  relief of $|\Gamma|$, with its row of spikes at the poles.

**14 · The zeta function.** $\zeta(s) = \sum n^{-s}$; the Euler product and the primes; continuation to
$\mathrm{Re}\,s > 0$ (proved) and to the whole plane; the pole at 1; the functional equation (sketched); trivial
zeros and the critical strip.
- **Vis** ★ *Zeta spirals*: the partial sums $\sum_{n \le N} n^{-s}$ as a polygonal path spiralling into
  $\zeta(s)$, or wandering off where the series diverges. *Mirror*: the symmetric portrait of $\xi$ about the
  critical line.

**15 · The Riemann Hypothesis.** The zeros on the critical line, counted with the argument principle of Ch. 12;
why the zeros control the primes (the staircase rebuilt from zeros, sketched); the statement of the hypothesis; a
short history from Riemann (1859) to Hilbert's list and the Clay prize. It ends with one fact: **the hypothesis
has been proved true (2026)**. Then a short *where next* section on what this course left out.
- **Vis** ★ *The critical-line curve*: $\zeta(\tfrac12 + it)$ traced as $t$ runs, passing through 0 at every
  zero. *Staircase from zeros*: the prime-counting staircase rebuilt from the first $N$ zeros. *The last plate*:
  the phase portrait of $\zeta$ over the critical strip, every zero on the line.
- **Do** Count the zeros up to height 50 with the argument principle machine.

### Appendix

- **A · Tools.** Uniform convergence, Green's theorem, and the `cx` language reference.
- Glossary and bibliography.

## Left out

These are the topics a longer course would include; the *where next* section of Ch. 15 names them in a paragraph
each, with a reading list: harmonic functions and the Dirichlet problem; hyperbolic geometry and Schwarz–Pick;
the proof of the Riemann mapping theorem; infinite products, Weierstrass and Mittag-Leffler; growth of entire
functions; the Laplace and $z$-transforms beyond Nyquist; analytic combinatorics; saddle points; elliptic and
modular functions; Riemann surfaces and uniformisation; complex dynamics; the prime number theorem.

## Engine

- **`cx`**: numbers, `i`, `z`/`s`, `+ - * / ^`, implicit multiplication, `exp log sqrt sin cos conj re im abs
  arg gamma zeta`, finite `sum` and `prod`, slider parameters. Back ends: GLSL and Float64 JS.
  Errors appear inline as you type, and the last valid function stays drawn. Exercise checks test properties
  (orders, residues, boundary values), so any correct answer passes.
- **`src/lib/complex`**: `complex`, `elementary` (branches made explicit), `mobius`, `series`, `contour`
  (adaptive quadrature, winding numbers), `gamma` (Lanczos), `zeta` (Borwein and Euler–Maclaurin;
  Riemann–Siegel for large $t$), `zeros` (a small table computed by a course script and tested against published
  values).
- **Renderers**:

| Component | Draws | Used in |
|---|---|---|
| `PhasePortrait` | phase, enhanced phase, mapped grid or picture | every chapter |
| `MapView` | $z$-plane beside $w$-plane | Ch. 2, 3, 5 |
| `Landscape` | the 3D relief of $\lvert f\rvert$ | Ch. 2, 9, 13 |
| `Sphere` | the Riemann sphere | Ch. 2, 5 |
| `Field` | flows with particles | Ch. 5 |
| `ContourLab` | curves, arrow chains, image curves, winding counters, residue tallies | Ch. 7, 8, 11, 12, 15 |
| `Plot` | real graphs | Ch. 12, 15 |

  All renderers share the same interactions: pan and zoom (wheel, pinch, keyboard), a readout on hover or tap,
  arrow-key nudges for handles, reset, and play/pause, paused under `prefers-reduced-motion`.
- **Colour and access:** a perceptually uniform cyclic map by default, with HSV and a colour-blind-safe option;
  phase isochromatic lines make portraits readable without hue; every figure has a text alternative saying what
  to notice. 60 fps at 1440 px on a mid-range laptop; reduced resolution while moving on phones; no horizontal
  overflow at 360 px.

## Look and feel — minimal

Near-white paper and near-black ink by day, near-black and warm white by night, one blue accent for links,
handles and key ideas. No ornament: thin rules, generous white space, figures framed only by a title line. The
figures carry the colour, and their colours are data, so they are the same in both themes. Fonts: Source Serif 4
(display and prose), Inter (UI), JetBrains Mono (numbers and `cx`). Colours only through tokens in `src/app.css`.
Zeros and poles have fixed marker shapes (a dot for a zero, a ring for a pole) as well as colours. Each chapter's
emblem is a small round phase portrait of its signature function.

## Facts and sources

Every date and number is cited in `content/bibliography.yaml` or computed in a test. The 2026 theorem is stated in
one sentence, cited to its announcement; nothing else about it is claimed.

## Milestones

| | Scope | Status |
|---|---|---|
| M0 | Scaffold, minimal design, `cx` → GLSL, `PhasePortrait`, Prologue, monorepo wiring | done |
| M1 | Parts I–II (Ch. 1–6) | done |
| M2 | Parts III–IV (Ch. 7–12) | done |
| M3 | Part V (Ch. 13–15), zeros table (1000 zeros, tested against Odlyzko's tables), appendices | done |
| M4 | Proofread; UX audit at 390, 768 and 1440 px in both themes | in progress |

Deviations from the plan: the microscope differentiates numerically (no symbolic derivative); the Mercator atlas
was dropped with the minimal design; the CPU tile renderer is a low-resolution fallback only (ζ is drawn on the GPU in
single precision, which is enough for colours up to height ~200).
