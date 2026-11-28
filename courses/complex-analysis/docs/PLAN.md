# Course plan — *Complex Analysis*

The living plan for the course: decisions, curriculum, visualisations, conventions and milestones. Update it
when decisions change or chapters land. Status: **draft for review** (2026-11-28). Nothing is built yet.

The course teaches complex analysis from the complex numbers themselves to the Riemann Hypothesis, which was
announced as proved on 20 November 2026 (see Part VIII). It is a course you *look at*: every function is drawn,
every theorem has a picture that shows why it is true, and the reader can type any function and see it.

One picture runs through it: the **phase portrait**. Colour each point $z$ by the argument of $f(z)$, and the
colours wind around zeros one way and around poles the other way. The prologue uses it to count zeros by eye. Part
IV proves why the counting works, Part V turns it into the argument principle, and Part VII uses it to count the
zeros of $\zeta$. The last figure of the course is the phase portrait of $\zeta$ with every nontrivial zero on one
vertical line.

## Decisions (proposed — to agree)

| Topic | Proposal | Notes |
|---|---|---|
| Title | **Complex Analysis** | Slug `complex-analysis`, published at `/complex-analysis/`. Index tagline: *from the square root of −1 to the Riemann Hypothesis*. |
| Reader | **A software engineer** with first-year calculus | Derivatives, integrals, Taylor series, a little linear algebra (2×2 matrices). No complex analysis. Real-analysis, vector-calculus and topology background lives in appendices A–C, linked where first needed. |
| Independence | **Self-contained** | The zeta chapters overlap *The Prime Staircase* (Parts IV–VI there). They are taught in full here with the emphasis on the analysis; `:::bridge` callouts link both ways. |
| Proofs | **Picture, then sketch, then proof** | `::::zoom{levels="Picture, Sketch, Proof"}`. Every theorem carries a status chip: **proved**, **sketched**, **stated**, and one new status, **verified**: *formally verified in Lean, not yet refereed, no human-readable proof*. It is used for the 2026 theorem and only for it. |
| Reader's work | **Type functions, drag things, predict, prove** | Main activity types: *predict-then-reveal* (how many zeros inside this curve?), *construct* (type a function with a double pole at $i$ and no other singularities; checked numerically), *find the map* (type a Möbius map sending the disc to the half-plane), *numeric* answers (residues, integrals), quizzes, step-checked computations, proofs self-reviewed against a rubric. **No TypeScript code track** (open question 1). |
| Function language | `cx`, a small expression language | The reader types `(z^2 - 1)/(z - i)^2`, `exp(1/z)`, `sum(n, 1, 20, n^-z)`. One parser feeds a GLSL compiler (rendering), a Float64 JS evaluator (numerics and exercise checks) and a symbolic differentiator (amplitwist, Newton). §Engine. |
| Library | `src/lib/complex` | Pure TypeScript, no DOM, every module tested. §Engine. |
| Site | SvelteKit 2 + Svelte 5 (runes), `adapter-static`, TypeScript 6, the collection's Markdown-with-directives compiler (scaffolded from *The Prime Staircase*) | Single npm package, output `dist/`, base path `BASE_PATH` or `COURSES_BASE_PATH + /complex-analysis`. Wired into `scripts/build.mjs`, `site/index.html`, the README table and a CI workflow, like the other courses. |
| Rendering | **WebGL2 fragment shaders** for portraits and maps, our own small WebGL2 renderer for 3D, SVG overlays for handles and curves, Float64 CPU tiles in a Web Worker where float32 is not enough | No three.js, no charting library. Respect `prefers-reduced-motion`. Static CPU fallback when WebGL2 is missing. |
| Design | **"Atlas"** | §Look and feel. Shares the collection's `theme` key. |
| Language | British English | |

## Through-lines

1. **The phase portrait.** It appears in the prologue and in nearly every chapter. The reader learns to *read* it
   (Ch. 6: zeros, poles and their orders), learns why it works (Ch. 22: the argument principle), and finally reads
   $\zeta$ with it (Ch. 33).
2. **Four lenses.** Every function can be shown four ways, and one component switches between them (Ch. 5):
   the *mapping* view (a grid or picture in the $z$-plane and its image), the *phase portrait*, the *analytic
   landscape* (the surface $|f|$, coloured by phase) and the *Pólya vector field* $\overline{f(z)}$, which turns
   contour integrals into work and flux.
3. **Local looks linear.** Under the microscope (Ch. 10), a holomorphic function looks like rotate-and-scale. This
   single fact explains conformality, the Cauchy–Riemann equations, harmonicity, and why the landscape has no
   peaks.
