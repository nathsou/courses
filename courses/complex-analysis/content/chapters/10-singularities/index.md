---
number: 10
title: Singularities
summary: "Laurent series, and the three kinds of isolated singularity: removable, poles and essential. Near an essential singularity, every colour comes back at every scale."
duration: About 40 minutes
prerequisites: [consequences]
theorems: [Laurent expansion, Riemann’s removable singularity theorem, Casorati–Weierstrass, Picard’s great theorem (stated)]
---

A point where a function fails to be holomorphic, but which has a whole punctured disc of good behaviour around it, is an **isolated singularity**. The functions $\frac{\sin z}{z}$, $\frac{1}{z^2}$ and $e^{1/z}$ all have one at $0$, and they could hardly be more different. This chapter sorts them out.

## Laurent series

A function holomorphic on a disc is a power series (Chapter 8). On a punctured disc, or more generally on an annulus $r < |z - c| < R$, it is a power series with negative powers allowed:

:::theorem{name="Laurent expansion" who="Laurent" year=1843 status=sketched}
If $f$ is holomorphic on the annulus $r < |z - c| < R$, then
$$
f(z) = \sum_{k = -\infty}^{\infty} a_k(z - c)^k, \qquad a_k = \frac{1}{2\pi i}\oint\frac{f(z)}{(z - c)^{k+1}}\,dz,
$$
where the integral is over any circle round $c$ inside the annulus. The series converges on the whole annulus.
:::

The proof repeats the one in Chapter 8 with two circles, one near each edge of the annulus. On the outer circle, $\frac{1}{z - z_0}$ is expanded in powers of $z_0 - c$ as before. On the inner circle the roles swap, and the expansion is in powers of $\frac{1}{z_0 - c}$, which produces the negative powers.

The same function can have different Laurent series on different annuli. For example, $f(z) = \frac{1}{(z - 1)(z - 2)}$ has poles at $1$ and $2$, which split the plane into three annuli about $0$:

::laurent-annuli

Each series converges on its own annulus (between the bright circles) and diverges elsewhere. Outside its annulus the partial sum looks nothing like $f$.

## Three kinds of singularity

Take the Laurent series of $f$ on a punctured disc $0 < |z - c| < R$. The part with negative powers, $\sum_{k < 0} a_k(z - c)^k$, is the **principal part**. It decides the kind of singularity:

| principal part | kind | example at $0$ | near the point |
|---|---|---|---|
| zero | **removable** | $\dfrac{\sin z}{z} = 1 - \dfrac{z^2}{6} + \cdots$ | $f$ has a limit; define $f(c)$ to be it |
| finitely many terms, the last $a_{-m}(z - c)^{-m}$ | **pole of order $m$** | $\dfrac{1}{z^2}$ | $\lvert f\rvert \to \infty$ |
| infinitely many terms | **essential** | $e^{1/z} = \sum \dfrac{1}{k!\,z^k}$ | wild: see below |

A removable singularity is a hole that can be filled. You cannot see it in the phase portrait at all:

::portrait{expr="sin(z)/z" title="A removable singularity" subtitle="sin z / z at 0: no colours meet, nothing happens. The zeros are at ±π, ±2π, …" w=5}

A useful test for "removable" asks only for boundedness:

:::theorem{name="Riemann's removable singularity theorem" status=proved}
If $f$ is holomorphic on $0 < |z - c| < R$ and bounded near $c$, then the singularity at $c$ is removable.
:::

:::proof
If $|f| \le M$ near $c$, the Laurent coefficients satisfy, by the ML inequality on the circle of radius $\rho$,
$$
|a_k| \le \frac{1}{2\pi}\cdot\frac{M}{\rho^{k+1}}\cdot2\pi\rho = M\rho^{-k}.
$$
For $k < 0$ this tends to $0$ as $\rho \to 0$. So the principal part is zero.
:::

## Essential singularities

Here is $e^{1/z}$. Zoom in towards $0$ with the $+$ button, or drag to pan, and keep zooming:

::portrait{expr="exp(1/z)" title="Into an essential singularity" subtitle="e^{1/z} near 0. Zoom in as far as you like: the pattern never settles down." w=0.6 pan mode="enhanced"}

Every colour, and every brightness, keeps coming back at every scale. The function takes every nonzero value in every neighbourhood of $0$, infinitely often. The first half of that statement holds near every essential singularity, in a slightly weaker form:

:::theorem{name="Casorati–Weierstrass" who="Casorati, Weierstrass" year=1868 status=proved}
If $f$ has an essential singularity at $c$, then the values of $f$ on any punctured disc round $c$ come arbitrarily close to every complex number.
:::

:::proof
Suppose not: some punctured disc round $c$ and some $w$ and $\delta > 0$ have $|f(z) - w| \ge \delta$ there. Then $g(z) = \frac{1}{f(z) - w}$ is holomorphic and bounded by $1/\delta$ on that punctured disc, so by Riemann's theorem $g$ extends holomorphically to $c$. If $g(c) \neq 0$, then $f = w + 1/g$ is bounded near $c$, a removable singularity. If $g(c) = 0$, say a zero of order $m$, then $f = w + 1/g$ has a pole of order $m$. Either way $c$ is not essential.
:::

The full truth is much stronger, and much harder:

:::theorem{name="Picard's great theorem" who="Picard" year=1879 status=stated}
Near an essential singularity, $f$ takes every complex value, with at most one exception, infinitely often.
:::

For $e^{1/z}$ the one exception is $0$: an exponential is never zero.

```quiz
q: 'What kind of singularity does $f(z) = \dfrac{1 - \cos z}{z^4}$ have at $0$?'
options:
  - text: 'A pole of order 2.'
    correct: true
    why: '$1 - \cos z = \frac{z^2}{2} - \frac{z^4}{24} + \cdots$, so $f(z) = \frac{1}{2z^2} - \frac{1}{24} + \cdots$.'
  - text: 'A pole of order 4.'
    why: 'The numerator vanishes to order 2 at $0$, which cancels two of the four powers.'
  - text: 'An essential singularity.'
    why: 'The principal part has only one term.'
  - text: 'A removable singularity.'
    why: 'There is a $z^{-2}$ term.'
```

```quiz
q: 'Which function has an essential singularity at $0$?'
options:
  - text: '$\sin(1/z)$'
    correct: true
    why: '$\sin(1/z) = \frac1z - \frac{1}{6z^3} + \cdots$ has infinitely many negative powers.'
  - text: '$\dfrac{e^z - 1}{z}$'
    why: 'This is removable: $(e^z - 1)/z = 1 + z/2 + \cdots$.'
  - text: '$\dfrac{1}{z^{10}}$'
    why: 'This is a pole of order 10. High order is still a pole.'
```

:::key[Summary]
- On an annulus, a holomorphic function is a **Laurent series** $\sum_{k\in\Z} a_k(z - c)^k$; different annuli can give different series.
- The principal part classifies an isolated singularity: **removable** (no negative powers), **pole** (finitely many), **essential** (infinitely many).
- Bounded near $c$ ⇒ removable. Near an essential singularity $f$ comes close to every value (Casorati–Weierstrass), and actually takes all values but one (Picard).
:::
