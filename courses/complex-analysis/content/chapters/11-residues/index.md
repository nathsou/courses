---
number: 11
title: The residue theorem
summary: "A contour integral sees only one number at each singularity inside: its residue. That turns integrals into bookkeeping, and gives real integrals and the sum 1 + 1/4 + 1/9 + ⋯ = π²/6 almost for free."
duration: About 55 minutes
prerequisites: [singularities]
theorems: [The residue theorem, Formulas for residues, ∫ dx/(1 + x²) = π, 1 + 1/4 + 1/9 + ⋯ = π²/6]
---

Integrate a Laurent series $\sum a_k(z - c)^k$ round a small circle about $c$. Every term with $k \neq -1$ integrates to zero (Chapter 7). Only one term survives:

$$
\oint\sum_k a_k(z - c)^k\,dz = a_{-1}\oint\frac{dz}{z - c} = 2\pi i\,a_{-1}.
$$

That single coefficient is called the **residue** of $f$ at $c$, written $\Res(f, c) = a_{-1}$: it is what is left over after everything else has integrated to zero.

## The residue theorem

A path might wind round several singularities, and might wind round some of them more than once. Write $n(\gamma, c) = \frac{1}{2\pi i}\oint_\gamma\frac{dz}{z - c}$ for the winding number of $\gamma$ round $c$.

:::theorem{name="The residue theorem" status=proved}
Let $f$ be holomorphic on an open set $U$ except at finitely many points $c_1, \ldots, c_n$, and let $\gamma$ be a closed path in $U$, avoiding the $c_j$, that winds round no point outside $U$. Then
$$
\oint_\gamma f(z)\,dz = 2\pi i\sum_{j} n(\gamma, c_j)\,\Res(f, c_j).
$$
:::

:::proof
Let $P_j$ be the principal part of $f$ at $c_j$. Then $g = f - \sum_j P_j$ has only removable singularities, so it is holomorphic on $U$ and $\oint_\gamma g = 0$ by Cauchy's theorem. Each $P_j$ is a sum of powers $(z - c_j)^{-k}$ with $k \ge 1$, holomorphic away from $c_j$ (including at $\infty$), so $\oint_\gamma P_j = a^{(j)}_{-1}\oint_\gamma\frac{dz}{z - c_j} = 2\pi i\,n(\gamma, c_j)\Res(f, c_j)$; the higher powers have antiderivatives.
:::

Try it. The table lists each pole, its residue (computed numerically from a tiny circle) and its winding number. Their weighted total times $2\pi i$ matches the integral along your path to many digits:

::contour-lab{expr="1/((z^2 + 1)(z - 0.6))" title="The residue ledger" subtitle="Drag the circle, or draw a path that winds round some poles twice." path='{"kind": "circle", "c": [0.3, 0.3], "r": 0.9}' poles='[[0, 1], [0, -1], [0.6, 0]]' show='["integral", "residues"]' view='[0.2, 0, 1.9]' draw}

## Computing residues

Usually there is no need for the full Laurent series:

- **Simple pole**: $\Res(f, c) = \lim_{z\to c}(z - c)f(z)$.
- **Quotient**: if $f = g/h$ with $g(c) \neq 0$, $h(c) = 0$ and $h'(c) \neq 0$, then $\Res(f, c) = \dfrac{g(c)}{h'(c)}$.
- **Pole of order $m$**: $\Res(f, c) = \dfrac{1}{(m - 1)!}\lim_{z\to c}\dfrac{d^{m-1}}{dz^{m-1}}\big[(z - c)^mf(z)\big]$.

For example, $f(z) = \frac{1}{z^2 + 1}$ has simple poles at $\pm i$, and the quotient rule gives $\Res(f, i) = \frac{1}{2i}$.

```numeric
id: residues/quotient
title: A residue
prompt: 'What is the imaginary part of $\Res\left(\dfrac{e^z}{z^2 + 1}, i\right)$? (Give a decimal.)'
answer: -0.2701512
tolerance: 0.001
hints:
  - 'Use $g(c)/h''(c)$ with $g = e^z$ and $h = z^2 + 1$.'
  - '$\dfrac{e^i}{2i} = -\dfrac{i}{2}(\cos 1 + i\sin 1)$.'
explain: '$\dfrac{e^i}{2i} = \dfrac{\sin 1}{2} - \dfrac{i\cos 1}{2}$, with imaginary part $-\frac12\cos 1 \approx -0.2702$.'
```

## Real integrals

The residue theorem evaluates many real integrals that resist every real method. The trick is to close up the real line with a curve on which the integral is easy to control, usually because it tends to $0$.

**Example.** $\displaystyle\int_{-\infty}^\infty\frac{dx}{1 + x^2}$. Integrate $f(z) = \frac{1}{1 + z^2}$ round the path that runs along the real axis from $-R$ to $R$ and back along the upper semicircle of radius $R$. For $R > 1$ the path encloses the pole at $i$ only, so

