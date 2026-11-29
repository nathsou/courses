---
number: A
title: Tools
summary: "The real-analysis facts the course leans on (uniform convergence, Green's theorem), and a reference for the function language used in every figure."
duration: Reference
---

## Uniform convergence

A sequence of functions $f_n$ converges **uniformly** to $f$ on a set $S$ if $\sup_{z\in S}|f_n(z) - f(z)| \to 0$. Uniform convergence is what allows limits to be exchanged with integrals: if $f_n \to f$ uniformly on a path $\gamma$, then $\int_\gamma f_n \to \int_\gamma f$, because by the ML inequality $\left|\int_\gamma(f_n - f)\right| \le L\sup_\gamma|f_n - f|$.

The usual test for series is the **Weierstrass M-test**: if $|g_k(z)| \le M_k$ on $S$ and $\sum M_k < \infty$, then $\sum g_k$ converges uniformly on $S$. Chapter 8 uses it for the geometric series inside the integral formula; Chapter 14 uses it for $\sum n^{-s}$ on half-planes $\Re s \ge 1 + \delta$.

A uniform limit of holomorphic functions is holomorphic (Weierstrass). The proof is Morera's theorem: the integrals round triangles are limits of zeros. So power series, Dirichlet series and the integrals that define $\Gamma$ and $\zeta$ are all holomorphic wherever they converge uniformly on compact sets.

## Green's theorem

For a region $D$ bounded by a simple closed path $\gamma$, traced anticlockwise, and functions $P, Q$ with continuous partial derivatives,

$$
\oint_\gamma(P\,dx + Q\,dy) = \iint_D\left(\frac{\partial Q}{\partial x} - \frac{\partial P}{\partial y}\right)dx\,dy.
$$

Chapter 8 applies it to $f\,dz = (u\,dx - v\,dy) + i(v\,dx + u\,dy)$, where the Cauchy–Riemann equations make both integrands vanish.

## Topology words

- An **open set** contains a small disc round each of its points.
- A set is **connected** if it is in one piece: any two points can be joined by a path inside it.
- A connected open set is **simply connected** if it has no holes: every closed path in it can be shrunk to a point inside it. The plane and discs are simply connected; an annulus is not.
- The **Jordan curve theorem** (stated): a simple closed curve splits the plane into exactly two connected pieces, a bounded inside and an unbounded outside.

## The function language

Every figure that takes a typed function uses the same small language.

| You type | Meaning |
|---|---|
| `z`, `s` | the variable (`s` on some zeta pages) |
| `i`, `pi`, `e` | $i$, $\pi$, $e$ |
| `+ - * / ^` | arithmetic; `^` is a power, right-associative: `2^3^2` is $2^9$ |
| `2z`, `z(z - 1)`, `zi` | implicit multiplication |
| `exp log sqrt` | exponential, principal logarithm (cut along the negative reals), principal square root |
| `sin cos tan sinh cosh tanh` | trigonometric and hyperbolic functions |
| `conj re im abs arg` | $\bar z$, $\Re z$, $\Im z$, $\lvert z\rvert$, $\arg z \in (-\pi, \pi]$ (as complex numbers) |
| `gamma zeta eta xi` | $\Gamma$, $\zeta$, $\eta$, $\xi$ (Chapters 13–14) |
| `sum(n, 1, 20, n^-z)` | $\sum_{n=1}^{20} n^{-z}$; `prod(…)` likewise; at most 2000 terms |

Powers with whole-number exponents are computed by repeated multiplication, so `z^3` has no branch cut; other powers use the principal logarithm, $z^w = e^{w\,\mathrm{Log}\,z}$.

The pictures are drawn on the graphics card in single precision (about 7 significant digits), which is plenty for colours. Readouts, integrals and exercise checks use double precision (about 16 digits). The zeta function is computed by Euler–Maclaurin summation for $\Re s \ge 0$ and by the functional equation to its left; $\Gamma$ by Lanczos's approximation and the reflection formula.

## Colours

The default colour wheel is perceptually uniform: equal steps in argument look like equal steps in colour, so no false edges appear. The classic wheel (click the small wheel in any picture) is the HSV wheel of most books, brighter but uneven. In both, the argument $0$ (positive real values) is red, and the colours run red → yellow → green → blue anticlockwise.
