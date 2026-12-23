---
number: 15
title: The Riemann Hypothesis
summary: "The zeros on the critical line, counted with the argument principle; why they control the primes; and the statement Riemann made in 1859, which was proved true in 2026."
duration: About 50 minutes
prerequisites: [zeta]
theorems: [The Riemann–von Mangoldt formula, Hardy’s theorem (sketched), The explicit formula (sketched), The Riemann Hypothesis (stated)]
---

Chapter 14 confined the interesting zeros of $\zeta$ to the critical strip $0 < \Re s < 1$, symmetric about the line $\Re s = \frac12$. This last chapter looks at them with the tools of the whole course: the phase portrait, the argument principle, and contour integrals.

## Zeros on the line

Riemann noticed a way to find zeros on the critical line by looking only at real numbers. Write $s = \frac12 + it$. The functional equation and the symmetry $\xi(\bar s) = \overline{\xi(s)}$ give $\xi(\frac12 + it) = \xi(\frac12 - it) = \overline{\xi(\frac12 + it)}$, so **$\xi$ is real on the critical line**. Removing the nonzero factors, one gets Hardy's function

$$
Z(t) = e^{i\vartheta(t)}\zeta\left(\tfrac12 + it\right), \qquad \vartheta(t) = \arg\Gamma\left(\tfrac14 + \tfrac{it}2\right) - \tfrac t2\ln\pi,
$$

which is real for real $t$ and has $|Z(t)| = |\zeta(\frac12 + it)|$. Every sign change of $Z$ is a zero of $\zeta$ on the line. Equivalently, the curve $t \mapsto \zeta(\frac12 + it)$ passes through $0$:

::critical-line

The first zero is at $t = 14.134725\ldots$, then $21.022\ldots$, $25.010\ldots$, in agreement with Andrew Odlyzko's tables.:cite[odlyzko-tables] The course computed the 1000 zeros used in this chapter itself, from the Euler–Maclaurin formula, and its tests check them against those tables.

:::theorem{name="Hardy's theorem" who="Hardy" year=1914 status=sketched}
Infinitely many zeros of $\zeta$ lie on the critical line.
:::

Hardy's idea:cite[hardy1914] was that if $Z(t)$ had constant sign for all large $t$, then integrals of $Z(t)$ against suitable weights could not cancel. He compared two estimates of such an integral, one forced by the constant sign and one computed from the functional equation, and showed they contradict each other.

## Counting the zeros

How many zeros are there up to height $T$? The argument principle (Chapter 12) answers exactly: integrate along the boundary of the rectangle $-\frac12 \le \Re s \le \frac32$, $0 < \Im s \le T$, and count how often the image winds round $0$. Using $\xi$ instead of $\zeta$ removes the pole at $1$ and the trivial zeros, and changes nothing else. Slide the top of the rectangle up:

::contour-lab{expr="xi(z)" title="Counting zeros of ξ" subtitle="The path is the rectangle −½ ≤ Re s ≤ 3/2, 1 ≤ Im s ≤ T. Right: its image under ξ (sizes compressed). The winding number counts the zeros inside." path='{"kind": "rect", "x0": -0.5, "x1": 1.5, "y0": 1, "y1": 26, "ymax": 60}' zeros='[[0.5, 14.134725], [0.5, 21.02204], [0.5, 25.010858], [0.5, 30.424876], [0.5, 32.935062], [0.5, 37.586178], [0.5, 40.918719], [0.5, 43.327073], [0.5, 48.005151], [0.5, 49.773832], [0.5, 52.970321], [0.5, 56.446248], [0.5, 59.347044]]' show='["image"]' view='[0.5, 30, 6]' aspect=0.6 compress}

Carrying out this integral by hand, with Stirling's formula for $\Gamma$, gives a formula with an explicit main term:

