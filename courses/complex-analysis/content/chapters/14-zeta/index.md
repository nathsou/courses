---
number: 14
title: The zeta function
summary: "ζ(s) = Σ n⁻ˢ, Euler’s product over the primes, the continuation to the whole plane, and the functional equation that reflects it across the line Re s = ½."
duration: About 55 minutes
prerequisites: [continuation]
theorems: [The Euler product, No zeros for Re s > 1, Continuation to Re s > 0, The functional equation, Trivial zeros]
---

Everything in this course so far is general theory. This chapter applies it to one function, the most famous in mathematics. Euler studied it for real arguments, and Riemann, in an eight-page paper of 1859, made it a function of a complex variable and changed number theory for ever.:cite[riemann1859] We follow tradition and write the variable as $s = \sigma + it$.

## The series and the product

For $\Re s > 1$, define

$$
\zeta(s) = \sum_{n=1}^\infty\frac{1}{n^s} = 1 + \frac1{2^s} + \frac1{3^s} + \cdots, \qquad n^s = e^{s\ln n}.
$$

Since $|n^{-s}| = n^{-\sigma}$, the series converges absolutely when $\sigma > 1$ (compare with $\int^\infty x^{-\sigma}dx$), uniformly on every half-plane $\sigma \ge 1 + \delta$. So $\zeta$ is holomorphic on $\Re s > 1$. Each term $n^{-s} = n^{-\sigma}e^{-it\ln n}$ is an arrow of length $n^{-\sigma}$ turning at a rate that slows down as $n$ grows, so the partial sums trace out a spiral:

::zeta-spiral

Euler discovered in 1737 that the series encodes the prime numbers.

:::theorem{name="The Euler product" who="Euler" year=1737 status=proved}
For $\Re s > 1$,
$$
\zeta(s) = \prod_{p\text{ prime}}\frac{1}{1 - p^{-s}} = \frac{1}{1 - 2^{-s}}\cdot\frac{1}{1 - 3^{-s}}\cdot\frac{1}{1 - 5^{-s}}\cdots.
$$
:::

::::zoom{levels="Picture, Proof"}
:::level[Picture]
Expand each factor as a geometric series: $\frac{1}{1 - p^{-s}} = 1 + p^{-s} + p^{-2s} + \cdots$. Multiplying out the product over all primes produces one term $(p_1^{a_1}\cdots p_k^{a_k})^{-s}$ for each choice of prime powers, which is $n^{-s}$ for the number $n = p_1^{a_1}\cdots p_k^{a_k}$. Every $n$ arises exactly once, because factorisation into primes is unique.
:::
:::level[Proof]
For a bound $P$, the finite product over primes $p \le P$ is a finite product of absolutely convergent series, so it equals $\sum n^{-s}$ over all $n$ whose prime factors are all at most $P$. The difference from $\zeta(s)$ is bounded by $\sum_{n > P}n^{-\sigma}$, which tends to $0$ as $P \to \infty$.
:::
::::

A convergent product of nonzero factors is nonzero, so **$\zeta(s) \neq 0$ for $\Re s > 1$**. As $s \to 1$ from the right, $\zeta(s) \to \infty$ (the harmonic series diverges). Through the product, that forces infinitely many primes, which is Euler's proof of Euclid's theorem. The behaviour of $\zeta$ near $s = 1$ and to its left controls how the primes are distributed. That is why the rest of this chapter goes to the trouble of continuing it.

:::bridge
*The Prime Staircase* follows this road through number theory: how the zeros of $\zeta$ redraw the prime-counting function, and a full proof of the prime number theorem. This chapter and the next stay with the analysis.
:::

## Continuing to Re s > 0

The alternating series

$$
\eta(s) = 1 - \frac{1}{2^s} + \frac{1}{3^s} - \cdots
$$

converges for $\Re s > 0$ (group the terms in pairs: $n^{-s} - (n + 1)^{-s} = s\int_n^{n+1}x^{-s-1}dx$ has size at most $|s|n^{-\sigma - 1}$). It is holomorphic there. For $\Re s > 1$, subtracting twice the even terms gives

