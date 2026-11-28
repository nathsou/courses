# Course plan — *Complex Analysis*

The living plan for the course: decisions, curriculum, visualisations, conventions and milestones. Update it
when decisions change or chapters land. Status: **draft for review** (revised 2026-11-28). Nothing is built yet.

The course teaches complex analysis from the complex numbers themselves through the full classical theory:
geometry, integration, residues, harmonic functions, conformal mapping, special functions, Riemann surfaces
and the theory's uses in engineering and combinatorics. It **ends** on the Riemann zeta function and the Riemann
Hypothesis, which was proved true in November 2026. Complex analysis comes first; ζ is the destination, not the
organising principle. It is a course you *look at*. Every function is drawn, every theorem has a picture that
shows why it is true, and the reader can type any function and see it.

One picture runs through it: the **phase portrait**. Colour each point $z$ by the argument of $f(z)$, and the
colours wind around zeros one way and around poles the other way. The prologue uses it to count zeros by eye;
Part IV proves why that works; Part V turns it into the argument principle; Part VI uses it to decide whether
a feedback loop is stable. The last figure of the course is the phase portrait of $\zeta$, with every nontrivial
zero on one vertical line.

## Decisions

| Topic | Decision | Status | Notes |
|---|---|---|---|
| Title | **Complex Analysis** | agreed | Slug `complex-analysis`, published at `/complex-analysis/`. Index tagline: *from the square root of −1 to the Riemann Hypothesis*. |
| Scope | **Complex analysis first, ending on RH** | agreed | Parts I–VIII are the classical theory and its applications, chosen on their own merits. Part IX (ζ and RH) is the finale, five chapters long. Number-theoretic depth (prime races, random matrices, finite fields) belongs to *The Prime Staircase*, not here. |
| The 2026 theorem | **Mentioned, not explained** | agreed | Ch. 42 says that the Riemann Hypothesis has been proved true (2026) and that its consequences are now theorems. Nothing about the proof itself: no method, no people, no verification story. Status chip **stated**. |
| Reader | **A software engineer** with first-year calculus | proposed | Derivatives, integrals, Taylor series, a little linear algebra (2×2 matrices). No complex analysis. Real-analysis, vector-calculus and topology background lives in appendices A–C, linked where first needed. |
| Independence | **Self-contained** | proposed | The zeta chapters overlap *The Prime Staircase*. They are taught in full here, with the emphasis on the analysis, and `:::bridge` callouts link to it. *The Prime Staircase* itself is not changed. |
| Proofs | **Picture, then sketch, then proof** | proposed | `::::zoom{levels="Picture, Sketch, Proof"}`. Every theorem carries a status chip: **proved**, **sketched** or **stated**. |
| Reader's work | **Type functions, drag things, predict, prove** | agreed (no code track) | *Predict-then-reveal* (how many zeros inside this curve? is this loop stable?), *construct* (type a function with a double pole at $i$ and nothing else; checked by property), *find the map* (type a Möbius map sending the disc to the half-plane), *numeric* answers (residues, integrals), quizzes, step-checked computations, proofs self-reviewed against a rubric. **No TypeScript code exercises.** |
| Optional chapters | **Kept** | agreed | Ch. 37 (iteration) and the elliptic/modular pair (Ch. 34–35) stay in the main sequence, marked optional where nothing later depends on them. |
| Function language | `cx`, a small expression language | proposed | The reader types `(z^2 - 1)/(z - i)^2`, `exp(1/z)`, `sum(n, 1, 20, n^-z)`. One parser feeds a GLSL compiler (rendering), a Float64 JS evaluator (numerics and exercise checks) and a symbolic differentiator. §Engine. |
| Library | `src/lib/complex` | proposed | Pure TypeScript, no DOM, every module tested. §Engine. |
| Site | SvelteKit 2 + Svelte 5 (runes), `adapter-static`, TypeScript 6, the collection's Markdown-with-directives compiler (scaffolded from *The Prime Staircase*) | proposed | Single npm package, output `dist/`, base path `BASE_PATH` or `COURSES_BASE_PATH + /complex-analysis`. Wired into `scripts/build.mjs`, `site/index.html`, the README table and a CI workflow, like the other courses. |
| Rendering | **WebGL2 fragment shaders** for portraits and maps, our own small WebGL2 renderer for 3D, SVG overlays for handles and curves, Float64 CPU tiles in a Web Worker where float32 is not enough | proposed | No three.js, no charting library. Respect `prefers-reduced-motion`. Static CPU fallback when WebGL2 is missing. |
| Sound | Web Audio in the filters chapter (Ch. 24) | proposed | Off by default. |
| Design | **"Atlas"** | proposed | §Look and feel. Shares the collection's `theme` key. |
| Language | British English | agreed | |

## Through-lines