$$
\int_{-R}^{R}\frac{dx}{1 + x^2} + \int_{\text{arc}} f(z)\,dz = 2\pi i\cdot\frac{1}{2i} = \pi.
$$

On the arc, $|f(z)| \le \frac{1}{R^2 - 1}$ and the length is $\pi R$, so by the ML inequality the arc integral is at most $\frac{\pi R}{R^2 - 1} \to 0$. Hence $\int_{-\infty}^\infty\frac{dx}{1 + x^2} = \pi$. (It is $\arctan$ from $-\frac\pi2$ to $\frac\pi2$, so we can check.) Watch the arc's share shrink as $R$ grows:

::contour-lab{expr="1/(1 + z^2)" title="Closing the contour" subtitle="Slide R. The total is always π once R > 1; the part along the arc shrinks to 0 and the part along the real line grows to π." path='{"kind": "semicircle", "R": 2, "Rmax": 12}' show='["integral"]' view='[0, 0.8, 3]' examples='["1/(1 + z^2)", "1/(1 + z^4)", "z^2/(1 + z^4)", "exp(i z)/(1 + z^2)"]'}

The same method handles $\int\frac{e^{ix}}{1 + x^2}dx = \pi/e$ (try it above; on the upper arc $|e^{iz}| = e^{-y} \le 1$). Its real part gives $\int_{-\infty}^\infty\frac{\cos x}{1 + x^2}dx = \pi/e$, which no elementary antiderivative delivers. With a small detour round the pole at $0$, the same idea shows $\int_0^\infty\frac{\sin x}{x}dx = \frac\pi2$.

```numeric
id: residues/quartic
title: An integral by residues
prompt: 'Evaluate $\displaystyle\int_{-\infty}^{\infty}\frac{dx}{1 + x^4}$. (Give a decimal.)'
answer: 2.2214415
tolerance: 0.001
hints:
  - 'The poles in the upper half-plane are $e^{i\pi/4}$ and $e^{3i\pi/4}$.'
  - 'At a simple root $c$ of $1 + z^4$, the residue is $\frac{1}{4c^3} = -\frac{c}{4}$ (since $c^4 = -1$).'
  - 'Choose $1/(1 + z^4)$ in the widget above and read off the total.'
explain: 'The residues are $-\frac{e^{i\pi/4}}{4}$ and $-\frac{e^{3i\pi/4}}{4}$, which sum to $-\frac{i\sqrt2}{4}$. Times $2\pi i$: $\frac{\pi\sqrt2}{2} = \frac{\pi}{\sqrt2} \approx 2.2214$.'
```

## Summing a series

Residues can also add up infinite series. The function $\pi\cot\pi z$ has a simple pole with residue $1$ at every integer $n$ (by the quotient rule, $\frac{\pi\cos\pi n}{\pi\cos\pi n} = 1$). So for a function $g$ with no poles at the integers, $g(z)\,\pi\cot\pi z$ has residue $g(n)$ at each integer $n$.

Take $g(z) = 1/z^2$. Then $f(z) = \frac{\pi\cot\pi z}{z^2}$ has residue $\frac{1}{n^2}$ at each $n \neq 0$, and at $0$ the expansion $\pi\cot\pi z = \frac1z - \frac{\pi^2z}{3} - \cdots$ gives residue $-\frac{\pi^2}{3}$. Integrate round the circle of radius $N + \frac12$. On it, $\cot\pi z$ stays bounded, so the integral is at most a constant times $\frac{1}{N^2}\cdot N \to 0$. The residue theorem then says

$$
-\frac{\pi^2}{3} + 2\sum_{n=1}^\infty\frac{1}{n^2} = 0, \qquad\text{so}\qquad \sum_{n=1}^\infty\frac1{n^2} = \frac{\pi^2}{6}.
$$

That is Euler's 1735 result on the Basel problem, in four lines.:cite[euler1740] The ledger shows the bookkeeping; widen the circle and the total integral sinks towards $0$:

::contour-lab{expr="pi cos(pi z)/(sin(pi z) z^2)" title="π²/6 from residues" subtitle="Residues of π cot(πz)/z² at the integers. Widen the circle: the total tends to 0, so 2 Σ 1/n² = π²/3." path='{"kind": "circle", "c": [0, 0], "r": 2.5}' poles='[[-5, 0], [-4, 0], [-3, 0], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]]' show='["integral", "residues"]' view='[0, 0, 6]'}

:::key[Summary]
- The **residue** $\Res(f, c)$ is the coefficient $a_{-1}$ of $(z - c)^{-1}$; it is all that a small loop round $c$ sees.
- **Residue theorem**: $\oint_\gamma f = 2\pi i\sum n(\gamma, c_j)\Res(f, c_j)$.
- Close the real line with a semicircle whose contribution vanishes to evaluate real integrals; use $\pi\cot\pi z$ to sum series.
:::
