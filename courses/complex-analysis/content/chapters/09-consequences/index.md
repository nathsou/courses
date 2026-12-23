---
number: 9
title: What Cauchy buys
summary: "Bounded entire functions are constant. Every polynomial has a root. The modulus of a holomorphic function has no peaks. Two holomorphic functions that agree on a tiny segment agree everywhere."
duration: About 45 minutes
prerequisites: [cauchy]
theorems: [Liouville’s theorem, The fundamental theorem of algebra, The maximum modulus principle, The identity theorem]
---

Cauchy's integral formula makes holomorphic functions extraordinarily rigid. This chapter collects four consequences, each of which would be false for smooth functions of two real variables.

## Liouville's theorem

:::theorem{name="Liouville's theorem" who="Liouville, Cauchy" year=1844 status=proved}
A bounded entire function is constant.
:::

:::proof
Suppose $|f(z)| \le M$ for all $z$. Cauchy's estimate on the circle of radius $r$ about any point $c$ gives $|f'(c)| \le M/r$. Let $r \to \infty$: $f'(c) = 0$. So $f' = 0$ everywhere, and $f$ is constant (its integral along a segment from $0$ to $z$ is $f(z) - f(0) = 0$).
:::

So $\sin z$, which is bounded on the real line, must be unbounded somewhere in the plane, and it is: $\sin(iy) = i\sinh y$. Every non-constant entire function is large somewhere. The function $e^z$ of Chapter 3 is never zero, but its modulus $e^x$ is unbounded to the right.

## The fundamental theorem of algebra

:::theorem{name="The fundamental theorem of algebra" status=proved}
Every polynomial of degree $n \ge 1$ with complex coefficients has a root in $\C$. Hence it factors into $n$ linear factors.
:::

:::proof
Let $p(z) = a_nz^n + \cdots + a_0$ with $a_n \ne 0$, and suppose $p$ has no root. Then $1/p$ is entire. For large $|z|$, $|p(z)| \ge \frac12|a_n||z|^n$, so $1/p(z) \to 0$ as $|z| \to \infty$. A continuous function that tends to $0$ at infinity is bounded on the plane. By Liouville, $1/p$ is constant, so $p$ is constant, a contradiction. Having found a root $a$, divide: $p(z) = (z - a)q(z)$ with $\deg q = n - 1$, and repeat.
:::

The prologue gave the colour argument for the same fact. On a huge circle the colours of $p$ wind $n$ times, and they can only wind round points where they all meet. Chapter 12 turns that picture into a second proof.

## The maximum modulus principle

Draw the landscape of a polynomial. It has pits at the zeros and saddles in between, but try as you might, you will not produce a peak:

::no-peaks

:::theorem{name="Maximum modulus principle" status=proved}
If $f$ is holomorphic on a connected open set $U$ and $|f|$ has a local maximum at a point of $U$, then $f$ is constant. So on a bounded region, $|f|$ takes its maximum on the boundary.
:::

:::proof
Suppose $|f(z)| \le |f(z_0)|$ for $z$ near $z_0$. By the mean value property (Chapter 8), for small $r$,
$$
|f(z_0)| = \left|\frac1{2\pi}\int_0^{2\pi} f(z_0 + re^{it})\,dt\right| \le \frac1{2\pi}\int_0^{2\pi}|f(z_0 + re^{it})|\,dt \le |f(z_0)|.
$$
Equality throughout forces $|f| = |f(z_0)|$ on every small circle round $z_0$. A holomorphic function of constant modulus on a disc is constant (by the Cauchy–Riemann equations applied to $|f|^2 = u^2 + v^2$). The identity theorem below spreads this from the disc to all of $U$.
:::

The same argument applied to $1/f$ shows that $|f|$ has no local *minimum* either, except at zeros of $f$. So the only pits are the zeros: the landscape of a holomorphic function is made of pits, slopes and saddles. The saddles sit exactly where $f' = 0$ but $f \neq 0$.

```quiz
q: 'Where on the closed unit square $0 \le x, y \le 1$ does $|e^{z}|$ reach its maximum?'
options:
  - text: 'Along the right edge $x = 1$.'
    correct: true
    why: '$|e^{x + iy}| = e^x$ is largest when $x = 1$, on the boundary, as the principle says.'
  - text: 'At the centre of the square.'
    why: 'Holomorphic functions never have an interior maximum of modulus unless they are constant.'
  - text: 'At the corner $0$.'
    why: '$|e^0| = 1$ is the minimum value, not the maximum.'
```

## The identity theorem

On the real line, a smooth function can vanish on an interval and be nonzero elsewhere. A holomorphic function cannot:

:::theorem{name="The identity theorem" status=sketched}
If $f$ and $g$ are holomorphic on a connected open set $U$ and agree on a set of points with a limit point in $U$ (for instance a tiny segment, or a sequence converging inside $U$), then $f = g$ on all of $U$.
:::

The idea: $h = f - g$ vanishes on points accumulating at some $c$. If $h$ were not identically $0$ near $c$, its Taylor series at $c$ would have a first nonzero term, $h(z) = a_m(z - c)^m(1 + \cdots)$, so $h$ would be nonzero on a punctured disc round $c$. That contradicts the accumulating zeros. Hence $h = 0$ near $c$, and a connectedness argument spreads the zeros over all of $U$.

Two consequences will matter later:

- **Identities extend.** If two formulas agree on the real axis, they agree wherever both are holomorphic. So $\sin^2z + \cos^2z = 1$ for every complex $z$, with no new proof.
- **Continuations are unique.** If a function defined on one region can be extended holomorphically to a larger one, there is only one way to do it (Chapter 13). That is what makes the zeta function of Chapter 14 well defined.

```construct
id: consequences/identity
title: An identity extends
prompt: 'Type a function, built from $\sin$ and $\cos$ (or anything else), that is equal to $\sin 2z$ for every complex $z$, but written differently.'
answer: '2 sin(z) cos(z)'
check:
  kind: equal
hints:
  - 'Use a double-angle formula from real trigonometry. The identity theorem says it holds for complex $z$ too.'
explain: '$2\sin z\cos z = \sin 2z$ on the real line, so by the identity theorem on all of $\C$.'
```

:::key[Summary]
- **Liouville**: bounded entire functions are constant.
- **Fundamental theorem of algebra**: every non-constant polynomial has a root.
- **Maximum modulus**: $|f|$ has no peaks; on a bounded region it is largest on the boundary. Its only pits are zeros.
- **Identity theorem**: holomorphic functions agreeing on a set with a limit point agree everywhere.
:::