1. **The phase portrait.** It appears in the prologue and in nearly every chapter. The reader learns to *read* it
   (Ch. 5: zeros, poles and their orders), learns why it works (Ch. 21: the argument principle), uses it in
   engineering (Ch. 22: Nyquist), and finally reads $\zeta$ with it (Ch. 40).
2. **Four lenses.** Every function can be shown four ways, and one component switches between them (Ch. 4):
   the *mapping* view (a grid or picture in the $z$-plane and its image), the *phase portrait*, the *analytic
   landscape* (the surface $|f|$, coloured by phase) and the *Pólya vector field* $\overline{f(z)}$, which turns
   contour integrals into work and flux.
3. **Local looks linear.** Under the microscope (Ch. 9), a holomorphic function looks like rotate-and-scale. This
   single fact explains conformality, the Cauchy–Riemann equations, harmonicity, and why the landscape has no
   peaks.
4. **Integrals measure what is inside.** From $\oint dz/z = 2\pi i$ (Ch. 13) through residues, Bromwich
   inversion and coefficient asymptotics to Perron's formula (Ch. 41), a contour integral counts the singularities
   it encloses. The residue theorem is the hinge of the course.
5. **Three geometries.** The sphere (Ch. 3, 8), the plane and the disc (Ch. 27): curvature positive, zero and
   negative. Möbius maps act on all three, the Riemann mapping theorem (Ch. 28) puts every simply connected domain
   into one of them, and uniformisation (Ch. 36) does the same for every Riemann surface.

## Chapter template

The same as the collection: front matter (`number`, `title`, `summary`, `duration`, `prerequisites`, `theorems`,
`techniques`), then:

1. An opening picture to explore before any definition: always a live widget, never a static image.
2. Named sessions (`##`), each with an outcome, ending at natural stopping points.
3. Theorems with statuses; proofs as zoom levels.
4. One to three activities that reveal the central idea.
5. Bridges to other courses where they exist (*The Prime Staircase*, *Proofcraft*, *Euclid's Elements*,
   *Digital Circuits* for filters).
6. A `:::key` summary and exercises.

Each chapter has an **emblem**: a small live phase portrait of its signature function (Ch. 17: $e^{1/z}$; Ch. 32:
$\Gamma$; Ch. 40: $\zeta$ near the first zero). It is shown in the contents and on the chapter's title card.

## Curriculum

