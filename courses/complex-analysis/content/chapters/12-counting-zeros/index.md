---
number: 12
title: Counting zeros
summary: "The argument principle explains the prologue’s colour counting: the image of a closed curve winds round 0 once for every zero inside and back once for every pole. Rouché’s theorem, and the same idea deciding whether a feedback loop is stable."
duration: About 50 minutes
prerequisites: [residues]
theorems: [The argument principle, Rouché’s theorem, The Nyquist criterion]
---

The prologue claimed that the colours of a phase portrait wind round a closed curve exactly (number of zeros inside) − (number of poles inside) times. We now have the tools to prove it, and to use it.

## The logarithmic derivative

If $f$ has a zero of order $m$ at $c$, write $f(z) = (z - c)^mg(z)$ with $g(c) \neq 0$. Then

$$
\frac{f'(z)}{f(z)} = \frac{m}{z - c} + \frac{g'(z)}{g(z)},
$$

and the second term is holomorphic near $c$. So $f'/f$ has a simple pole at $c$ with residue $m$. At a pole of order $m$ the same calculation, with $-m$ in place of $m$, gives residue $-m$. Away from zeros and poles, $f'/f$ is holomorphic. The residue theorem then gives:

:::theorem{name="The argument principle" status=proved}
Let $f$ be holomorphic inside and on a simple closed path $\gamma$, traced anticlockwise, except for finitely many poles inside, and with no zeros or poles on $\gamma$. Then
$$
\frac{1}{2\pi i}\oint_\gamma\frac{f'(z)}{f(z)}\,dz = Z - P,
$$
the number of zeros minus the number of poles inside $\gamma$, each counted with its order. This number is also the winding number of the image curve $f(\gamma)$ round $0$.
:::

:::proof
The first equality is the residue theorem applied to $f'/f$, with the residues computed above. For the second, substitute $w = f(z)$: $\frac{f'(z)}{f(z)}dz = \frac{dw}{w}$, so the integral is $\frac1{2\pi i}\oint_{f(\gamma)}\frac{dw}{w}$, the winding number of $f(\gamma)$ round $0$ (Chapter 7).
:::

The name comes from the second form: $\oint dw/w$ measures the total change in $\arg w$, the argument of $f(z)$, as $z$ goes round $\gamma$. **The argument of $f$ is exactly what the phase portrait colours.** So the theorem says the colours along $\gamma$ go round the wheel $Z - P$ times, which is the prologue's trick.

Watch it happen. As the dot runs once round the path on the left, its image runs round the curve on the right, and the dashed ray from $0$ turns:

::contour-lab{expr="(z^3 - 1)/(z - 0.3)" title="The argument principle machine" subtitle="Drag the circle or draw a path. Right: the image of the path under f. Its winding round 0 equals zeros − poles inside." path='{"kind": "circle", "c": [0, 0], "r": 1.3}' zeros='[[1, 0], [-0.5, 0.8660254], [-0.5, -0.8660254]]' poles='[[0.3, 0]]' show='["image"]' view='[0, 0, 1.8]' draw compress}

```quiz
q: 'A closed curve encloses two simple zeros and one double pole of $f$. How many times does $f(\gamma)$ wind round $0$?'
options:
  - text: '$0$ times'
    correct: true
    why: '$Z - P = 2 - 2 = 0$: the double pole counts twice.'
  - text: '$1$ time'
    why: 'Count the double pole with its order, 2.'
  - text: '$3$ times'
    why: 'Poles count negatively.'
```

## Rouché's theorem

Often we cannot find the zeros of $f$, but $f$ is close to a simpler function whose zeros we know. Rouché's theorem (1862) says that, if the difference is small enough on a curve, both functions have the same number of zeros inside it.:cite[rouche1862]

:::theorem{name="Rouché's theorem" who="Rouché" year=1862 status=proved}
Let $f$ and $g$ be holomorphic inside and on a simple closed path $\gamma$, and suppose $|g(z)| < |f(z)|$ for every $z$ on $\gamma$. Then $f$ and $f + g$ have the same number of zeros inside $\gamma$.
:::

