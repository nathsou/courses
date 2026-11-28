---
number: 7
title: Integrating along paths
summary: "A contour integral is a sum of many small arrows f(z)Δz. Around a circle, every power of z integrates to zero except one, and that exception, ∮dz/z = 2πi, drives the rest of the course."
duration: About 45 minutes
prerequisites: [power-series]
theorems: [∮ zⁿ dz = 0 for n ≠ −1, ∮ dz/z = 2πi, The ML inequality, Path independence when f has an antiderivative]
---

Real integrals run along an interval. Complex integrals run along a curve in the plane, and the curve matters. The surprises of the next few chapters, which are some of the most beautiful facts in mathematics, all come from asking when it does not.

## The definition

A **path** is a piecewise smooth curve $\gamma: [a, b] \to \C$. Chop it at points $z_0 = \gamma(a), z_1, \ldots, z_N = \gamma(b)$ and form the sum

$$
\sum_{k=0}^{N-1} f(z_k)\,(z_{k+1} - z_k).
$$

Each term is a complex number: the step $\Delta z_k = z_{k+1} - z_k$ along the path, rotated and scaled by $f(z_k)$. As the steps get finer, the sum converges (for continuous $f$) to the **contour integral** $\int_\gamma f(z)\,dz$. When $\gamma$ is given as a function of $t$, this is an ordinary integral:

$$
\int_\gamma f(z)\,dz = \int_a^b f(\gamma(t))\,\gamma'(t)\,dt.
$$

When the path is closed (it ends where it starts) we write $\oint_\gamma$. Draw a path, or drag the circle, and watch the arrows of the sum line up head to tail:

::contour-lab{expr="z^2" title="The sum Σ f(z_k) Δz_k" subtitle="Each arrow on the right is one term. Increase N and the chain settles on the integral. Choose a function, drag the circle, or draw your own path." show='["integral", "arrows"]' path='{"kind": "circle", "c": [0, 0], "r": 1}' examples='["z^2", "z", "1", "1/z", "1/z^2", "conj(z)"]' draw view='[0, 0, 1.8]'}

For most of the examples, the arrows on the right close up into a loop and the integral is $0$. Two do not: $1/z$, whose arrows march steadily upwards, and $\bar z$.

## The fundamental example

Let $\gamma$ be the circle of radius $r$ about $0$, traced once anticlockwise: $\gamma(t) = re^{it}$ for $0 \le t \le 2\pi$, so $\gamma'(t) = ire^{it}$. For an integer $n$,

$$
\oint_\gamma z^n\,dz = \int_0^{2\pi} r^ne^{int}\cdot ire^{it}\,dt = ir^{n+1}\int_0^{2\pi} e^{i(n+1)t}\,dt.
$$

If $n + 1 \neq 0$, the integrand goes round the unit circle $n + 1$ whole times and averages to zero. If $n = -1$, the integrand is the constant $1$.

:::theorem{status=proved}
For the circle $|z| = r$ traced once anticlockwise,
$$
\oint z^n\,dz = \begin{cases} 2\pi i & n = -1, \\ 0 & n \neq -1. \end{cases}
$$
:::

The answer for $n = -1$ does not depend on the radius. In the arrow picture, $f(z)\,dz = dz/z$ is a step along the circle divided by the point itself. That always points straight "up" (it is $i\,dt$), so the arrows line up instead of cancelling.

```numeric
id: contour-integrals/z-cubed-inverse
title: Predict the integral
prompt: 'What is the imaginary part of $\oint (3z^2 + 5/z + 2/z^3)\,dz$ round the unit circle, anticlockwise? (Give a decimal.)'
answer: 31.4159265
tolerance: 0.001
hints:
  - 'Integrate term by term: only the $z^{-1}$ term survives.'
explain: '$\oint 5/z\,dz = 5\cdot2\pi i = 10\pi i$, and the other terms give $0$. So the imaginary part is $10\pi \approx 31.416$.'
```

## Antiderivatives and path independence

If $F' = f$ on an open set containing $\gamma$, then $\frac{d}{dt}F(\gamma(t)) = f(\gamma(t))\gamma'(t)$, so

$$
\int_\gamma f(z)\,dz = F(\gamma(b)) - F(\gamma(a)).
$$

The integral depends only on the end points. In particular **the integral of $f$ round any closed path is $0$ when $f$ has an antiderivative**. That explains every zero above: $z^n$ has the antiderivative $z^{n+1}/(n+1)$ for $n \neq -1$.

And it explains the exception. If $1/z$ had an antiderivative on the punctured plane, its integral round the circle would be $0$, not $2\pi i$. The natural candidate is $\log z$, and Chapter 3 showed why it fails: following $\log z$ once round the origin increases it by exactly $2\pi i$. **The integral $\oint dz/z$ measures how much the logarithm changes as you go round.** More generally, for any closed path not through $0$,

$$
\frac{1}{2\pi i}\oint_\gamma\frac{dz}{z} = \text{the number of times } \gamma \text{ winds round } 0,
$$

counted anticlockwise. This is the **winding number**. It will come back in Chapter 11.

## Estimating integrals

One inequality does almost all the work of estimating contour integrals:

:::theorem{name="The ML inequality" status=proved}
If $|f(z)| \le M$ on a path $\gamma$ of length $L$, then $\left|\int_\gamma f(z)\,dz\right| \le ML$.
:::

:::proof
Each term of the sum has modulus $|f(z_k)||\Delta z_k| \le M|\Delta z_k|$, and the $|\Delta z_k|$ add up to at most $L$. The triangle inequality bounds the sum, and hence its limit.
:::

For example, round a circle of radius $R$, $|1/z^2| = 1/R^2$ and the length is $2\pi R$, so the integral is at most $2\pi/R$. That tends to $0$ as $R$ grows, a trick used constantly in Chapter 11.

## What the integral means physically

Write $f = u + iv$ and $dz = dx + i\,dy$. Then

$$
f\,dz = (u\,dx - v\,dy) + i(v\,dx + u\,dy).
$$

These are the work and the flux of the vector field $(u, -v)$, the **Pólya field** of $f$. The real part of $\oint f\,dz$ is the work done by the field round the path, and the imaginary part is the flux of the field out through it. For $f = 1/z$ the Pólya field points radially outwards with strength $1/r$, like the field of a point source. Its flux out of any loop round the source is $2\pi$, which is why $\oint dz/z = 2\pi i$.

```quiz
q: 'Why is $\oint \bar z\,dz$ round the unit circle not $0$, unlike $\oint z\,dz$?'
options:
  - text: 'Because $\bar z$ has no antiderivative: it is not holomorphic.'
    correct: true
    why: 'On the circle $\bar z = 1/z$, so the integral is $2\pi i$. A holomorphic $F$ with $F'' = \bar z$ would make it $0$.'
  - text: 'Because the circle passes through a pole of $\bar z$.'
    why: '$\bar z$ is continuous everywhere; it has no poles.'
  - text: 'Because $|\bar z| = 1$ on the circle.'
    why: '$|z| = 1$ there too, and $\oint z\,dz = 0$.'
```

:::key[Summary]
- $\int_\gamma f\,dz = \lim\sum f(z_k)\Delta z_k = \int_a^b f(\gamma(t))\gamma'(t)\,dt$.
- Round a circle about $0$: $\oint z^n dz = 0$ for $n \neq -1$ and $\oint dz/z = 2\pi i$.
- If $f = F'$, integrals depend only on end points, and closed-path integrals vanish.
- $\frac1{2\pi i}\oint dz/z$ is the **winding number**; $|\int f| \le ML$.
:::