:::theorem{name="The Riemann–von Mangoldt formula" who="Riemann, von Mangoldt" year=1905 status=stated}
The number $N(T)$ of zeros with $0 < \Im s \le T$ is
$$
N(T) = \frac{\vartheta(T)}{\pi} + 1 + S(T) = \frac{T}{2\pi}\ln\frac{T}{2\pi e} + \frac78 + S(T) + O\!\left(\frac1T\right),
$$
where $S(T) = \frac1\pi\arg\zeta(\frac12 + iT)$ grows at most like $\ln T$.
:::

Riemann stated it in 1859; Hans von Mangoldt proved it in 1905.

```numeric
id: riemann-hypothesis/count-50
title: Predict a count
prompt: 'First estimate $N(50)$ with the main term $\frac{T}{2\pi}\ln\frac{T}{2\pi e} + \frac78$. Then find the exact number of zeros with $0 < \Im s \le 50$ with one of the widgets above, and enter it.'
answer: 10
tolerance: 0
hints:
  - '$\frac{50}{2\pi} \approx 7.958$ and $\ln\frac{50}{2\pi e} = \ln 7.958 - 1 \approx 1.074$.'
explain: 'The main term gives $7.958 \times 1.074 + 0.875 \approx 9.42$. The exact count is $10$: the tenth zero is at $49.77$. The difference, about $0.58$, is $S(50)$, the small fluctuating term.'
```

## Why the zeros matter

Riemann's real interest was the primes. The function $\psi(x) = \sum_{p^k \le x}\ln p$ counts prime powers up to $x$, each prime power $p^k$ weighted by $\ln p$. It is a staircase that jumps at every prime power, and by the Euler product,