4. **Integrals measure what is inside.** From $\oint dz/z = 2\pi i$ (Ch. 14) to Perron's formula (Ch. 34), a
   contour integral counts the singularities it encloses. The residue theorem is the hinge of the course.
5. **Proof honesty.** Every theorem shows its status chip. The final theorem's chip says what is true: verified by
   machine, not yet understood by people.

## Chapter template

The same as the collection: front matter (`number`, `title`, `summary`, `duration`, `prerequisites`, `theorems`,
`techniques`), then:

1. An opening picture to explore before any definition: always a live widget, never a static image.
2. Named sessions (`##`), each with an outcome, ending at natural stopping points.
3. Theorems with statuses; proofs as zoom levels.
4. One to three activities that reveal the central idea.
5. Bridges to other courses where they exist (*The Prime Staircase*, *Proofcraft*, *Euclid's Elements*).
6. A `:::key` summary and exercises.

Each chapter has an **emblem**: a small live phase portrait of its signature function (Ch. 18: $e^{1/z}$; Ch. 25:
$\Gamma$; Ch. 33: $\zeta$ near the first zero). It is shown in the contents and on the chapter's title card.

## Curriculum

Visualisations are listed per chapter as **Vis** (the widget and what it shows) and **Do** (the reader's
activity). The widgets marked ★ are the flagships: the ones to get exactly right.

### Prologue

**0 · Colours that count.** A polynomial's phase portrait. The reader drags its roots and watches the colour
wheels follow. Each root is a point around which every colour appears once, and a double root is one around which
they appear twice. Zoom out: far away, a degree-$n$ polynomial winds $n$ times. A glimpse of $\zeta$: a vertical
line of points where all the colours meet.
- **Vis** ★ *Root garden*: a full-bleed phase portrait with draggable zeros and poles.
- **Do** Predict the degree of a hidden polynomial from its portrait on a large circle.

### Part I — Numbers in the plane

**1 · An impossible number.** Cardano's formula and Bombelli's cubic $x^3 = 15x + 4$, whose real root $4$ is only
reachable through $\sqrt{-121}$. Complex numbers as pairs with a multiplication; field axioms; why $\mathbb{C}$
cannot be ordered.
- **Vis** *Bombelli's detour*: the real cubic's graph beside the complex plane, where the two cube roots
  $2 \pm i$ add up to the real root 4. *Multiplication machine*: drag $z$ and $w$; the product is drawn as
  similar triangles (rotate by $\arg w$, scale by $|w|$).
- **Do** Predict where $z \cdot w$ lands before releasing the handle.

**2 · Turning and stretching.** Modulus and argument, polar form, Euler's formula via $(1 + iθ/n)^n$, de
Moivre, roots of unity, trigonometric identities for free.
- **Vis** ★ *Euler's polygon*: $(1 + iθ/n)^n$ drawn as a chain of $n$ small rotate-and-scale steps; slide $n$
  from 1 to 1000 and the chain closes onto the unit circle at angle $θ$. *Roots of $z^n = w$*: drag $w$ and the
  regular $n$-gon of roots turns $1/n$ as fast.
- **Do** Find $\cos 5θ$ in terms of $\cos θ$ with one line of de Moivre (step-checked).

**3 · Geometry by algebra.** Distances, lines and circles as equations in $z$ and $\bar z$; the rigid motions and
similarities $z \mapsto az + b$ and $z \mapsto a\bar z + b$; Napoleon's theorem in three lines.
- **Vis** *Napoleon's triangles*: drag any triangle; the centres of the outer equilateral triangles always form an
  equilateral triangle, and the algebraic proof highlights each term as you hover.

**4 · The point at infinity.** Stereographic projection, the extended plane $\hat{\mathbb{C}}$, circles on the
sphere ↔ circles and lines in the plane, the chordal metric, limits at $\infty$.
- **Vis** ★ *Riemann sphere*: a 3D sphere above the plane. Drag a point in the plane and watch its ray to the
  north pole; draw a line and watch it become a circle through the pole. Later chapters reuse it with a phase
  portrait painted on the sphere.

### Part II — Picturing functions

**5 · Four dimensions on a flat page.** The graph of $f:\mathbb{C}\to\mathbb{C}$ lives in four dimensions, so we
need other pictures. Mapping view, phase portrait (and its enhanced form, with modulus rings and phase
isochromatics), analytic landscape, Pólya vector field. One function, four lenses.
- **Vis** ★ *The Lens* (the course's core component; §Engine): one function, four synchronised views, a shared
  cursor showing $z$, $f(z)$, $|f(z)|$ and $\arg f(z)$ wherever you point.
- **Do** Match four mystery functions to their four pictures.

**6 · Zeros and poles.** Polynomials and rational functions in the phase portrait. The order of a zero or pole,
read from the number and direction of colour cycles. Behaviour at $\infty$. The colour count on a big circle
equals zeros minus poles (seen here, proved in Ch. 22).
- **Vis** *Root garden*, extended with poles and orders. *Portrait puzzles*: a portrait is shown and the reader
  types a rational function that reproduces it; the widget overlays the two and shows the difference.
- **Do** *Construct*: type a rational function with exactly these zeros and poles (checked by sampling).

**7 · Exponential and logarithm.** $e^z$ maps horizontal lines to rays and vertical lines to circles, with period
$2\pi i$. The logarithm as its inverse; branches and branch cuts; powers $z^a$; $\sqrt z$. The Mercator projection
is the logarithm of a stereographic projection, which is why it preserves angles.
- **Vis** *Strip to plane*: a horizontal strip of height $2\pi$, with a picture on it, wrapped onto the punctured
  plane by $\exp$. *Where to cut*: rotate the branch cut of $\log$ and watch the colour seam move while the
  function stays the same everywhere else. ★ *The conformal atlas*: a world map in Mercator, and the same map
  composed with $\log$ and stereographic projection.

**8 · Riemann surfaces.** Multivaluedness healed by building the surface on which the function is single-valued:
$\sqrt z$, $\log z$, $z^{1/3}$, and $\sqrt{(z-a)(z-b)}$, whose two sheets glue into a tube.
- **Vis** ★ *Surface explorer*: 3D sheets for each function. Drag a point around a branch point in the plane and
  its lift climbs to the next sheet; go round twice (for $\sqrt z$) and it comes home.
- **Do** Predict which sheet the lift ends on after a given loop.

**9 · Möbius transformations.** Compositions of translations, dilations, rotations and inversion; circles to
circles; 2×2 matrices and composition as multiplication; the cross-ratio; three points determine the map; fixed
points and the four types (elliptic, hyperbolic, loxodromic, parabolic); every Möbius map is a motion of the Riemann
sphere followed by projection.
- **Vis** ★ *Möbius on the sphere*: move and rotate the sphere above the plane; the projected grid undergoes the
  corresponding Möbius map. *Three-point mapper*: drag three points to three targets and the unique map is drawn.
  *Flows*: the four types animated as flows between their fixed points.
- **Do** *Find the map*: type a Möbius map sending the unit disc to the upper half-plane (checked on sample points
  and boundary).

### Part III — Differentiation

**10 · The complex derivative.** The limit has to be the same from every direction. The *amplitwist*:
$f'(z)$ is a rotation and a scaling. The Cauchy–Riemann equations as "the Jacobian is a rotation-scale matrix".
$\bar z$ and $|z|^2$ fail the test, $z^2$ and $e^z$ pass it. Holomorphic functions.
- **Vis** ★ *The microscope*: pick a point and zoom in continuously. For a holomorphic $f$ the image of a tiny
  grid becomes a rotated, scaled copy of the grid; for $\bar z$, $z\,\mathrm{Re}\,z$ or a hand-drawn map, tiny
  circles become ellipses. The Jacobian matrix is displayed live and the Cauchy–Riemann residuals glow when
  nonzero.
- **Do** Predict, for five functions, whether the microscope will show circles or ellipses.

**11 · Conformal maps.** Angles are preserved where $f' \ne 0$ and multiplied by $k$ at a zero of order $k$ of
$f'$. The Joukowski map $z + 1/z$ and airfoils. A preview of Schwarz–Christoffel.
- **Vis** *Draw and map*: draw in the $z$-plane and the image appears in the $w$-plane, with right angles marked
  at crossing points. *Joukowski airfoil designer*: drag a circle's centre and radius and see the airfoil.

**12 · Harmonic functions and ideal flow.** Real and imaginary parts of holomorphic functions are harmonic;
harmonic conjugates; level curves meet at right angles. The complex potential of an ideal flow: uniform flow,
sources, sinks, vortices, dipoles, flow past a cylinder, then past an airfoil by Joukowski; the Kutta condition;
the Kutta–Joukowski lift theorem (stated). The same equations govern heat and electrostatics.
- **Vis** ★ *Flow sandbox*: place sources, sinks and vortices; thousands of particles follow the streamlines of
  $\overline{F'(z)}$. *Wing*: the cylinder flow mapped through Joukowski; a circulation slider moves the rear
  stagnation point until it sits on the trailing edge (the Kutta condition).

**13 · Power series.** Discs of convergence, Cauchy–Hadamard, termwise differentiation; $\exp$, $\sin$ and
$\cos$ as series. The real puzzle: the Taylor series of $1/(1+x^2)$ at 0 stops converging at $|x| = 1$
although nothing goes wrong on the real line. The reason is at $\pm i$.
- **Vis** ★ *Taylor discs*: the portrait of a partial sum beside the portrait of $f$. They agree inside a disc and
  disagree wildly outside it. Drag the centre and the disc grows until it touches the nearest singularity.
- **Do** Predict the radius of convergence of the series of $\tan z$ at 0, then check it.

### Part IV — Integration

**14 · Integrating along paths.** The contour integral as a limit of sums $\sum f(z_k)\,\Delta z_k$;
parametrisation; the ML inequality; $\oint z^n\,dz$ and the exceptional $\oint dz/z = 2\pi i$; antiderivatives
and path independence. Through the Pólya field, the real part of the integral is work and the imaginary part is
flux.
- **Vis** ★ *Path integrator*: draw any path over the Pólya field of $f$; the terms $f(z_k)\,\Delta z_k$ are drawn
  as arrows head to tail, and their chain converges to the integral as the subdivision refines.
- **Do** Predict $\oint z^n\,dz$ round the unit circle for $n = -3,\dots,3$ before the integrator runs.

**15 · Cauchy's theorem.** The proof by Green's theorem (assuming $f'$ continuous), Goursat's proof by triangle
subdivision (no such assumption), star-shaped domains, the deformation principle, the homotopy form (sketched).
- **Vis** *Goursat's zoom*: the triangle is quartered over and over, always keeping the piece with the largest
  integral, and the bound closes in. ★ *Deform a contour*: drag a loop around; the integral's value stays fixed
  until the loop crosses a pole, then jumps by $2\pi i$ times the residue.

**16 · Cauchy's integral formula.** The value at the centre is the average over a circle; values inside a curve
are determined by values on it; formulas for every derivative. Holomorphic implies infinitely differentiable and
analytic. Cauchy's estimates.
- **Vis** *Mean value dial*: a circle around $z_0$, the values on it sampled and averaged live, the average
  landing exactly on $f(z_0)$ for holomorphic $f$ and missing for others.

**17 · What Cauchy buys.** Liouville's theorem; the fundamental theorem of algebra (proved); the maximum modulus
principle; the identity theorem; the open mapping theorem; Morera's theorem; Schwarz's lemma.
- **Vis** ★ *The landscape has no peaks*: the analytic landscape of $|f|$ in 3D; it has pits at zeros and saddles
  where $f' = 0$, but never a peak. The reader drags the zeros around to try to make one. *Identity theorem*: two
  functions agreeing on a sequence with a limit point are forced to agree everywhere.

### Part V — Singularities and residues

**18 · Laurent series and singularities.** Laurent series on annuli; removable singularities, poles and essential
singularities; Riemann's removable-singularity theorem; Casorati–Weierstrass (proved); Picard's great theorem
(stated).
- **Vis** ★ *Into the essential singularity*: zoom without limit into $e^{1/z}$ at 0; every colour and every
  brightness returns at every scale. *Annulus explorer*: $1/((z-1)(z-2))$ has three Laurent expansions at 0, one
  on each annulus; the partial sums agree with $f$ only on their own annulus.

**19 · The residue theorem.** Residues and how to compute them (simple poles, poles of order $m$, quotient rule);
winding numbers; the general residue theorem.
- **Vis** *Residue ledger*: a contour over a field of poles; each enclosed pole shows its residue times its
  winding number, the ledger sums them, and the numerical quadrature agrees to many digits.
- **Do** Numeric: compute residues at four poles by hand, then check them against the ledger.

**20 · Real integrals by residues.** Rational functions over $\mathbb{R}$, trigonometric integrals over
$[0, 2\pi]$, Jordan's lemma and Fourier integrals, $\int \sin x/x$ by an indented contour, keyhole contours for
$\int x^{a-1}/(1+x)$, logarithmic integrals.
- **Vis** *Contour gallery*: each standard contour, with the arc's contribution shown as a number shrinking to 0
  as $R$ grows; the reader drags $R$ and $\varepsilon$.
- **Do** Choose the contour for a new integral (quiz), then evaluate it (numeric).

**21 · Summing series by residues.** $\pi\cot\pi z$ has residue 1 at every integer. Summing $\sum 1/n^2$ and
$\sum 1/(n^2 + a^2)$; the partial-fraction expansion of $\pi\cot\pi z$; $\zeta(2k)$ and the Bernoulli numbers.
- **Vis** *Expanding squares*: square contours grow past the integers and collect residues; the running total
  converges to $\pi^2/6$.

**22 · Counting zeros.** The argument principle; the winding number of the image curve; Rouché's theorem;
Hurwitz's theorem; a second proof of the fundamental theorem of algebra; numerical zero counting and locating.
- **Vis** ★ *Argument principle machine*: a contour in the $z$-plane and its image $f(\gamma)$ in the $w$-plane,
  traced in sync, with a live winding counter around 0 that equals zeros minus poles inside. ★ *Dog on a leash*:
  Rouché's theorem as a walker and a dog circling a lamp post; the leash is shorter than the walker's distance to
  the post, so the dog circles it the same number of times.
- **Do** *Zero hunt*: find all zeros of a given polynomial using only the counter and contours you draw.

### Part VI — The global theory

**23 · Analytic continuation.** Chains of discs, uniqueness, monodromy (back to Riemann surfaces), the Schwarz
reflection principle, natural boundaries.
- **Vis** *Disc chain*: drag a chain of overlapping discs around a branch point; each disc holds its own power
  series, and the last one comes back with a different value. *A wall of singularities*: the lacunary series
  $\sum z^{2^n}$ at the unit circle, zoomed. There is no gap to continue through.

**24 · Infinite products and entire functions.** Convergence of products; Euler's product for $\sin\pi z$;
Weierstrass factorisation; Jensen's formula; order of growth; Hadamard factorisation (sketched).
- **Vis** *Partial products*: the portrait of $\pi z\prod_{n\le N}(1 - z^2/n^2)$ converging to that of
  $\sin \pi z$. *Jensen's balance*: the average of $\log|f|$ on a circle, and the zeros inside it, kept in balance.

**25 · The Gamma function.** Euler's integral; continuation by the functional equation; poles at the
non-positive integers; the Weierstrass product; the reflection formula; Legendre's duplication; Bohr–Mollerup
(stated); Stirling's formula by the saddle-point method.
- **Vis** ★ *The Jahnke–Emde landscape*: $|\Gamma(z)|$ in 3D, after the famous 1909 relief model, with a rising
  row of spikes at the poles. *Steepest descent*: the saddle of the integrand of $\Gamma(n+1)$ and the path of
  steepest descent through it; the Gaussian approximation on top gives Stirling's formula.

**26 · Conformal mapping, globally.** The automorphisms of the disc; normal families and Montel's theorem; the
Riemann mapping theorem (proved); the Schwarz–Christoffel formula; boundary behaviour (Carathéodory, stated).
- **Vis** ★ *Map the disc onto anything*: the reader draws a polygon; a numerical Schwarz–Christoffel solver maps
  the disc onto it, with the disc's polar grid carried across. *Hyperbolic disc*: tiles that the disc
  automorphisms move.

**27 · Interlude: iteration** *(optional)*. Newton's method in $\mathbb{C}$ and its basins; Julia sets and the
Mandelbrot set; Montel's theorem explains why Julia sets are chaotic (sketched).
- **Vis** ★ *Newton's basins*: the basins of a cubic with draggable roots. *Julia explorer*: choose $c$ on the
  Mandelbrot set and see its Julia set beside it.

**28 · Fourier, Mellin and Poisson.** The Fourier transform of a Gaussian by shifting a contour; decay and
analyticity; the Mellin transform and its inversion along a vertical line; Poisson summation; Jacobi's
$\theta(1/t) = \sqrt t\,\theta(t)$.
- **Vis** *Shift the line*: a Mellin inversion integral whose vertical line is dragged left; every pole it crosses
  is collected as a residue term. This is the mechanism of Ch. 34. *Theta's symmetry*: the graph of $\theta(t)$
  and of $\theta(1/t)/\sqrt t$, which coincide.

**29 · Elliptic functions and modular forms** *(optional)*. Doubly periodic functions; Liouville's theorems for
them; the Weierstrass $\wp$ function; the modular group and its fundamental domain; Eisenstein series; the
$j$-invariant; theta as a modular form.
- **Vis** ★ *Lattice and torus*: drag the lattice's second period; the portrait of $\wp$ tiles the plane, and the
  fundamental parallelogram rolls up into a torus. ★ *The modular tessellation*: the upper half-plane (and the
  disc) tiled by the images of the fundamental domain, with the portrait of $j$ on it.

### Part VII — The zeta function

**30 · Zeta and the primes.** Dirichlet series and their half-planes of convergence; the Euler product (proved);
no zeros for $\mathrm{Re}\,s > 1$; why the primes are in $\zeta$, on one page.
- **Vis** ★ *Zeta spirals*: the partial sums $\sum_{n\le N} n^{-s}$ drawn as a polygonal path that spirals into
  $\zeta(s)$ for $\mathrm{Re}\,s > 1$ and wanders off for $\mathrm{Re}\,s \le 1$. *Sum against product*: the Euler
  product's partial products converge to the same point.

**31 · Continuing zeta.** The alternating series $\eta$ reaches $\mathrm{Re}\,s > 0$; the pole at $s = 1$ with
residue 1; Euler–Maclaurin takes $\zeta$ to the whole plane; values at the negative integers and Bernoulli
numbers; what "$1 + 2 + 3 + \dots = -1/12$" does and does not mean.
- **Vis** *The continued portrait*: $\zeta$'s phase portrait growing leftwards as each method takes over, with the
  region of each method shaded.

**32 · The functional equation.** Riemann's proof through $\theta$ and the Mellin transform, in full. The
completed function $\xi$ is entire and symmetric under $s \mapsto 1 - s$. Trivial zeros, the critical strip, and
$\xi(\tfrac12 + it)$ is real.
- **Vis** *Mirror*: the portrait of $\xi$, with the critical line as an axis of symmetry; fold it and the two
  halves coincide. The real graph of $\xi(\tfrac12 + it)$ beside it.

**33 · The zeros.** No zeros on $\mathrm{Re}\,s = 1$ (the $3 + 4\cos\theta + \cos 2\theta \ge 0$ trick, proved);
Hardy's $Z(t)$; the Riemann–Siegel formula (sketched); Gram points; the count $N(T)$ by the argument principle
(Riemann–von Mangoldt, proved); Hardy's theorem that infinitely many zeros lie on the line (sketched); how far the
zeros have been checked.
- **Vis** ★ *The critical-line curve*: $\zeta(\tfrac12 + it)$ traced in the $w$-plane as $t$ runs, looping
  through 0 at every zero, beside $Z(t)$ crossing its axis. ★ *Count them*: the rectangle contour around the
  critical strip up to height $T$, run through the argument principle machine of Ch. 22. The count matches the
  zeros table.
- **Do** Predict $N(T)$ for $T = 100$ from the Riemann–von Mangoldt formula, then count.

**34 · Primes from zeros.** Perron's formula as a contour integral; shifting the contour gives the explicit
formula for $\psi(x)$ as a sum over zeros; the prime staircase rebuilt from zeros. The prime number theorem proved
in full by Newman's analytic theorem: a proof that is pure contour integration.
- **Vis** ★ *The staircase from zeros*: $\psi(x)$ rebuilt from the first $N$ zeros, with a slider for $N$ from 1
  to 10 000. Each zero adds one wave and the corners sharpen. Ported from *The Prime Staircase*.
  *Perron's shift*: Ch. 28's widget applied to $-\zeta'/\zeta \cdot x^s/s$.

### Part VIII — The Riemann Hypothesis

**35 · The hypothesis.** The statement; the error term it gives (von Koch); the Lindelöf hypothesis; equivalent
forms analysts like (Li's criterion, the Nyman–Beurling criterion, Robin's inequality); the de Bruijn–Newman
constant: heat flow on $\xi$, $\Lambda \ge 0$ (Rodgers–Tao), and RH $\Leftrightarrow \Lambda \le 0$.
- **Vis** ★ *Heat flow on the zeros*: the zeros of the deformed function $H_t$ as the time $t$ changes. For
  $t < 0$, pairs of zeros collide on the real axis and leave it; the theorem says this begins exactly at
  $t = \Lambda = 0$.

**36 · A century and a half of attack.** Hardy (1914), Selberg's positive proportion, Levinson's third and
Conrey's two fifths; zero-density estimates; verified computations; Montgomery, Dyson, Odlyzko and random
matrices; and the Riemann Hypothesis for curves over finite fields, with Stepanov's elementary method in outline,
because that method is the stated inspiration of the 2026 proof.
- **Vis** *Spacings*: a histogram of normalised gaps between zeros against the GUE curve. *Hasse's bound*: point
  counts of elliptic curves mod $p$ against $p + 1 \pm 2\sqrt p$.

**37 · The proof of 2026.** What was announced on 20 November 2026 and by whom; the statements proved (RH and GRH
for Dirichlet $L$-functions); the form of the proof (Lean 4; the size of the original and of the condensed
version); how it was checked (the statement imported from Mathlib, comparator tools, independent kernels) and
what that does and does not establish. Then the route, taught at two depths:
1. **The analytic reduction, proved here** (if the statement checks out against the primary sources): a smoothed
   error term for $\psi$, whose Mellin transform has poles at the zeros of $\zeta$, and a Landau–Turán-type
   oscillation argument showing that an intermittent bound on it already implies RH. This is complex analysis
   the reader can follow line by line with the tools of Parts IV–VII.
2. **The arithmetic engine, described, not proved.** It uses chains of theta lifts between automorphic forms,
   playing the role of Stepanov's auxiliary polynomial, and Arakelov-theoretic size comparisons. The chip is
   **stated**, and the text says plainly that this is the Langlands programme and arithmetic geometry, far
   beyond this course, and that no human-readable account had been published at the time of writing.
- **Vis** *The route*: a dependency map of the proof's main steps, each node marked by its status in this course
  (proved here / stated) and linked to the chapter that teaches the ingredient. ★ *Now unconditional*: a board of
  every RH-conditional result in this course (and in *The Prime Staircase*): von Koch's error term, Robin's
  inequality, the Lindelöf hypothesis, $\Lambda = 0$, Cramér's bound on prime gaps, deterministic Miller
  primality testing (from GRH). Each card flips from *conditional* to **verified**. Every card is checked against
  the theorem's exact scope before it flips.

**38 · Epilogue: beyond.** What remains open after the proof: the Riemann Hypothesis for $L$-functions beyond
Dirichlet's, pair correlation, simplicity of the zeros, the twin prime conjecture. What the human understanding of
the proof still owes. A map of the whole course.

### Appendices

- **A · Real analysis toolkit.** Sequences and series, uniform convergence, the Weierstrass M-test, interchanging
  limits, sums and integrals.
- **B · Vector calculus.** Line integrals, Green's theorem, div and curl in the plane (for the Pólya field).
- **C · Topology of the plane.** Open, closed, connected, compact, simply connected; the Jordan curve theorem
  (stated).
- **D · The `cx` language and the `complex` library.** Reference for what the reader can type, and for the library.
- **E · Glossary, timeline and bibliography.**

## Engine

### The `cx` function language

- Grammar: numbers, `i`, `z` (and `s`, `w`, `t` where a widget names them), `+ - * / ^`, implicit multiplication
  (`2z`, `z(z-1)`), functions `exp log sqrt sin cos tan sinh cosh conj re im abs arg gamma zeta eta theta wp j`,
  finite `sum(n, a, b, expr)` and `prod(n, a, b, expr)`, and named parameters bound to sliders (`a`, `b`, `c`).
- Back ends: **GLSL** (portraits, maps, landscapes; float32), **JS Float64** (numerics, exercise checks,
  high-precision tiles), **symbolic derivative** (amplitwist, Newton, conformality checks).
- Errors are shown inline as you type (unknown name, unbalanced brackets), and the last valid function stays drawn.
- Exercise checks sample the reader's function and the reference at random points away from singularities. For
  "construct" tasks they check properties instead (residues, orders, values on a boundary), so any correct answer
  passes, not only the reference.

### The `complex` library (`src/lib/complex`)

`complex` (arithmetic, allocation-free variants for hot loops), `elementary` (exp, log and powers with explicit
branches), `mobius` (2×2 matrices, fixed points, classification, cross-ratio), `series` (power, Laurent and
Dirichlet partial sums), `contour` (paths, adaptive Gauss–Kronrod on parametrised curves, winding numbers),
`roots` (Newton, Aberth–Ehrlich for polynomials, argument-principle counting), `gamma` (Lanczos with reflection),
`zeta` (Borwein's algorithm and Euler–Maclaurin for general $s$, Riemann–Siegel for large $t$, $Z(t)$, $\xi$),
`theta`, `elliptic` ($\wp$, $j$), `sc` (Schwarz–Christoffel parameter solver), `flow` (complex potentials),
`zeros` (table of the first 10 000 zeros of $\zeta$, computed by a course script with the course's own
Riemann–Siegel code and tested against published values, as in *The Prime Staircase*). Every module has tests.

### Renderers

| Component | What it draws | How |
|---|---|---|
| `PhasePortrait` | Phase, enhanced phase (log-modulus rings, phase isochromatics), conformal checkerboard, mapped picture | WebGL2 fragment shader compiled from `cx`; CPU Float64 tiles in a worker for $\zeta$ high up the strip and for deep zooms |
| `MapView` | $z$-plane and $w$-plane side by side; grid, strokes and pictures carried across | Forward map for strokes and grids; inverse sampling in the shader for pictures |
| `Landscape` | The surface $\lvert f\rvert$ or $\log\lvert f\rvert$ coloured by phase | Own minimal WebGL2 mesh renderer, orbit by drag, pinch or keyboard |
| `Sphere` | The Riemann sphere, with a projection and a painted portrait | Same renderer; a sphere mesh shaded by the portrait shader |
| `Surface` | Riemann surfaces of algebraic functions and $\log$ | Parametric sheets, lifted paths |
| `Field` | Pólya fields and flows with particles | Advected particles on a canvas (GPU when available) |
| `ContourLab` | Draggable and drawable curves, arrow chains, image curves, winding counters, residue ledgers | SVG overlay plus `contour` numerics |
| `Plot` | Real graphs ($Z(t)$, $\theta$, $\psi(x)$) | SVG, d3-scale |

Every renderer shares the same interactions: pan and zoom by wheel, drag, pinch and keyboard; a coordinate
readout ($z$, $f(z)$, $|f|$, $\arg f$) on hover or tap; handles that can be nudged with arrow keys; reset view;
play and pause for animations (paused by default under `prefers-reduced-motion`).

### Colour, accessibility and performance

- The phase wheel is the one place where full hue is essential. Default: a perceptually uniform cyclic colour
  map, so no hue looks like a false edge. Options: the classic HSV wheel (for comparison with books), and a
  colour-blind-safe scheme. The phase isochromatics (lines at multiples of $\pi/6$) make every portrait readable
  without hue. The colour wheel legend is always one tap away.
- Each figure has a text alternative that says what to notice ("three colour cycles round the origin,
  anticlockwise: a zero of order 3").
- Budget: 60 fps at 1440 px on a mid-range laptop; on phones the portrait renders at reduced resolution while
  moving and sharpens when still. No horizontal overflow at 360 px. Shader compilation is cached per expression.

## Look and feel — "Atlas"

After nineteenth-century hand-coloured atlas plates. Conformal maps are maps, and the Mercator projection is
in Ch. 7. The page stays quiet so the portraits can be loud.

- **Day:** warm atlas paper, sepia-black ink, a fine graticule (thin latitude and longitude lines) as the
  background of figures, one accent colour (a deep cartographer's blue) for UI, links and handles. Portraits sit
  in plate frames with engraved-style captions ("Plate 18. $e^{1/z}$ near the origin").
- **Night:** a star-chart navy, cream ink, the graticule in faint gold; the portraits are unchanged, since their
  colours are data.
- **Fonts (proposed):** a display serif with classical italics for titles (EB Garamond or Cormorant), Source Serif
  4 (prose), IBM Plex Sans (UI), JetBrains Mono (numbers and the `cx` editor).
- Colours only through tokens in `src/app.css` (`--ink`, `--paper`, `--accent`, `--zero`, `--pole`, `--contour`,
  `--series-*`). Zeros and poles get fixed marker shapes (a filled dot for a zero, a ring for a pole), not only
  colours.

## Facts and sources

Every date, record and number is cited in `content/bibliography.yaml` or computed in a test. Part VIII rests on
news that is days old. Chapter 37 is written last, and only from primary sources: the announcement, the Lean
repositories, the Lean FRO / Mathlib statement, and the published outlines. Secondary accounts (encyclopaedia
articles, blogs) are leads, not sources. Where the primary sources do not settle a point, the chapter says less.
What is known so far (2026-11-28, from secondary sources, to be confirmed): announced 20 November 2026 by Levent
Alpöge, developed with an unreleased Claude model; Lean 4; RH and GRH for Dirichlet $L$-functions; the Lean
community reported the five headline theorems checked against the canonical Mathlib statements; a condensed
version by Luke Sernau followed on 25 November; no refereed or complete human-readable account yet.

## Milestones

| | Scope | Status |
|---|---|---|
| M0 | Scaffold (site, compiler, design "Atlas", `cx` parser and GLSL back end, `PhasePortrait`, `complex` skeleton), Prologue, monorepo wiring | — |
| M1 | Part I and II; `Sphere`, `Surface`, `MapView` | — |
| M2 | Part III; `Landscape`, `Field`, the microscope | — |
| M3 | Part IV and appendices A–C; `ContourLab` | — |
| M4 | Part V | — |
| M5 | Part VI (including the optional chapters, if kept); Schwarz–Christoffel solver | — |
| M6 | Part VII; zeros table; CPU tiles for $\zeta$ | — |
| M7 | Part VIII; Ch. 37 from primary sources, re-checked just before merge | — |
| M8 | Epilogue, appendices D–E, proofread, UX audit at 390, 768 and 1440 px in both themes | — |

## Open questions

1. **Code track.** Proposed: no TypeScript exercises; the reader types `cx` functions instead. Alternative: an
   optional handful (complex arithmetic, a contour integrator, a Newton fractal, a zero counter).
2. **Optional chapters.** Keep Ch. 27 (iteration) and Ch. 29 (elliptic functions and modular forms), or cut them
   to shorten the road to $\zeta$?
3. **The proof chapter.** Is the two-depth treatment in Ch. 37 right: prove the analytic reduction, describe the
   arithmetic engine?
4. **The Prime Staircase.** Its Chapter 28 still states RH as open. Should it be updated, in a separate change?
5. **Design.** "Atlas", or another direction?
