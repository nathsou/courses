---
number: 6
title: Power series
summary: "A power series converges on a disc and diverges outside it. Why the Taylor series of 1/(1 + x²) stops converging at |x| = 1 although the real graph is perfectly smooth: the answer is at ±i."
duration: About 45 minutes
prerequisites: [derivative]
theorems: [Discs of convergence, Power series are holomorphic, Cauchy–Hadamard formula]
---

Here is a puzzle from real analysis. The function $1/(1 + x^2)$ is as smooth as a function can be: defined for every real $x$, infinitely differentiable, never large. Its Taylor series at $0$ is the geometric series

$$
\frac{1}{1 + x^2} = 1 - x^2 + x^4 - x^6 + \cdots,
$$

which converges only for $|x| < 1$. Something stops it at $x = \pm 1$, and nothing on the real line explains what. The explanation is in the complex plane.

## Discs of convergence

A **power series** about a centre $c$ is a sum $\sum_{k \ge 0} a_k (z - c)^k$. The simplest is the geometric series $\sum z^k = 1/(1 - z)$, which converges exactly when $|z| < 1$. Every power series behaves like a geometric series in one respect:

:::theorem{name="Disc of convergence" status=proved}
For every power series $\sum a_k(z - c)^k$ there is a radius $R \in [0, \infty]$ such that the series converges absolutely when $|z - c| < R$ and diverges when $|z - c| > R$. It is given by the **Cauchy–Hadamard formula**
$$
\frac1R = \limsup_{k\to\infty} |a_k|^{1/k}.
$$
:::

::::zoom{levels="Picture, Proof"}
:::level[Picture]
If the series converges at one point $z_1$, its terms are bounded there: $|a_k||z_1 - c|^k \le B$. At a point closer to the centre, $|z - c| = q|z_1 - c|$ with $q < 1$, the terms are at most $Bq^k$, a convergent geometric series. So convergence spreads inwards, filling a disc.
:::
:::level[Proof]
Let $L = \limsup |a_k|^{1/k}$ and $R = 1/L$. If $|z - c| < R$, pick $\rho$ with $|z - c| < \rho < R$. Eventually $|a_k|^{1/k} < 1/\rho$, so $|a_k(z - c)^k| < (|z - c|/\rho)^k$, and the series converges absolutely by comparison with a geometric series. If $|z - c| > R$, then $|a_k|^{1/k} > 1/|z - c|$ for infinitely many $k$, so infinitely many terms have modulus greater than $1$ and the series diverges.
:::
::::

On the circle $|z - c| = R$ itself, anything can happen, and the theorem says nothing.

Inside its disc, a power series can be differentiated term by term, and the result has the same radius:

:::theorem{status=sketched}
If $f(z) = \sum a_k(z - c)^k$ has radius $R > 0$, then $f$ is holomorphic on the disc $|z - c| < R$ and $f'(z) = \sum k a_k (z - c)^{k-1}$.
:::

(The proof compares difference quotients with the differentiated series, using absolute convergence on a slightly smaller disc. The radius is unchanged because $k^{1/k} \to 1$.) So a power series is infinitely differentiable on its disc, and $a_k = f^{(k)}(c)/k!$: **a power series is the Taylor series of its own sum**.

The familiar series

$$
e^z = \sum_{k\ge0}\frac{z^k}{k!}, \qquad \cos z = \sum_{k\ge0}\frac{(-1)^kz^{2k}}{(2k)!}, \qquad \sin z = \sum_{k\ge0}\frac{(-1)^kz^{2k+1}}{(2k+1)!}
$$

converge on the whole plane ($R = \infty$). Putting $z = i\theta$ into the first and sorting the real and imaginary terms gives Euler's formula again: $e^{i\theta} = \cos\theta + i\sin\theta$.

## The real puzzle, solved

The function $1/(1 + z^2)$ has poles at $z = \pm i$, at distance $1$ from the centre $0$. A power series about $0$ converges on a disc, and that disc cannot contain a pole (the sum would be finite there). So the disc of convergence can have radius at most $1$, and the real interval of convergence is cut off at $\pm1$ by **poles that are not on the real line**.

Move the centre, and the disc grows or shrinks to reach the nearest singularity:

::taylor-discs

Two things to notice:

- Inside the dashed circle, the partial sums match $f$ better and better as $N$ grows. Outside it, they go wild: the colours spin and the brightness bands crowd, a sign of huge values.
- The radius is always the distance to the nearest ring. For $1/(1 + z^2)$ about a real centre $c$ it is $\sqrt{1 + c^2}$, not the distance to anything real.

This is a preview of a theorem from Chapter 8: **the Taylor series of a function holomorphic on a disc converges on the whole disc**. So the radius of convergence is the distance to the nearest point where the function stops being holomorphic. For real functions, nothing like this is true: $e^{-1/x^2}$ (with value $0$ at $0$) is infinitely differentiable on $\R$, yet its Taylor series at $0$ is identically zero.

```numeric
id: power-series/tan-radius
title: The radius for tan
prompt: 'What is the radius of convergence of the Taylor series of $\tan z$ about $0$? (Give a decimal.)'
answer: 1.5707963
tolerance: 0.001
hints:
  - '$\tan z = \sin z/\cos z$ is holomorphic wherever $\cos z \neq 0$.'
  - 'The zeros of $\cos z$ are $\pm\pi/2, \pm3\pi/2, \ldots$, all real.'
explain: 'The nearest zeros of $\cos z$ to $0$ are $\pm\pi/2$, so $R = \pi/2 \approx 1.5708$. Choose $\tan(z)$ in the widget above to see it.'
```

```numeric
id: power-series/off-centre
title: A disc away from the origin
prompt: 'What is the radius of convergence of the Taylor series of $\dfrac{1}{1 + z^2}$ about $c = 2$? (Give a decimal.)'
answer: 2.2360680
tolerance: 0.001
hints:
  - 'Measure from $2$ to the nearest pole, $i$ or $-i$.'
explain: '$|2 - i| = \sqrt{4 + 1} = \sqrt5 \approx 2.236$.'
```

## Analytic functions

A function that is given near each point of its domain by a convergent power series is called **analytic**. Every analytic function is holomorphic, by the theorem above. The converse is the deepest surprise of the subject, proved in Chapter 8: **every holomorphic function is analytic**. A function that has one complex derivative everywhere on an open set automatically has all of them, and equals its Taylor series near every point.

Nothing like this is true for real functions. The function $x|x|$ has one derivative but not two. Complex differentiability is a far more rigid condition, because the derivative has to be the same from every direction. Chapters 7–9 explain where the rigidity comes from.

```quiz
q: 'The power series $\sum_k a_k z^k$ converges at $z = 3i$ and diverges at $z = 4$. What can you say about its radius of convergence $R$?'
options:
  - text: '$3 \le R \le 4$.'
    correct: true
    why: 'Convergence at $3i$ forces $R \ge |3i| = 3$; divergence at $4$ forces $R \le 4$.'
  - text: '$R = 3$.'
    why: 'It could be anything from $3$ to $4$.'
  - text: 'Nothing: convergence depends on the direction.'
    why: 'Only the distance from the centre matters.'
```

:::key[Summary]
- A power series converges on a disc $|z - c| < R$ and diverges outside it; $1/R = \limsup|a_k|^{1/k}$.
- Inside its disc it is holomorphic, can be differentiated term by term, and is its own Taylor series.
- The radius is the distance to the nearest singularity, which may lie off the real line: that is why $1/(1 + x^2)$ has radius $1$ at $0$.
- Holomorphic functions are analytic (Chapter 8), unlike smooth real functions.
:::