$$
-\frac{\zeta'(s)}{\zeta(s)} = \sum_{n}\frac{\Lambda(n)}{n^s}, \qquad \Lambda(p^k) = \ln p.
$$

Perron's formula recovers $\psi(x)$ from this Dirichlet series as a contour integral along a vertical line $\Re s = c > 1$:

$$
\psi(x) = \frac{1}{2\pi i}\int_{c - i\infty}^{c + i\infty}\left(-\frac{\zeta'(s)}{\zeta(s)}\right)\frac{x^s}{s}\,ds.
$$

Now move the line of integration to the left, as in Chapter 11, and collect residues. The pole of $\zeta$ at $s = 1$ gives the term $x$. Each zero $\rho$ of $\zeta$ is a pole of $\zeta'/\zeta$ and gives a term $-x^\rho/\rho$. The pole of $x^s/s$ at $0$ and the trivial zeros give the rest:

:::theorem{name="The explicit formula" who="Riemann, von Mangoldt" year=1895 status=sketched}
For $x > 1$ not a prime power,
$$
\psi(x) = x - \sum_\rho\frac{x^\rho}{\rho} - \ln2\pi - \tfrac12\ln\left(1 - x^{-2}\right),
$$
where the sum runs over the nontrivial zeros, taken in pairs $\rho, \bar\rho$ in order of $|\Im\rho|$.
:::

**The primes are a sum of waves, one for each zero.** A zero $\rho = \beta + i\gamma$ contributes an oscillation of frequency $\gamma$ in $\ln x$ and size $x^\beta$. Watch the staircase being rebuilt:

::explicit-formula

The main term $x$ is the prime number theorem, $\psi(x) \sim x$. The size of the error is governed by the largest real part $\beta$ of a zero. If every $\beta$ equals $\frac12$, every wave has size about $\sqrt x$, and the primes are as regular as they could possibly be.

## The Riemann Hypothesis

In his 1859 paper, Riemann wrote that it is "very probable" that all the roots of $\xi(\frac12 + it)$ are real, that is, that all the nontrivial zeros lie on the critical line, and that he had put aside the search for a proof after some fleeting attempts.:cite[riemann1859]

:::theorem{name="The Riemann Hypothesis" who="Riemann" year=1859 status=stated}
Every nontrivial zero of the Riemann zeta function has real part $\frac12$.
:::

For more than a century and a half it was the most famous open problem in mathematics:

- David Hilbert put it on his list of problems for the twentieth century in 1900, as part of his eighth problem.:cite[hilbert1902]
- Helge von Koch showed in 1901 that it is equivalent to the best possible error term for counting primes: $\pi(x) = \mathrm{Li}(x) + O(\sqrt x\ln x)$, where $\mathrm{Li}(x) = \int_2^x\frac{dt}{\ln t}$.:cite[vonkoch1901]
- Hardy proved in 1914 that infinitely many zeros lie on the line. Later work showed that a positive proportion, and then more than two fifths, of them do.
- Computers checked ever more zeros. By 2021 every zero with $0 < \Im s \le 3\cdot10^{12}$ was known to lie on the line.:cite[platt-trudgian2021]
- In 2000 the Clay Mathematics Institute made it one of its seven Millennium Prize Problems.:cite[clay2000]

**In November 2026 the Riemann Hypothesis was proved true**, by a proof checked step by step in the proof assistant Lean.:cite[lean-rh2026] Every nontrivial zero lies on the line you have been looking at. Von Koch's error term, and the many results that mathematicians had proved "assuming the Riemann Hypothesis", now hold unconditionally.

Here is the picture that started the course, one last time: the phase portrait of $\zeta$ over the critical strip. Every point where all the colours meet lies on the dashed line.

::portrait{expr="zeta(z)" title="The last plate" subtitle="ζ on the critical strip from height 15 to 45; drag to see more. Every zero lies on the line Re s = ½." x=0.5 y=30 w=5 aspect=0.33 mode="phase" vline=0.5 pan}

```quiz
q: 'Which statement is equivalent to the Riemann Hypothesis?'
options:
  - text: '$\pi(x) = \mathrm{Li}(x) + O(\sqrt x\ln x)$.'
    correct: true
    why: 'Von Koch (1901): the error in counting primes is as small as possible exactly when all the zeros are on the line.'
  - text: '$\zeta(s) \neq 0$ for $\Re s > 1$.'
    why: 'That follows from the Euler product and has been known since Euler.'
  - text: 'There are infinitely many zeros on the critical line.'
    why: 'That is Hardy''s theorem (1914): weaker than RH.'
```

## Where next

This course has taken the shortest road from $\sqrt{-1}$ to the zeros of $\zeta$, and left a lot of beautiful country to the side. The standard next steps:

- **Harmonic functions and the Dirichlet problem**: the Poisson integral solves Laplace's equation on a disc with given values on its boundary, and conformal maps carry the solution to other shapes.
- **Hyperbolic geometry**: the disc with the metric preserved by its Möbius maps, Schwarz's lemma, and the Poincaré disc.
- **The Riemann mapping theorem**, proved with normal families, and Schwarz–Christoffel maps onto polygons.
- **Building functions**: Weierstrass products with prescribed zeros, Mittag-Leffler sums with prescribed poles, and how fast entire functions can grow.
- **Elliptic functions and modular forms**: doubly periodic functions, and the functions on the upper half-plane at the centre of modern number theory.
- **Riemann surfaces and uniformisation**: every simply connected Riemann surface is the sphere, the plane or the disc.
- **Complex dynamics**: Julia sets and the Mandelbrot set.
- **Number theory**: the prime number theorem and its proof by contour integration, treated in full in *The Prime Staircase*.

Good books for all of these are Needham's *Visual Complex Analysis*, Wegert's *Visual Complex Functions*, Stein and Shakarchi's *Complex Analysis* and Ahlfors's classic *Complex Analysis*.:cite[needham1997,wegert2012,stein-shakarchi2003,ahlfors1979]

:::key[Summary]
- On the critical line $\xi$ is real; Hardy's $Z(t)$ finds zeros by sign changes, and infinitely many lie on the line.
- The argument principle counts the zeros: $N(T) \approx \frac{T}{2\pi}\ln\frac{T}{2\pi e} + \frac78$.
- The explicit formula writes $\psi(x)$ as $x$ minus a sum of waves $x^\rho/\rho$ over the zeros.
- The Riemann Hypothesis, all nontrivial zeros on $\Re s = \frac12$, is the statement that the primes are as regular as possible. It was proved true in 2026.
:::