43 chapters in nine parts, about an hour each. Visualisations are listed per chapter as **Vis** (the widget and
what it shows) and **Do** (the reader's activity). Widgets marked ★ are the flagships: the ones to get exactly
right.

### Prologue

**0 · Colours that count.** A polynomial's phase portrait. The reader drags its roots and watches the colour
wheels follow. Each root is a point around which every colour appears once, and a double root is one around which
they appear twice. Zoom out: far away, a degree-$n$ polynomial winds $n$ times.
- **Vis** ★ *Root garden*: a full-bleed phase portrait with draggable zeros and poles.
- **Do** Predict the degree of a hidden polynomial from its portrait on a large circle.

### Part I — Numbers in the plane

**1 · An impossible number.** Cardano's formula and Bombelli's cubic $x^3 = 15x + 4$, whose real root $4$ is only
reachable through $\sqrt{-121}$. Complex numbers as pairs with a multiplication; field axioms; why $\mathbb{C}$
cannot be ordered. Geometry by algebra: lines and circles in $z$ and $\bar z$, the similarities
$z \mapsto az + b$, Napoleon's theorem in three lines.
- **Vis** *Bombelli's detour*: the real cubic's graph beside the complex plane, where the cube roots $2 \pm i$ add
  up to the real root 4. *Multiplication machine*: drag $z$ and $w$; the product is drawn as similar triangles.
  *Napoleon's triangles*: drag any triangle; the outer equilateral triangles' centres always form an equilateral
  triangle.
- **Do** Predict where $z \cdot w$ lands before releasing the handle.

**2 · Turning and stretching.** Modulus and argument, polar form, Euler's formula via $(1 + iθ/n)^n$, de
Moivre, roots of unity, trigonometric identities for free.
- **Vis** ★ *Euler's polygon*: $(1 + iθ/n)^n$ drawn as a chain of $n$ small rotate-and-scale steps; slide $n$
  from 1 to 1000 and the chain closes onto the unit circle at angle $θ$. *Roots of $z^n = w$*: drag $w$ and the
  regular $n$-gon of roots turns $1/n$ as fast.
- **Do** Find $\cos 5θ$ in terms of $\cos θ$ with one line of de Moivre (step-checked).

**3 · The point at infinity.** Stereographic projection, the extended plane $\hat{\mathbb{C}}$, circles on the
sphere ↔ circles and lines in the plane, the chordal metric, limits at $\infty$.
- **Vis** ★ *Riemann sphere*: a 3D sphere above the plane. Drag a point in the plane and watch its ray to the
  north pole; draw a line and watch it become a circle through the pole. Reused later with a portrait painted on
  the sphere.

### Part II — Picturing functions

**4 · Four dimensions on a flat page.** The graph of $f:\mathbb{C}\to\mathbb{C}$ lives in four dimensions, so we
need other pictures. Mapping view, phase portrait (and its enhanced form, with modulus rings and phase
isochromatics), analytic landscape, Pólya vector field. One function, four lenses.
- **Vis** ★ *The Lens* (the course's core component; §Engine): one function, four synchronised views, a shared
  cursor showing $z$, $f(z)$, $|f(z)|$ and $\arg f(z)$ wherever you point.
- **Do** Match four mystery functions to their four pictures.

**5 · Zeros and poles.** Polynomials and rational functions in the phase portrait. The order of a zero or pole,
read from the number and direction of colour cycles. Behaviour at $\infty$. The colour count on a big circle
equals zeros minus poles (seen here, proved in Ch. 21).
- **Vis** *Root garden*, extended with poles and orders. *Portrait puzzles*: a portrait is shown and the reader
  types a rational function that reproduces it; the widget overlays the two.
- **Do** *Construct*: type a rational function with exactly these zeros and poles.

**6 · Exponential and logarithm.** $e^z$ maps horizontal lines to rays and vertical lines to circles, with period
$2\pi i$. The logarithm as its inverse; branches and branch cuts; powers $z^a$; $\sqrt z$. The Mercator projection
is the logarithm of a stereographic projection, which is why it preserves angles.
- **Vis** *Strip to plane*: a horizontal strip of height $2\pi$, with a picture on it, wrapped onto the punctured
  plane by $\exp$. *Where to cut*: rotate the branch cut of $\log$ and watch the colour seam move while nothing
  else changes. ★ *The conformal atlas*: a world map in Mercator, and the same map passed through $\log$ and
  stereographic projection.

**7 · Riemann surfaces, first look.** Multivaluedness healed by building the surface on which the function is
single-valued: $\sqrt z$, $\log z$, $z^{1/3}$, and $\sqrt{(z-a)(z-b)}$, whose two sheets glue into a tube.
- **Vis** ★ *Surface explorer*: 3D sheets for each function. Drag a point around a branch point in the plane and
  its lift climbs to the next sheet; go round twice (for $\sqrt z$) and it comes home.
- **Do** Predict which sheet the lift ends on after a given loop.

**8 · Möbius transformations.** Compositions of translations, dilations, rotations and inversion; circles to
circles; 2×2 matrices and composition as multiplication; the cross-ratio; three points determine the map; fixed
points and the four types (elliptic, hyperbolic, loxodromic, parabolic); every Möbius map is a motion of the
Riemann sphere followed by projection.
- **Vis** ★ *Möbius on the sphere*: move and rotate the sphere above the plane; the projected grid undergoes the
  corresponding Möbius map. *Three-point mapper*: drag three points to three targets and the unique map is drawn.
  *Flows*: the four types animated as flows between their fixed points.
- **Do** *Find the map*: type a Möbius map sending the unit disc to the upper half-plane.

### Part III — Differentiation

**9 · The complex derivative.** The limit has to be the same from every direction. The *amplitwist*:
$f'(z)$ is a rotation and a scaling. The Cauchy–Riemann equations as "the Jacobian is a rotation-scale matrix".
$\bar z$ and $|z|^2$ fail, $z^2$ and $e^z$ pass. Holomorphic functions.
- **Vis** ★ *The microscope*: pick a point and zoom in continuously. For a holomorphic $f$ the image of a tiny
  grid becomes a rotated, scaled copy of the grid; for $\bar z$, $z\,\mathrm{Re}\,z$ or a hand-drawn map, tiny
  circles become ellipses. The Jacobian is displayed live and the Cauchy–Riemann residuals glow when nonzero.
- **Do** Predict, for five functions, whether the microscope will show circles or ellipses.

**10 · Conformal maps.** Angles are preserved where $f' \ne 0$ and multiplied by $k$ at a zero of order $k$ of
$f'$. The Joukowski map $z + 1/z$. Mapping one region onto another by composing standard maps.
- **Vis** *Draw and map*: draw in the $z$-plane and the image appears in the $w$-plane, with right angles marked
  at crossing points. *Joukowski airfoil designer*: drag a circle's centre and radius and see the airfoil.
- **Do** *Find the map*: send a quarter-disc onto the unit disc by a chain of maps typed in `cx`.

**11 · Harmonic functions and ideal flow.** Real and imaginary parts of holomorphic functions are harmonic;
harmonic conjugates; level curves meet at right angles. The complex potential of an ideal flow: uniform flow,
sources, sinks, vortices, dipoles, flow past a cylinder, then past an airfoil by Joukowski; the Kutta condition;
the Kutta–Joukowski lift theorem (stated). The same equations govern heat and electrostatics.
- **Vis** ★ *Flow sandbox*: place sources, sinks and vortices; thousands of particles follow the streamlines.
  *Wing*: the cylinder flow mapped through Joukowski; a circulation slider moves the rear stagnation point onto
  the trailing edge (the Kutta condition).

**12 · Power series.** Discs of convergence, Cauchy–Hadamard, termwise differentiation; $\exp$, $\sin$ and
$\cos$ as series. The real puzzle: the Taylor series of $1/(1+x^2)$ at 0 stops converging at $|x| = 1$
although nothing goes wrong on the real line. The reason is at $\pm i$.
- **Vis** ★ *Taylor discs*: the portrait of a partial sum beside the portrait of $f$. They agree inside a disc and
  disagree wildly outside it. Drag the centre and the disc grows until it touches the nearest singularity.
- **Do** Predict the radius of convergence of the series of $\tan z$ at 0, then check it.

### Part IV — Integration

**13 · Integrating along paths.** The contour integral as a limit of sums $\sum f(z_k)\,\Delta z_k$;
parametrisation; the ML inequality; $\oint z^n\,dz$ and the exceptional $\oint dz/z = 2\pi i$; antiderivatives
and path independence. Through the Pólya field, the real part of the integral is work and the imaginary part is
flux.
- **Vis** ★ *Path integrator*: draw any path over the Pólya field of $f$; the terms $f(z_k)\,\Delta z_k$ are drawn
  as arrows head to tail, and the chain converges to the integral as the subdivision refines.
- **Do** Predict $\oint z^n\,dz$ round the unit circle for $n = -3,\dots,3$ before the integrator runs.

**14 · Cauchy's theorem.** The proof by Green's theorem (assuming $f'$ continuous), Goursat's proof by triangle
subdivision (no such assumption), star-shaped domains, the deformation principle, the homotopy form (sketched).
- **Vis** *Goursat's zoom*: the triangle is quartered over and over, always keeping the piece with the largest
  integral, and the bound closes in. ★ *Deform a contour*: drag a loop around; the integral's value stays fixed
  until the loop crosses a pole, then jumps by $2\pi i$ times the residue.

**15 · Cauchy's integral formula.** The value at the centre is the average over a circle; values inside a curve
are determined by values on it; formulas for every derivative. Holomorphic implies infinitely differentiable and
analytic. Cauchy's estimates. A practical bonus: on a circle the trapezoidal rule converges exponentially fast,
so Taylor coefficients can be computed by a discrete Fourier transform.
- **Vis** *Mean value dial*: a circle around $z_0$, the values on it sampled and averaged live, the average
  landing exactly on $f(z_0)$ for holomorphic $f$ and missing for others. *Coefficients by sampling*: $N$ points
  on a circle, the error of the computed coefficients against $N$ on a log scale.

**16 · What Cauchy buys.** Liouville's theorem; the fundamental theorem of algebra (proved); the maximum modulus
principle; the identity theorem; the open mapping theorem; Morera's theorem; limits of holomorphic functions are
holomorphic (Weierstrass).
- **Vis** ★ *The landscape has no peaks*: the analytic landscape of $|f|$ in 3D; it has pits at zeros and saddles
  where $f' = 0$, but never a peak. The reader drags the zeros around to try to make one. *Identity theorem*: two
  functions agreeing on a sequence with a limit point are forced to agree everywhere.

### Part V — Singularities and residues

**17 · Laurent series and singularities.** Laurent series on annuli; removable singularities, poles and essential
singularities; Riemann's removable-singularity theorem; Casorati–Weierstrass (proved); Picard's great theorem
(stated).
- **Vis** ★ *Into the essential singularity*: zoom without limit into $e^{1/z}$ at 0; every colour and every
  brightness returns at every scale. *Annulus explorer*: $1/((z-1)(z-2))$ has three Laurent expansions at 0, one
  on each annulus; each partial sum agrees with $f$ only on its own annulus.

**18 · The residue theorem.** Residues and how to compute them (simple poles, poles of order $m$, quotient rule);
winding numbers; the general residue theorem.
- **Vis** *Residue ledger*: a contour over a field of poles; each enclosed pole shows its residue times its
  winding number, the ledger sums them, and the numerical quadrature agrees to many digits.
- **Do** Numeric: compute residues at four poles by hand, then check them against the ledger.

**19 · Real integrals by residues.** Rational functions over $\mathbb{R}$, trigonometric integrals over
$[0, 2\pi]$, Jordan's lemma and Fourier integrals, $\int \sin x/x$ by an indented contour, keyhole contours for
$\int x^{a-1}/(1+x)$, logarithmic integrals.
- **Vis** *Contour gallery*: each standard contour, with the arc's contribution shown as a number shrinking to 0
  as $R$ grows; the reader drags $R$ and $\varepsilon$.
- **Do** Choose the contour for a new integral (quiz), then evaluate it (numeric).

**20 · Summing series by residues.** $\pi\cot\pi z$ has residue 1 at every integer. Summing $\sum 1/n^2$ and
$\sum 1/(n^2 + a^2)$; the partial-fraction expansion of $\pi\cot\pi z$; $\sum 1/n^{2k}$ and the Bernoulli
numbers.
- **Vis** *Expanding squares*: square contours grow past the integers and collect residues; the running total
  converges to $\pi^2/6$.

**21 · Counting zeros.** The argument principle; the winding number of the image curve; Rouché's theorem;
Hurwitz's theorem; a second proof of the fundamental theorem of algebra; numerical zero counting and locating.
- **Vis** ★ *Argument principle machine*: a contour in the $z$-plane and its image $f(\gamma)$ in the $w$-plane,
  traced in sync, with a live winding counter around 0 that equals zeros minus poles inside. ★ *Dog on a leash*:
  Rouché's theorem as a walker and a dog circling a lamp post; the leash is shorter than the walker's distance to
  the post, so the dog circles it the same number of times.
- **Do** *Zero hunt*: find all zeros of a given polynomial using only the counter and contours you draw.

### Part VI — Complex analysis at work

**22 · Transforms and stability.** The Laplace transform; inversion by the Bromwich integral and residues; poles as
modes (decaying, growing, oscillating); transfer functions; the Nyquist stability criterion as the argument
principle applied to a feedback loop; gain and phase margins.
- **Vis** ★ *Pole–zero lab*: drag the poles and zeros of a transfer function in the $s$-plane; the impulse and
  step responses update beside it, and growing modes light up as poles cross the imaginary axis. ★ *Nyquist
  plot*: the image of the imaginary axis under the loop gain, with the encirclements of $-1$ counted live;
  turn up the gain until the closed loop goes unstable.
- **Do** Predict, from a Nyquist plot alone, how many closed-loop poles lie in the right half-plane.

**23 · Signals and filters.** The $z$-transform; the unit circle as the frequency axis; frequency response as a
ratio of distances to zeros and poles; designing a digital filter by placing them; causality, stability and the
unit disc; the Hilbert transform and the Kramers–Kronig relations (causality forces the real and imaginary parts of
a response to determine each other).
- **Vis** ★ *Filter designer*: place poles and zeros in the $z$-plane; the magnitude and phase response are drawn
  as you drag, and noise or music played through the filter changes in real time (Web Audio, off by default).
- **Do** Build a notch filter that removes a 50 Hz hum (checked on the response).

**24 · Counting with singularities.** Generating functions as analytic functions; the radius of convergence sets
the exponential growth of the coefficients; poles give geometric terms (Fibonacci, derangements and $1/e$);
square-root singularities give $n^{-3/2}$ terms (Catalan numbers, trees); transfer theorems (stated, after Flajolet
and Odlyzko); the partition numbers and the Hardy–Ramanujan formula (stated, with the circle method in outline).
- **Vis** *Nearest singularity wins*: the portrait of a generating function beside the ratio of predicted to
  actual coefficients, which tends to 1; drag a singularity and the growth rate changes.
- **Do** Predict the growth of the number of binary trees with $n$ nodes from the singularity of its generating
  function.

**25 · Asymptotics and saddle points.** Laplace's method; the saddle-point method and steepest descent; Stirling's
formula; the Airy function, whose asymptotics change form across Stokes lines.
- **Vis** ★ *Steepest descent*: the landscape of an integrand's exponent with its saddle; the reader drags the
  contour of integration, and the path through the saddle along steepest descent is the one where the integral
  concentrates. *Stokes lines*: the portrait of $\mathrm{Ai}(z)$ with the sectors where each asymptotic form holds.

### Part VII — Harmonic functions and geometry

**26 · The Dirichlet problem.** The mean-value property and the maximum principle for harmonic functions; the
Poisson kernel; solving the Dirichlet problem on the disc; Harnack's inequality; moving the solution to other
regions by conformal maps; harmonic measure and Brownian motion (Kakutani, stated); subharmonic functions in
outline.
- **Vis** ★ *Paint the boundary*: paint temperatures on the rim of a disc (or of any region drawn and mapped
  conformally) and the steady-state temperature inside appears. *Random walkers*: walkers started at a point
  wander until they hit the rim, and the average of the boundary values they hit converges to the solution at
  that point.

**27 · The hyperbolic disc.** The automorphisms of the disc; Schwarz's lemma and the Schwarz–Pick theorem; the
Poincaré metric; geodesics as circles orthogonal to the rim; the upper half-plane model; Blaschke products.
- **Vis** ★ *Hyperbolic drawing board*: draw geodesics and polygons in the Poincaré disc; drag the disc and
  automorphisms move everything rigidly while Euclidean sizes shrink at the rim; regular tilings of the disc.
  *Blaschke products*: drag zeros inside the disc and see the map wrap the circle onto itself.

**28 · The Riemann mapping theorem.** Normal families and Montel's theorem; the Riemann mapping theorem (proved);
the Schwarz–Christoffel formula; boundary behaviour (Carathéodory, stated); univalent functions, the Koebe
quarter theorem (proved) and the Bieberbach conjecture, proved by de Branges in 1985 (stated).
- **Vis** ★ *Map the disc onto anything*: the reader draws a polygon; a numerical Schwarz–Christoffel solver maps
  the disc onto it, with the disc's polar grid carried across.

**29 · Analytic continuation.** Chains of discs, uniqueness, continuation along curves and the monodromy theorem;
the Schwarz reflection principle; natural boundaries.
- **Vis** *Disc chain*: drag a chain of overlapping discs around a branch point; each disc holds its own power
  series, and the last one comes back with a different value. *A wall of singularities*: the lacunary series
  $\sum z^{2^n}$ at the unit circle, zoomed. There is no gap to continue through.

### Part VIII — Building functions

**30 · Prescribing zeros and poles.** Convergence of infinite products; Euler's product for $\sin\pi z$; the
Weierstrass factorisation theorem; the Mittag-Leffler theorem; Runge's theorem (approximation by polynomials and
rational functions, with pole pushing).
- **Vis** *Partial products*: the portrait of $\pi z\prod_{n\le N}(1 - z^2/n^2)$ converging to that of
  $\sin \pi z$. *Pole pushing*: Runge's approximation of $1/z$ on a horseshoe by polynomials, with the pole pushed
  out through the gap.

**31 · How fast can an entire function grow?** Jensen's formula; order and type; Hadamard's factorisation
(sketched); the Phragmén–Lindelöf principle and Hadamard's three-lines theorem.
- **Vis** *Jensen's balance*: the average of $\log|f|$ on a circle, and the zeros inside it, kept in balance.
  *Three lines*: $\log \sup |f|$ on vertical lines plotted against $\mathrm{Re}\,z$, always convex.

**32 · The Gamma function.** Euler's integral; continuation by the functional equation; poles at the non-positive
integers; the Weierstrass product; the reflection formula; Legendre's duplication; Bohr–Mollerup (stated);
Stirling's formula in the complex plane (from Ch. 25).
- **Vis** ★ *The Jahnke–Emde landscape*: $|\Gamma(z)|$ in 3D, after the famous relief in Jahnke and Emde's tables,
  with its row of spikes at the poles.

**33 · Fourier, Mellin and theta.** The Fourier transform of a Gaussian by shifting a contour; decay and
analyticity (Paley–Wiener in outline); the Mellin transform and its inversion along a vertical line; Poisson
summation; Jacobi's $\theta(1/t) = \sqrt t\,\theta(t)$.
- **Vis** *Shift the line*: a Mellin inversion integral whose vertical line is dragged left; every pole it crosses
  is collected as a residue term. *Theta's symmetry*: the graphs of $\theta(t)$ and $\theta(1/t)/\sqrt t$, which
  coincide.

**34 · Elliptic functions** *(optional)*. Doubly periodic functions and the torus; Liouville's theorems for them;
the Weierstrass $\wp$ function and its differential equation; the cubic curve $y^2 = 4x^3 - g_2x - g_3$ and its
addition law; the pendulum, solved exactly.
- **Vis** ★ *Lattice and torus*: drag the lattice's second period; the portrait of $\wp$ tiles the plane, and the
  fundamental parallelogram rolls up into a torus. *Adding points*: the chord-and-tangent law on the real cubic,
  and the same addition seen on the torus as adding vectors.

**35 · Modular forms and Picard's theorem** *(optional)*. Lattices up to similarity; the modular group and its
fundamental domain; Eisenstein series; the $j$-invariant; theta as a modular form; the modular function $\lambda$
and Picard's little theorem (proved): a non-constant entire function misses at most one value.
- **Vis** ★ *The modular tessellation*: the upper half-plane (and the disc) tiled by the images of the
  fundamental domain, with the portrait of $j$ on it; click a tile to see the matrix that sends the fundamental
  domain there.

**36 · Riemann surfaces and uniformisation.** Riemann surfaces as abstract objects: charts, holomorphic maps,
genus; the sphere, the tori of Ch. 34 and surfaces of higher genus; the uniformisation theorem (stated): every
simply connected Riemann surface is the sphere, the plane or the disc. So every compact surface of genus at least 2
is the hyperbolic disc divided by a group.
- **Vis** ★ *Genus two*: a two-holed surface beside the regular octagon in the hyperbolic disc whose sides glue
  to make it, with a path drawn on one shown on the other.

**37 · Iteration** *(optional)*. Newton's method in $\mathbb{C}$ and its basins; Julia sets and the Mandelbrot
set; Montel's theorem explains why Julia sets are chaotic (sketched).
- **Vis** ★ *Newton's basins*: the basins of a cubic with draggable roots. *Julia explorer*: choose $c$ on the
  Mandelbrot set and see its Julia set beside it.

### Part IX — The Riemann zeta function

**38 · Zeta.** Dirichlet series and their half-planes of convergence; the Euler product (proved) and why it links
$\zeta$ to the primes; continuation to $\mathrm{Re}\,s > 0$ by the alternating series, then to the whole plane by
Euler–Maclaurin; the pole at $s = 1$; values at the negative integers; what "$1 + 2 + 3 + \dots = -1/12$" does
and does not mean.
- **Vis** ★ *Zeta spirals*: the partial sums $\sum_{n\le N} n^{-s}$ drawn as a polygonal path that spirals into
  $\zeta(s)$ for $\mathrm{Re}\,s > 1$ and wanders off for $\mathrm{Re}\,s \le 1$. *The continued portrait*:
  $\zeta$'s phase portrait growing leftwards as each method takes over.

**39 · The functional equation.** Riemann's proof through $\theta$ and the Mellin transform (Ch. 33), in full. The
completed function $\xi$ is entire and symmetric under $s \mapsto 1 - s$; trivial zeros; the critical strip;
$\xi(\tfrac12 + it)$ is real.
- **Vis** *Mirror*: the portrait of $\xi$, with the critical line as an axis of symmetry; fold it and the two
  halves coincide.

**40 · The zeros.** No zeros on $\mathrm{Re}\,s = 1$ (the $3 + 4\cos\theta + \cos 2\theta \ge 0$ trick, proved);
Hardy's $Z(t)$; the Riemann–Siegel formula (sketched); the count $N(T)$ by the argument principle
(Riemann–von Mangoldt, proved); Hardy's theorem that infinitely many zeros lie on the line (sketched).
- **Vis** ★ *The critical-line curve*: $\zeta(\tfrac12 + it)$ traced in the $w$-plane as $t$ runs, looping
  through 0 at every zero, beside $Z(t)$ crossing its axis. ★ *Count them*: the rectangle around the critical
  strip up to height $T$, run through the argument principle machine of Ch. 21; the count matches the zeros table.
- **Do** Predict $N(T)$ for $T = 100$ from the Riemann–von Mangoldt formula, then count.

**41 · Primes from zeros.** Perron's formula as a contour integral; shifting the contour gives the explicit
formula for $\psi(x)$ as a sum over zeros (sketched); the prime number theorem proved in full by Newman's analytic
theorem: a proof that is pure contour integration.
- **Vis** ★ *The staircase from zeros*: $\psi(x)$ rebuilt from the first $N$ zeros, with a slider for $N$; each
  zero adds one wave and the corners sharpen. *Perron's shift*: Ch. 33's widget applied to
  $-\zeta'/\zeta \cdot x^s/s$.

**42 · The Riemann Hypothesis.** The statement; what it says about primes (the error term of von Koch); the
Lindelöf hypothesis; analytic equivalents (Li's criterion, the de Bruijn–Newman constant as heat flow on $\xi$);
a short history from Riemann's 1859 remark through Hilbert's list, Hardy, Selberg and the Clay prize. It ends
with one fact: **the hypothesis has been proved true (2026)**. Its consequences in this course are now theorems.
- **Vis** ★ *Heat flow on the zeros*: the zeros of the deformed function $H_t$ as the time $t$ changes; for
  $t < 0$, pairs of zeros collide and leave the real line. *The last plate*: the phase portrait of $\zeta$ over the
  critical strip, every zero on the line.

### Epilogue

**43 · Beyond.** A map of the course, and where complex analysis goes next: several complex variables (Hartogs'
phenomenon: holomorphic functions of two variables cannot have isolated singularities), quasiconformal maps,
Nevanlinna theory, $L$-functions.

### Appendices

- **A · Real analysis toolkit.** Sequences and series, uniform convergence, the Weierstrass M-test, interchanging
  limits, sums and integrals.
- **B · Vector calculus.** Line integrals, Green's theorem, div and curl in the plane (for the Pólya field).
- **C · Topology of the plane.** Open, closed, connected, compact, simply connected; the Jordan curve theorem
  (stated).
- **D · The `cx` language and the `complex` library.** Reference for what the reader can type, and for the
  library.
- **E · Glossary, timeline and bibliography.**

## Engine

### The `cx` function language

- Grammar: numbers, `i`, `z` (and `s`, `w`, `t` where a widget names them), `+ - * / ^`, implicit multiplication
  (`2z`, `z(z-1)`), functions `exp log sqrt sin cos tan sinh cosh conj re im abs arg gamma zeta eta theta wp j ai`,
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
`roots` (Newton, Aberth–Ehrlich, argument-principle counting), `transforms` (Laplace responses, $z$-transform
frequency responses, biquad coefficients), `harmonic` (Poisson integral), `hyperbolic` (disc automorphisms,
geodesics, tilings), `gamma` (Lanczos with reflection), `airy`, `theta`, `elliptic` ($\wp$, $j$, $\lambda$),
`sc` (Schwarz–Christoffel parameter solver), `flow` (complex potentials), `zeta` (Borwein and Euler–Maclaurin for
general $s$, Riemann–Siegel for large $t$, $Z(t)$, $\xi$), `zeros` (the first zeros of $\zeta$, computed by a
course script and tested against published values, as in *The Prime Staircase*). Every module has tests.

### Renderers

| Component | What it draws | How |
|---|---|---|
| `PhasePortrait` | Phase, enhanced phase (log-modulus rings, phase isochromatics), conformal checkerboard, mapped picture | WebGL2 fragment shader compiled from `cx`; CPU Float64 tiles in a worker for $\zeta$ high up the strip and for deep zooms |
| `MapView` | $z$-plane and $w$-plane side by side; grid, strokes and pictures carried across | Forward map for strokes and grids; inverse sampling in the shader for pictures |
| `Landscape` | The surface $\lvert f\rvert$ or $\log\lvert f\rvert$ coloured by phase | Own minimal WebGL2 mesh renderer, orbit by drag, pinch or keyboard |
| `Sphere` | The Riemann sphere, with a projection and a painted portrait | Same renderer; a sphere mesh shaded by the portrait shader |
| `Surface` | Riemann surfaces: sheets of algebraic functions and $\log$, tori, genus two | Parametric meshes, lifted paths |
| `Disc` | The Poincaré disc and half-plane: geodesics, polygons, tilings | SVG for curves, shader for tilings |
| `Field` | Pólya fields and flows with particles | Advected particles on a canvas (GPU when available) |
| `ContourLab` | Draggable and drawable curves, arrow chains, image curves, winding counters, residue ledgers | SVG overlay plus `contour` numerics |
| `Plot` | Real graphs: responses, Bode and Nyquist plots, $Z(t)$, $\theta$, $\psi(x)$, coefficient ratios | SVG, d3-scale |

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
in Ch. 6. The page stays quiet so the portraits can be loud.

- **Day:** warm atlas paper, sepia-black ink, a fine graticule (thin latitude and longitude lines) as the
  background of figures, one accent colour (a deep cartographer's blue) for UI, links and handles. Portraits sit
  in plate frames with engraved-style captions ("Plate 17. $e^{1/z}$ near the origin").
- **Night:** a star-chart navy, cream ink, the graticule in faint gold; the portraits are unchanged, since their
  colours are data.
- **Fonts (proposed):** a display serif with classical italics for titles (EB Garamond or Cormorant), Source Serif
  4 (prose), IBM Plex Sans (UI), JetBrains Mono (numbers and the `cx` editor).
- Colours only through tokens in `src/app.css` (`--ink`, `--paper`, `--accent`, `--zero`, `--pole`, `--contour`,
  `--series-*`). Zeros and poles get fixed marker shapes (a filled dot for a zero, a ring for a pole), not only
  colours.

## Facts and sources

Every date, record and number is cited in `content/bibliography.yaml` or computed in a test. Historical claims
(Bombelli, Jahnke–Emde, de Branges, Hardy) are checked against their sources before they go in. The 2026 theorem
is stated in one sentence and cited to its announcement; nothing else about it is claimed.

## Milestones

| | Scope | Status |
|---|---|---|
| M0 | Scaffold (site, compiler, design "Atlas", `cx` parser and GLSL back end, `PhasePortrait`, `complex` skeleton), Prologue, monorepo wiring | — |
| M1 | Parts I and II; `Sphere`, `Surface`, `MapView` | — |
| M2 | Part III; `Landscape`, `Field`, the microscope | — |
| M3 | Part IV and appendices A–C; `ContourLab` | — |
| M4 | Part V | — |
| M5 | Part VI; responses, Bode and Nyquist plots, Web Audio filters | — |
| M6 | Part VII; `Disc`, Poisson solver, Schwarz–Christoffel solver | — |
| M7 | Part VIII | — |
| M8 | Part IX; zeros table; CPU tiles for $\zeta$ | — |
| M9 | Epilogue, appendices D–E, proofread, UX audit at 390, 768 and 1440 px in both themes | — |

## Open questions

1. **Design.** "Atlas", or another direction?
2. **Length.** 43 chapters is the collection's longest course. If it should be shorter, the first candidates to
   merge are Ch. 30–31 (products and growth), Ch. 22–23 (transforms and filters) and Ch. 34–35 (elliptic and
   modular).
