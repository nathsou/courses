---
number: 8
title: Cauchy’s theorem and formula
summary: "The integral of a holomorphic function round a closed path is zero, so paths can be deformed freely. The value at any point is the average of the values round it, which makes every holomorphic function infinitely differentiable and equal to its Taylor series."
duration: About 55 minutes
prerequisites: [contour-integrals]
theorems: [Cauchy’s theorem, The deformation principle, Cauchy’s integral formula, Holomorphic functions are analytic, Cauchy’s estimates]
---

Chapter 7 showed that $\oint f\,dz = 0$ when $f$ has an antiderivative. Augustin-Louis Cauchy found a far more useful condition in 1825: it is enough for $f$ to be holomorphic inside and on the path.:cite[cauchy1825] This one theorem is the engine of complex analysis.

## Cauchy's theorem

:::theorem{name="Cauchy's theorem" who="Cauchy" year=1825 status=proved}
Let $f$ be holomorphic on an open set containing a simple closed path $\gamma$ and everything inside it. Then
$$
\oint_\gamma f(z)\,dz = 0.
$$
:::

::::zoom{levels="Picture, Proof (with Green's theorem)"}
:::level[Picture]
Split the inside of $\gamma$ into a fine grid of tiny squares. The integrals round all the little squares add up to the integral round $\gamma$, because each inner edge is crossed once in each direction and cancels. On a tiny square, $f$ is almost linear, $f(z) \approx f(z_0) + f'(z_0)(z - z_0)$, and linear functions have antiderivatives, so each little integral is almost $0$. The errors are small enough that they still add up to $0$.
:::
:::level[Proof (with Green's theorem)]
Assume also that $f'$ is continuous (Goursat removed this assumption; see below). Write $f = u + iv$, so that $f\,dz = (u\,dx - v\,dy) + i(v\,dx + u\,dy)$. Green's theorem turns each line integral round $\gamma$ into a double integral over the inside $D$:
$$
\oint_\gamma f\,dz = \iint_D(-v_x - u_y)\,dx\,dy + i\iint_D(u_x - v_y)\,dx\,dy.
$$
By the Cauchy–Riemann equations both integrands vanish identically.
:::
::::

In 1900 Édouard Goursat showed that the extra assumption is not needed.:cite[goursat1900] His proof subdivides a triangle into four, keeps the piece with the largest integral, and repeats. The pieces shrink to a point where $f$ is differentiable. There the integral is so small that, multiplied back up through all the subdivisions, it forces the original integral to be $0$.

## Deforming paths

The most useful form of Cauchy's theorem is about two paths rather than one.

:::theorem{name="The deformation principle" status=proved}
If one closed path can be moved continuously into another without passing over a point where $f$ fails to be holomorphic, the two integrals of $f$ are equal.
:::

:::proof
For two simple closed paths, one inside the other: join them by a short cut. The region between them, with the cut traversed once in each direction, is bounded by a closed path inside which $f$ is holomorphic. Its integral is $0$ by Cauchy's theorem. The two traversals of the cut cancel, so the outer integral minus the inner one is $0$.
:::

So contour integrals do not care about the exact shape of the path, only about which singularities it goes round. Drag the control points of the loop below and watch the value:

::contour-lab{expr="1/(z - 0.5) + 2/(z + 0.6i)" title="Deform the path" subtitle="Drag the control points. The integral only changes when the path crosses a pole (the rings)." path='{"kind": "loop", "points": [[-1.2, -0.2], [0.2, -1.2], [1.3, -0.3], [0.9, 0.9], [-0.4, 1]]}' poles='[[0.5, 0], [0, -0.6]]' show='["integral"]' view='[0, 0, 2]' draw}

The integral jumps by exactly $2\pi i$ when the loop passes over the pole at $0.5$, and by $2\cdot 2\pi i$ at the other pole, whatever shape the loop has.

```quiz
q: 'A path winds once round the point $i$ and not round $-i$. What is $\oint \dfrac{dz}{z^2 + 1}$?'
options:
  - text: '$\pi$'
    correct: true
    why: '$\frac{1}{z^2 + 1} = \frac{1}{2i}\left(\frac{1}{z - i} - \frac{1}{z + i}\right)$. Only the first part winds: $\frac{1}{2i}\cdot2\pi i = \pi$.'
  - text: '$2\pi i$'
    why: 'The coefficient of $1/(z - i)$ is $1/(2i)$, not $1$.'
  - text: '$0$'
    why: 'The path does go round a singularity.'
```

## Cauchy's integral formula

Now take a holomorphic $f$ and a point $z_0$ inside a circle $\gamma$. The function $f(z)/(z - z_0)$ is holomorphic except at $z_0$. Shrink the circle down to a tiny circle of radius $\varepsilon$ round $z_0$, which does not change the integral. On the tiny circle, $f(z) \approx f(z_0)$, so

$$
\oint_\gamma\frac{f(z)}{z - z_0}dz \approx f(z_0)\oint\frac{dz}{z - z_0} = 2\pi i\,f(z_0).
$$

The approximation becomes exact as $\varepsilon \to 0$, because the error is at most $\max|f(z) - f(z_0)|\cdot2\pi$ by the ML inequality, and $f$ is continuous.

:::theorem{name="Cauchy's integral formula" who="Cauchy" year=1831 status=proved}
If $f$ is holomorphic inside and on a simple closed path $\gamma$, traced anticlockwise, and $z_0$ is inside, then
$$
f(z_0) = \frac{1}{2\pi i}\oint_\gamma\frac{f(z)}{z - z_0}\,dz.
$$
:::

**The values of $f$ on the boundary determine its values everywhere inside.** For the circle $z = z_0 + re^{it}$ the formula reads

$$
f(z_0) = \frac{1}{2\pi}\int_0^{2\pi} f(z_0 + re^{it})\,dt:
$$

the value at the centre is the average of the values round the circle. Try it, including with a function that is not holomorphic, and with a circle that swallows a pole:

::mean-value

The polynomial's average is exact as soon as there are more sample points than its degree. That is not a coincidence: the sample average of $z^n$ over $K$ equally spaced points is $0$ unless $K$ divides $n$.

## Holomorphic means analytic

Differentiate the integral formula under the integral sign as many times as you like. $z_0$ appears only in $1/(z - z_0)$, which is easy to differentiate:

$$
f^{(n)}(z_0) = \frac{n!}{2\pi i}\oint_\gamma\frac{f(z)}{(z - z_0)^{n+1}}\,dz.
$$

So a function with one complex derivative has derivatives of every order. Better still, expand $\frac1{z - z_0}$ as a geometric series and integrate term by term:

:::theorem{name="Holomorphic functions are analytic" status=proved}
If $f$ is holomorphic on the disc $|z - c| < R$, then its Taylor series $\sum_k \frac{f^{(k)}(c)}{k!}(z - c)^k$ converges to $f(z)$ on the whole disc.
:::

:::proof
Fix $z_0$ in the disc and a circle $\gamma$: $|z - c| = r$ with $|z_0 - c| < r < R$. For $z$ on $\gamma$,
$$
\frac{1}{z - z_0} = \frac{1}{(z - c) - (z_0 - c)} = \frac{1}{z - c}\sum_{k \ge 0}\left(\frac{z_0 - c}{z - c}\right)^k,
$$
a geometric series with ratio of modulus $|z_0 - c|/r < 1$, converging uniformly on $\gamma$. Put it into the integral formula and integrate term by term:
$$
f(z_0) = \sum_{k \ge 0}\left(\frac{1}{2\pi i}\oint_\gamma\frac{f(z)}{(z - c)^{k+1}}dz\right)(z_0 - c)^k = \sum_{k\ge0}\frac{f^{(k)}(c)}{k!}(z_0 - c)^k.
$$
:::

This is the theorem promised in Chapter 6. It explains why the radius of convergence is the distance to the nearest singularity: the series converges on every disc that avoids them.

## Cauchy's estimates

Bound the derivative formula with the ML inequality on the circle $|z - c| = r$, where $|f| \le M$:

:::theorem{name="Cauchy's estimates" status=proved}
$$
|f^{(n)}(c)| \le \frac{n!\,M}{r^n}.
$$
:::

A bound on the size of $f$ on a circle controls all its derivatives at the centre. Chapter 9 draws three striking conclusions from this inequality.

```numeric
id: cauchy/integral-formula
title: Use the integral formula
prompt: 'Compute $\dfrac{1}{2\pi i}\oint_{|z| = 2}\dfrac{e^z}{z - 1}\,dz$. (Give a decimal.)'
answer: 2.718281828
tolerance: 0.001
hints:
  - 'This is the integral formula with $f(z) = e^z$ and $z_0 = 1$, which is inside the circle.'
explain: 'The integral formula gives $f(1) = e \approx 2.71828$.'
```

:::key[Summary]
- **Cauchy's theorem**: $\oint f\,dz = 0$ when $f$ is holomorphic inside and on the path. So paths can be deformed freely as long as they do not cross singularities.
- **Cauchy's integral formula**: $f(z_0) = \frac{1}{2\pi i}\oint\frac{f(z)}{z - z_0}dz$; the value at a centre is the average round a circle.
- Holomorphic functions have derivatives of all orders and equal their Taylor series on every disc in their domain.
- **Cauchy's estimates**: $|f^{(n)}(c)| \le n!M/r^n$.
:::