$$
\eta(s) = \zeta(s) - 2\cdot\frac{1}{2^s}\zeta(s) = (1 - 2^{1-s})\zeta(s).
$$

So $\zeta(s) = \dfrac{\eta(s)}{1 - 2^{1-s}}$, and the right-hand side is defined for $\Re s > 0$ except where $2^{1-s} = 1$. By uniqueness (Chapter 13) it is *the* continuation. At $s = 1$ it has a simple pole with residue $1$; the other zeros of $1 - 2^{1-s}$, at $s = 1 + \frac{2\pi ik}{\ln2}$, turn out to be cancelled by zeros of $\eta$. Switch the spiral above to $\eta$: for $0 < \Re s < 1$ the alternating spiral still converges, slowly, onto the continued value.

## The functional equation

Riemann went further and continued $\zeta$ to the whole plane, with a formula that relates $\zeta(s)$ to $\zeta(1 - s)$. Define the **completed zeta function**

$$
\xi(s) = \tfrac12s(s - 1)\,\pi^{-s/2}\,\Gamma\!\left(\tfrac s2\right)\zeta(s).
$$

:::theorem{name="The functional equation" who="Riemann" year=1859 status=sketched}
$\xi$ extends to an entire function, and
$$
\xi(s) = \xi(1 - s).
$$
Equivalently, $\zeta(s) = 2^s\pi^{s-1}\sin\left(\frac{\pi s}{2}\right)\Gamma(1 - s)\,\zeta(1 - s)$.
:::

::::zoom{levels="Idea, Sketch"}
:::level[Idea]
The Gamma integral turns $n^{-s}$ into an integral of $e^{-\pi n^2x}$. Summing over $n$ produces Jacobi's theta function $\theta(x) = \sum_{n\in\Z}e^{-\pi n^2x}$, which has the remarkable symmetry $\theta(1/x) = \sqrt x\,\theta(x)$. That symmetry, carried through the integral, becomes $s \leftrightarrow 1 - s$.
:::
:::level[Sketch]
Substituting $t = \pi n^2x$ in $\Gamma(\frac s2)$ gives $\pi^{-s/2}\Gamma(\frac s2)n^{-s} = \int_0^\infty x^{s/2 - 1}e^{-\pi n^2x}dx$. Sum over $n \ge 1$, writing $\omega(x) = \sum_{n\ge1}e^{-\pi n^2x} = \frac{\theta(x) - 1}{2}$:
$$
\pi^{-s/2}\Gamma(\tfrac s2)\zeta(s) = \int_0^\infty x^{s/2-1}\omega(x)\,dx.
$$
Split the integral at $x = 1$ and use $\theta(1/x) = \sqrt x\,\theta(x)$ (a consequence of Poisson summation) to fold the part from $0$ to $1$ onto the part from $1$ to $\infty$. The result is
$$
\pi^{-s/2}\Gamma(\tfrac s2)\zeta(s) = \frac{1}{s(s - 1)} + \int_1^\infty\left(x^{s/2} + x^{(1-s)/2}\right)\omega(x)\frac{dx}{x}.
$$
The integral converges for every $s$, because $\omega(x)$ decays like $e^{-\pi x}$, and the whole expression is visibly unchanged by $s \mapsto 1 - s$. Multiplying by $\frac12s(s - 1)$ gives $\xi$. Riemann's paper contains exactly this argument; Edwards's book reads it line by line.:cite[edwards1974]
:::
::::

The functional equation continues $\zeta$ to every $s \neq 1$: for $\Re s < \frac12$, compute $\zeta(1 - s)$ on the right-hand side, where $1 - s$ is in the region already known. Here is the whole picture:

::portrait{expr="zeta(z)" title="The Riemann zeta function" subtitle="Drag to pan, zoom to explore. The pole at 1, the zeros at −2, −4, −6, …, and the column of zeros on the line Re s = ½ (dashed)." x=0 y=0 w=12 aspect=1.3 pan vline=0.5 mode="enhanced"}

