---
number: 3
title: Exponential and logarithm
summary: "The exponential wraps a strip around the plane, so the logarithm can only unwrap it up to multiples of 2πi. Branches, branch cuts, complex powers, and a first look at a Riemann surface."
duration: About 45 minutes
prerequisites: [seeing-functions]
theorems: ['eᶻ⁺ʷ = eᶻ eʷ', 'eᶻ = 1 exactly when z ∈ 2πiℤ']
---

Euler's formula says what $e^{i\theta}$ is. Combining it with the real exponential gives $e^z$ for every complex $z$, and with it the most important function in complex analysis after the polynomials. This chapter also meets the first function that refuses to be single-valued, the logarithm, and the idea Riemann invented to cope with it.

## The exponential

For $z = x + iy$, define

$$
e^z = e^x(\cos y + i\sin y).
$$

So $|e^z| = e^x$ and $\arg e^z = y$: **the real part of $z$ sets the size, the imaginary part sets the direction.** The law of exponents survives:

:::theorem{status=proved}
$e^{z + w} = e^z e^w$ for all complex $z, w$.
:::

:::proof
Moduli multiply and arguments add (Chapter 1): $e^z e^w$ has modulus $e^{x}e^{u} = e^{x + u}$ and argument $y + v$, where $w = u + iv$. That is the modulus and argument of $e^{(x + u) + i(y + v)}$.
:::

The same function is given by the power series $e^z = \sum_{n \ge 0} z^n/n!$, which converges for every $z$. They agree because both are holomorphic on the whole plane and equal the real exponential on the real line, and Chapter 9 shows that this leaves no room for a difference. One new feature has no real counterpart: since $\cos$ and $\sin$ have period $2\pi$,

$$
e^{z + 2\pi i} = e^z.
$$

The exponential is **periodic**, with period $2\pi i$. In fact $e^z = 1$ exactly when $z = 2\pi i k$ for an integer $k$, because modulus $1$ forces $x = 0$ and direction $0$ forces $y \in 2\pi\Z$.

Here is what $e^z$ does to a grid on a horizontal strip of height $2\pi$:

::map-view{expr="exp(z)" title="The exponential wraps a strip round the plane" subtitle="Horizontal lines (blue) become rays; vertical lines (red) become circles. Drag z up by 2π and it comes back to the same place." domain='[-1.5, 1, -3.1416, 3.1416]' lines=8 left='[-0.25, 0, 3.4]' right='[0, 0, 3]' point='[0.3, 0.8]'}

A horizontal line $y = c$ is sent to the ray of direction $c$. A vertical line $x = c$ is sent to the circle of radius $e^c$. The strip $-\pi < y \le \pi$ covers the punctured plane $\C \setminus \{0\}$ exactly once, and every other strip of height $2\pi$ covers it again.

::portrait{expr="exp(z)" title="The phase portrait of the exponential" subtitle="The colours repeat every 2π vertically. There are no zeros: e^z is never 0." w=6 mode="enhanced"}

## The logarithm

A logarithm of $w$ is any $z$ with $e^z = w$. Because $e^z$ is periodic, there are infinitely many when $w \ne 0$:

$$
\log w = \ln|w| + i\arg w, \qquad \text{where } \arg w \text{ can be any of } \theta + 2\pi k.
$$

To get a function, we must choose. The **principal logarithm** $\Log w$ takes the argument in $(-\pi, \pi]$. It is continuous everywhere except along the negative real axis, where the argument jumps from $\pi$ to $-\pi$ and $\Log$ jumps by $2\pi i$.

That jump cannot be avoided by a cleverer choice. Walk once round the origin on the unit circle: $w = e^{i\theta}$ with $\theta$ from $0$ to $2\pi$. A continuous choice of $\log w$ must follow $i\theta$ and so arrives at $2\pi i$, although $w$ is back where it started. So **no continuous logarithm exists on any region that encircles $0$**. We must cut the plane somewhere, along a ray from $0$ to $\infty$, and choose a **branch** on what is left:

::branch-cut

