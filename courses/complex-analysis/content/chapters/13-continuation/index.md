---
number: 13
title: Analytic continuation
summary: "A power series knows the whole function. Continuing a function along chains of discs, the uniqueness that makes it well defined, a wall that cannot be crossed, and the Gamma function continued from an integral to the whole plane."
duration: About 45 minutes
prerequisites: [counting-zeros]
theorems: [Uniqueness of analytic continuation, 'Γ(z + 1) = zΓ(z)', 'Continuation of Γ to ℂ minus 0, −1, −2, …', The reflection formula (stated)]
---

The geometric series $1 + z + z^2 + \cdots$ converges only on the unit disc, where it equals $\frac{1}{1 - z}$. The formula $\frac{1}{1 - z}$ makes sense on the whole plane except at $1$. In what sense is it "the same function"? And could the series have been extended in some other way? This chapter answers both questions. The answers are what allow us, in the next chapter, to talk about the zeta function at points where its defining series diverges.

## Uniqueness

Suppose $f$ is holomorphic on a connected open set $U$ and $F$ is holomorphic on a larger connected open set $V \supset U$ with $F = f$ on $U$. Then $F$ is an **analytic continuation** of $f$ to $V$.

:::theorem{name="Uniqueness of analytic continuation" status=proved}
If $F_1$ and $F_2$ both continue $f$ from $U$ to the connected open set $V$, then $F_1 = F_2$ on $V$.
:::

:::proof
$F_1 - F_2$ is holomorphic on $V$ and vanishes on the open set $U$. By the identity theorem (Chapter 9) it vanishes on all of $V$.
:::

So there is at most one way to continue a function to a given connected region. A function's values on any tiny disc determine it everywhere it can be continued. In that sense a single power series, which only describes the function on its disc of convergence, already knows the whole function.

## Continuing along a path

How do we actually find a continuation? Take the power series of $f$ about a point $c_0$, with its disc of convergence. Pick a new centre $c_1$ inside that disc. The function has a Taylor series about $c_1$ too, and its disc may poke out beyond the first one, reaching as far as the nearest singularity. Repeat. A **chain of discs** carries the function along a path, one overlapping disc at a time.

Do this for $\log z$ round the origin:

::disc-chain

The function is continued faithfully at each step, yet when the chain returns to its starting point the logarithm has gained $2\pi i$. **Continuation along a path is unique, but different paths can give different answers** when they go round a singularity in different ways. This is the phenomenon Riemann surfaces were invented to describe (Chapter 3). The **monodromy theorem** says it cannot happen inside a simply connected region free of singularities: there, continuation along any two paths with the same end points gives the same result.

## A wall of singularities

Sometimes continuation is impossible in every direction. The series

$$
f(z) = z + z^2 + z^4 + z^8 + z^{16} + \cdots = \sum_{n\ge0} z^{2^n}
$$

converges on the unit disc. Near a $2^m$-th root of unity $\omega$, all terms with $n \ge m$ equal $1$ at $z = \omega$, and as $z \to \omega$ along the radius, $f(z)$ grows without bound. Those roots of unity are dense on the circle, so every point of the circle is a limit of singularities, and no disc centred inside can poke out beyond it. The unit circle is a **natural boundary**.

::portrait{expr="z + z^2 + z^4 + z^8 + z^16 + z^32 + z^64 + z^128 + z^256 + z^512" title="A natural boundary" subtitle="The first ten terms of Σ z^(2ⁿ). The colours crowd ever more tightly at every point of the unit circle. Zoom in on the edge." w=1.3 pan}

## The Gamma function

Here is the continuation that the zeta function will need. For $\Re z > 0$ define

$$
\Gamma(z) = \int_0^\infty t^{z-1}e^{-t}\,dt.
$$

The integral converges because $e^{-t}$ kills the integrand at infinity and $|t^{z-1}| = t^{\Re z - 1}$ is integrable at $0$ when $\Re z > 0$. It is holomorphic there (differentiate under the integral sign). Integration by parts gives the key identity:

:::theorem{status=proved}
For $\Re z > 0$, $\Gamma(z + 1) = z\,\Gamma(z)$. Since $\Gamma(1) = 1$, it follows that $\Gamma(n + 1) = n!$.
:::

:::proof
$\Gamma(z + 1) = \int_0^\infty t^ze^{-t}dt = \big[-t^ze^{-t}\big]_0^\infty + z\int_0^\infty t^{z-1}e^{-t}dt = z\Gamma(z)$; the boundary terms vanish when $\Re z > 0$.
:::

Read backwards, the identity continues $\Gamma$ to the left. Define

$$
\Gamma(z) = \frac{\Gamma(z + n)}{z(z + 1)\cdots(z + n - 1)},
$$

with $n$ large enough that $\Re(z + n) > 0$. The right-hand side is holomorphic except where the denominator vanishes, at $z = 0, -1, -2, \ldots$. By uniqueness it is *the* continuation of $\Gamma$, whichever $n$ is used. At $z = -n$ there is a simple pole with residue $\frac{(-1)^n}{n!}$. Here is $|\Gamma|$ as a landscape, in the style of the famous 1909 relief drawings of Jahnke and Emde:cite[jahnke-emde1909]

::landscape-figure{expr="gamma(z)" title="The Gamma function" subtitle="Height |Γ(z)|, colour the phase. Poles at 0, −1, −2, …; on the right, the factorials growing." domain='[-4.5, 4, -2, 2]' hmax=6}

Two more facts about $\Gamma$ will be used and not proved:

:::theorem{name="Reflection formula" who="Euler" status=stated}
$\displaystyle\Gamma(z)\Gamma(1 - z) = \frac{\pi}{\sin\pi z}$ for every $z$ that is not an integer.
:::

In particular $\Gamma(\frac12)^2 = \pi$, so $\Gamma(\frac12) = \sqrt\pi$. The formula also shows that $\Gamma$ is never zero: the right-hand side never vanishes. So $1/\Gamma$ is an entire function, with zeros at $0, -1, -2, \ldots$.

```numeric
id: continuation/gamma-half
title: A value of Γ
prompt: 'Using $\Gamma(z + 1) = z\Gamma(z)$ and $\Gamma(\frac12) = \sqrt\pi$, compute $\Gamma(-\frac12)$. (Give a decimal.)'
answer: -3.5449077
tolerance: 0.001
hints:
  - 'Put $z = -\frac12$: $\Gamma(\frac12) = -\frac12\Gamma(-\frac12)$.'
explain: '$\Gamma(-\frac12) = -2\Gamma(\frac12) = -2\sqrt\pi \approx -3.5449$.'
```

```quiz
q: 'A power series about $0$ has radius of convergence $1$. Which must be true?'
options:
  - text: 'Its sum has at least one singularity somewhere on the unit circle: the series cannot be continued past every point of the circle.'
    correct: true
    why: 'If it could be continued past every point of the circle, a compactness argument gives a holomorphic extension to a larger disc, and the Taylor series would converge on that larger disc.'
  - text: 'The unit circle is a natural boundary.'
    why: '$1/(1 - z)$ has radius $1$ but continues to everything except $z = 1$.'
  - text: 'The function cannot be continued outside the unit disc at all.'
    why: 'Again $1/(1 - z)$: it continues to almost the whole plane.'
```

:::key[Summary]
- An **analytic continuation** to a connected region is unique (identity theorem).
- Chains of discs continue a function along a path; going round a singularity can change the result (monodromy).
- Some functions have a **natural boundary** past which no continuation exists.
- $\Gamma(z) = \int_0^\infty t^{z-1}e^{-t}dt$ satisfies $\Gamma(z + 1) = z\Gamma(z)$, which continues it to $\C$ minus $0, -1, -2, \ldots$, where it has simple poles.
:::