And here is $\xi$, whose symmetry under $s \mapsto 1 - s$ is a reflection in the dashed line. The pole and the zeros at the negative even integers have gone: $\xi$ keeps only the interesting zeros.

::portrait{expr="xi(z)" title="The completed zeta function ξ" subtitle="ξ(s) = ξ(1 − s): the picture is symmetric about the line Re s = ½. Every zero of ξ lies in the strip 0 < Re s < 1." x=0.5 y=0 w=14 aspect=1.3 vline=0.5 mode="phase"}

## Trivial zeros and the critical strip

Read the functional equation $\zeta(s) = 2^s\pi^{s-1}\sin(\frac{\pi s}{2})\Gamma(1 - s)\zeta(1 - s)$ at $s = -2, -4, -6, \ldots$. There $\sin\frac{\pi s}{2} = 0$, while $\Gamma(1 - s)$ and $\zeta(1 - s)$ are finite and nonzero. So $\zeta(-2k) = 0$ for $k = 1, 2, 3, \ldots$: the **trivial zeros**.

For $\Re s > 1$ there are no zeros (Euler product). For $\Re s < 0$ the functional equation reflects that region, and the only zeros are the trivial ones. So every other zero lies in the **critical strip** $0 \le \Re s \le 1$. (In fact none lies on the edges $\Re s = 0$ or $1$. Hadamard and de la Vallée Poussin proved that in 1896, and it was the key step in their proofs of the prime number theorem.:cite[hadamard1896,delavalleepoussin1896]) These are the **nontrivial zeros**, and because $\xi(s) = \xi(1 - s)$ and $\xi(\bar s) = \overline{\xi(s)}$, they are symmetric about the real axis and about the **critical line** $\Re s = \frac12$.

## What "1 + 2 + 3 + ⋯ = −1/12" means

At $s = -1$ the functional equation gives $\zeta(-1) = -\frac{1}{12}$. Since the series for $\zeta(s)$ would be $1 + 2 + 3 + \cdots$ at $s = -1$, this is sometimes advertised as "$1 + 2 + 3 + \cdots = -\frac{1}{12}$". The truth is more interesting and less paradoxical. The series diverges at $s = -1$, and $\zeta(-1)$ is the value at $-1$ of the unique analytic continuation of a function that the series defines only for $\Re s > 1$. The number $-\frac{1}{12}$ is a fact about that function, not a sum.

```numeric
id: zeta/zeta-zero
title: The value at 0
prompt: 'The continuation gives a finite value $\zeta(0)$. What is it? (Hint: use $\zeta = \eta/(1 - 2^{1-s})$ and Abel''s value $\eta(0) = \frac12$, or hover over $0$ in the portrait above.)'
answer: -0.5
tolerance: 0.001
explain: '$\zeta(0) = \frac{\eta(0)}{1 - 2^{1}} = \frac{1/2}{-1} = -\frac12$.'
```

```quiz
q: 'Why can $\zeta$ have no zeros with $\Re s > 1$?'
options:
  - text: 'Because there it is a convergent product of nonzero factors, $\prod_p(1 - p^{-s})^{-1}$.'
    correct: true
    why: 'A convergent infinite product of nonzero factors cannot vanish.'
  - text: 'Because the terms $n^{-s}$ all have positive real part.'
    why: 'For complex $s$ they point in all directions.'
  - text: 'Because $\zeta$ has a pole at $1$.'
    why: 'Having a pole somewhere does not prevent zeros elsewhere.'
```

:::key[Summary]
- $\zeta(s) = \sum n^{-s} = \prod_p(1 - p^{-s})^{-1}$ for $\Re s > 1$, where it has no zeros.
- It continues to $\Re s > 0$ through $\eta$, with a simple pole at $1$, and to the whole plane through the functional equation $\xi(s) = \xi(1 - s)$.
- Trivial zeros at $-2, -4, \ldots$; all other zeros lie in the critical strip $0 < \Re s < 1$, symmetric about the line $\Re s = \frac12$.
:::