The proof is a walk in the park. A walker goes round a lamp post, following the path $f(\gamma)$; the walker's dog follows $(f + g)(\gamma)$. The leash between them, $g$, is always shorter than the walker's distance $|f|$ to the post. So the dog can never get to the far side of the post from the walker, and must go round it the same number of times. By the argument principle, $f$ and $f + g$ then have the same number of zeros inside $\gamma$.

::dog-walk

:::proof
On $\gamma$, $\left|\frac{f + g}{f} - 1\right| = \frac{|g|}{|f|} < 1$, so the image of $\gamma$ under $h = \frac{f + g}{f}$ lies in the disc of radius $1$ about $1$, which does not contain $0$. Its winding number round $0$ is therefore $0$. Winding numbers add under multiplication (arguments add), and $f + g = f\cdot h$, so $f + g$ and $f$ have the same winding number along $\gamma$, hence the same $Z$ (neither has poles).
:::

Rouché gives the fundamental theorem of algebra in one line. For $p(z) = z^n + a_{n-1}z^{n-1} + \cdots + a_0$, on a large enough circle the leash $a_{n-1}z^{n-1} + \cdots + a_0$ is shorter than $|z^n|$, so $p$ has as many zeros inside as $z^n$ does: $n$.

```numeric
id: counting-zeros/rouche
title: Zeros in the unit disc
prompt: 'How many zeros does $z^5 + 6z + 1$ have in the unit disc $|z| < 1$?'
answer: 1
tolerance: 0
hints:
  - 'On $|z| = 1$, which term is biggest?'
  - 'Take $f(z) = 6z$ and $g(z) = z^5 + 1$: on the unit circle $|g| \le 2 < 6 = |f|$.'
explain: 'By Rouché, $z^5 + 6z + 1$ has as many zeros in the disc as $6z$, namely one. The other four lie in the annulus $1 < |z| < 2$ (use $f = z^5$ on $|z| = 2$).'
```

## Stability by winding numbers

The same counting decides one of the most practical questions in engineering: does a feedback loop settle down, or run away? A linear system is described by its **transfer function** $L(s)$, a rational function of a complex frequency $s$. Feed its output back into its input and the closed loop has transfer function $\frac{L}{1 + L}$. Its **poles**, the zeros of $1 + L(s)$, are the system's natural modes. A pole at $s$ gives a response that varies like $e^{st}$, which grows without bound when $\Re s > 0$. So the loop is stable when $1 + L$ has no zeros in the right half-plane.

In 1932 Harry Nyquist turned this into a picture.:cite[nyquist1932] Apply the argument principle to $1 + L$ on a huge contour enclosing the right half-plane: up the imaginary axis, then round a big semicircle back. When $L(s) \to 0$ at infinity, only the imaginary axis matters, and the winding of $1 + L(i\omega)$ round $0$ is the winding of $L(i\omega)$ round $-1$. Engineers read stability off the **Nyquist plot** of $L(i\omega)$ without computing a single pole:

::nyquist

:::theorem{name="The Nyquist criterion (stable open loop)" who="Nyquist" year=1932 status=proved}
If $L$ is rational with no poles in the closed right half-plane, and $L(s) \to 0$ as $|s| \to \infty$, then the closed loop $L/(1 + L)$ is stable exactly when the curve $L(i\omega)$, $-\infty < \omega < \infty$, does not encircle $-1$. The number of clockwise encirclements is the number of unstable closed-loop poles.
:::

For $L(s) = K/(s + 1)^3$ the plot crosses the negative real axis at $-K/8$ (where $\omega = \sqrt3$), so the loop becomes unstable exactly when $K > 8$. You can check this directly: $(s + 1)^3 = -K$ has roots $s = -1 + K^{1/3}e^{i\pi/3}$, whose real part $-1 + K^{1/3}/2$ is positive exactly when $K > 8$.

:::key[Summary]
- $f'/f$ has residue $m$ at a zero of order $m$ and $-m$ at a pole of order $m$.
- **Argument principle**: $\frac1{2\pi i}\oint f'/f = Z - P$ = the winding number of $f(\gamma)$ round $0$, which is the number of colour cycles along $\gamma$ in the phase portrait.
- **Rouché**: if $|g| < |f|$ on $\gamma$, then $f$ and $f + g$ have equally many zeros inside.
- **Nyquist**: a feedback loop is stable when $L(i\omega)$ does not encircle $-1$.
:::