Turning the cut changes the function only on the region the cut sweeps over, and there only by $2\pi i$. Away from the cut, every branch of the logarithm is the same function up to a constant $2\pi i k$. The point $0$, which every cut must start from, is a **branch point**.

```quiz
q: 'Which of these is a logarithm of $-1$?'
options:
  - text: '$3\pi i$'
    correct: true
    why: '$e^{3\pi i} = \cos 3\pi + i\sin 3\pi = -1$. (So is $\pi i$, the principal value, and every odd multiple of $\pi i$.)'
  - text: '$-1$'
    why: '$e^{-1}$ is a positive real number.'
  - text: '$\pi$'
    why: '$e^\pi \approx 23.1$ is real and positive.'
```

## Powers

With a logarithm we can define every power: $z^a = e^{a\log z}$. When $a$ is an integer the choice of branch does not matter, since $e^{2\pi i k a} = 1$. Otherwise it does:

- $a = \frac12$: the two branches differ by $e^{i\pi} = -1$. These are the two square roots, $\pm\sqrt z$.
- $a = \frac1n$: there are $n$ branches, the $n$ roots of Chapter 1.
- $a$ irrational: infinitely many branches.

A pleasant surprise: $i^i = e^{i\log i} = e^{i\cdot i\pi/2} = e^{-\pi/2} \approx 0.208$ on the principal branch. A complex number raised to a complex power can be real.

```numeric
id: exp-log/i-to-the-i
title: Another value of $i^i$
prompt: 'Using the branch $\log i = \frac{5\pi}{2}i$ instead of the principal one, what is $i^i$? (Give a decimal.)'
answer: 0.000388203
tolerance: 0.001
hints:
  - '$i^i = e^{i \log i}$.'
explain: '$e^{i\cdot 5\pi i/2} = e^{-5\pi/2} \approx 0.000388$. Every branch gives a real value $e^{-\pi/2 - 2\pi k}$.'
```

## A first Riemann surface

Riemann's answer to multivaluedness, in his 1851 thesis, was to change the domain rather than the function.:cite[riemann1851] Instead of cutting the plane, stack copies of it, called **sheets**, and glue them along the cuts so that crossing a cut takes you onto the next sheet. On the resulting surface the function is single-valued and continuous.

For $\sqrt z$ two sheets are enough: going round $0$ once takes you from one sheet to the other, and going round again brings you back. For $\log z$ the sheets never close up. Each turn climbs one storey of an infinite spiral staircase.

::riemann-surface

The surface for $\sqrt z$ seems to cross itself, but only because we draw it in three dimensions. Abstractly the two sheets are glued crosswise without any intersection; a fourth dimension would let the picture pull apart.

```construct
id: exp-log/cut-sqrt
title: A square root with a different cut
prompt: 'The principal $\sqrt z$ has its cut along the negative real axis. Type a function $f$ with $f(z)^2 = z$ whose cut is along the **positive** real axis instead, and with $f(-1) = i$.'
answer: 'i sqrt(-z)'
check:
  kind: points
  pairs: [[-1, 0, 0, 1], [-4, 0, 0, 2], [0, 1, 0.7071067811865476, 0.7071067811865476], [0, -1, -0.7071067811865476, 0.7071067811865476]]
hints:
  - 'The principal $\sqrt{w}$ is discontinuous where $w$ is negative. Which $w$ is negative exactly when $z$ is positive?'
  - 'Try $\sqrt{-z}$ and fix the sign with a constant factor.'
explain: '$\sqrt{-z}$ is cut where $-z \le 0$, the positive real axis. Its square is $-z$, so multiply by $i$: $(i\sqrt{-z})^2 = z$.'
```

:::key[Summary]
- $e^{x + iy} = e^x(\cos y + i\sin y)$: real part ↦ size, imaginary part ↦ direction. It has period $2\pi i$ and no zeros.
- $\log w = \ln|w| + i\arg w$ is defined only up to $2\pi i k$; a continuous **branch** needs a **cut** from the branch point $0$ to $\infty$.
- Powers $z^a = e^{a\log z}$ inherit the ambiguity unless $a$ is an integer.
- A **Riemann surface** replaces the cut plane with glued sheets on which the function is single-valued.
:::
