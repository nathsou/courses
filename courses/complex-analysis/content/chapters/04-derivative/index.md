---
number: 4
title: The complex derivative
summary: "Zoom into a holomorphic function and it becomes a rotation and a scaling. The Cauchy–Riemann equations say exactly that, and they rule out most functions of two real variables."
duration: About 45 minutes
prerequisites: [exp-log]
theorems: [The Cauchy–Riemann equations, Holomorphic = complex differentiable]
---

The definition of the derivative looks exactly as it does for real functions:

$$
f'(z_0) = \lim_{h \to 0}\frac{f(z_0 + h) - f(z_0)}{h}.
$$

The difference is hidden in "$h \to 0$". On the real line, $h$ can only approach $0$ from the left or from the right. In the plane it can come from any direction, along any path, and the limit must be the same for all of them. That one requirement is much stronger than it looks. Most of this course follows from it.

## Two examples

**Squaring.** For $f(z) = z^2$,

$$
\frac{(z_0 + h)^2 - z_0^2}{h} = \frac{2z_0h + h^2}{h} = 2z_0 + h \to 2z_0,
$$

whatever direction $h$ comes from. So $f'(z) = 2z$, as on the real line. The same algebra works for every polynomial, and the usual rules hold: sums, products, quotients and compositions of differentiable functions are differentiable, with the familiar formulas.

**Conjugation.** For $f(z) = \bar z$, write $h = re^{i\theta}$:

$$
\frac{\overline{z_0 + h} - \bar z_0}{h} = \frac{\bar h}{h} = \frac{re^{-i\theta}}{re^{i\theta}} = e^{-2i\theta}.
$$

Along the real axis ($\theta = 0$) the quotient is $1$. Along the imaginary axis ($\theta = \frac\pi2$) it is $-1$. There is no limit, so $\bar z$ is **not** complex differentiable anywhere, although as a map of the plane it is just a reflection, as smooth as can be.

:::definition
A function is **holomorphic** on an open set $U$ if it has a complex derivative at every point of $U$. A function holomorphic on all of $\C$ is **entire**.
:::

Polynomials, $e^z$, $\sin z$ and $\cos z$ are entire. A rational function is holomorphic away from its poles. A branch of $\log z$ is holomorphic away from its cut, with derivative $1/z$.

## The amplitwist

What does $f'(z_0)$ look like? For small $h$,

$$
f(z_0 + h) \approx f(z_0) + f'(z_0)\,h.
$$

Multiplying by the complex number $f'(z_0)$ rotates by $\arg f'(z_0)$ and scales by $|f'(z_0)|$ (Chapter 1). So **near $z_0$, a holomorphic function moves every tiny shape by a rotation and a scaling**, the same for all directions. Tristan Needham calls this local action the *amplitwist*.:cite[needham1997] Tiny circles go to tiny circles, and tiny squares go to tiny squares.

A general smooth map of the plane does something weaker. Near a point it acts as a $2\times2$ matrix, its Jacobian, and a general matrix turns circles into ellipses. Put the microscope on a few functions and see which kind you get:

::microscope

```quiz
q: 'Under the microscope, $f(z) = |z|^2$ squashes every tiny circle into a segment. Why can it not be holomorphic (except possibly at one point)?'
options:
  - text: 'Its values are real, so its image cannot fill a tiny circle; a rotation-and-scaling with a nonzero scale would.'
    correct: true
    why: 'Holomorphic with $f''(z_0) \neq 0$ means tiny circles map to tiny circles. A real-valued $f$ maps everything into a line, so $f''$ would have to be $0$, and the Cauchy–Riemann equations then force $|z|^2$ to be constant near $z_0$, which it is not. (At $z_0 = 0$ it does have derivative $0$.)'
  - text: 'Because $|z|$ is not a polynomial in $z$.'
    why: 'That is true, but it is not the reason; $e^z$ is not a polynomial either.'
  - text: 'It is holomorphic everywhere.'
    why: 'Try it in the microscope.'
```

## The Cauchy–Riemann equations

Write $f = u + iv$ with $u, v$ real functions of $z = x + iy$. Its Jacobian is the matrix of partial derivatives

$$
J = \begin{pmatrix} u_x & u_y \\ v_x & v_y \end{pmatrix}.
$$

Multiplication by a complex number $a + ib$ is the linear map $(x, y) \mapsto (ax - by,\ bx + ay)$, whose matrix is $\begin{pmatrix} a & -b \\ b & a\end{pmatrix}$. So the Jacobian is a rotation-and-scaling exactly when

:::theorem{name="Cauchy–Riemann equations" status=proved}
If $f = u + iv$ is complex differentiable at $z_0$, then at $z_0$
$$
u_x = v_y, \qquad u_y = -v_x,
$$
and $f'(z_0) = u_x + iv_x$. Conversely, if $u$ and $v$ have continuous partial derivatives near $z_0$ that satisfy these equations, then $f$ is complex differentiable at $z_0$.
:::

::::zoom{levels="Picture, Proof"}
:::level[Picture]
Approach along the real axis: the difference quotient tends to $u_x + iv_x$. Approach along the imaginary axis, $h = it$: it tends to $\frac{1}{i}(u_y + iv_y) = v_y - iu_y$. The two must agree.
:::
:::level[Proof]
If $f'(z_0)$ exists, take $h = t$ real: $\big(f(z_0 + t) - f(z_0)\big)/t \to u_x + iv_x$. Take $h = it$: $\big(f(z_0 + it) - f(z_0)\big)/(it) \to (u_y + iv_y)/i = v_y - iu_y$. Both equal $f'(z_0)$, so $u_x = v_y$ and $v_x = -u_y$.

Conversely, continuous partial derivatives make $(u, v)$ differentiable as a map of the plane: $f(z_0 + h) = f(z_0) + J h + o(|h|)$, writing $h$ as a column vector. If $J$ has the form $\begin{pmatrix} a & -b \\ b & a\end{pmatrix}$, then $Jh$ is the complex product $(a + ib)h$. So $\big(f(z_0 + h) - f(z_0)\big)/h \to a + ib$.
:::
::::

Check $\bar z = x - iy$: $u = x$, $v = -y$, so $u_x = 1 \neq -1 = v_y$. It fails, as the microscope showed. Check $e^z = e^x\cos y + ie^x\sin y$: $u_x = e^x\cos y = v_y$ and $u_y = -e^x\sin y = -v_x$. It passes, and $f'(z) = u_x + iv_x = e^z$.

:::key
A complex derivative is a real derivative that happens to be a rotation-and-scaling. The Cauchy–Riemann equations are the two conditions that make a $2\times2$ Jacobian of that form. Holomorphic functions are the smooth maps that, seen up close, never shear.
:::

```numeric
id: derivative/cube-at-i
title: A derivative
prompt: 'For $f(z) = z^3$, what is the real part of $f''(1 + i)$?'
answer: 0
tolerance: 0
hints:
  - '$f''(z) = 3z^2$.'
  - '$(1 + i)^2 = 2i$.'
explain: '$f''(1 + i) = 3(1 + i)^2 = 6i$, which has real part $0$. Under the microscope, $z^3$ near $1 + i$ rotates by a quarter turn and scales by $6$.'
```

## What the zero derivative does

At a point where $f'(z_0) = 0$, the amplitwist degenerates: the linear part vanishes, and the first nonzero term of the expansion takes over. For $z^2$ at $0$, angles are doubled. This is the corner you saw in the mapping picture of Chapter 2, where the square grid of the quarter-plane opened out into the half-plane. In general, near a point where $f - f(z_0)$ has a zero of order $m$, the function looks like $c(z - z_0)^m$ and **multiplies angles by $m$**. Away from such points, holomorphic maps preserve angles: the subject of the next chapter.

```quiz
q: 'At which point does $f(z) = z^3 - 3z$ fail to preserve angles?'
options:
  - text: 'At $z = 1$ and $z = -1$.'
    correct: true
    why: '$f''(z) = 3z^2 - 3$ vanishes at $\pm1$; there angles are doubled.'
  - text: 'At $z = 0$.'
    why: '$f''(0) = -3 \neq 0$: near $0$ the function is a rotation by $\pi$ and a scaling by 3.'
  - text: 'Nowhere.'
    why: 'Look for zeros of $f''$.'
```

:::key[Summary]
- $f'(z_0) = \lim_{h\to0}(f(z_0 + h) - f(z_0))/h$ with $h$ approaching from **every** direction.
- Locally, a holomorphic map is a rotation by $\arg f'(z_0)$ and a scaling by $|f'(z_0)|$.
- Cauchy–Riemann: $u_x = v_y$, $u_y = -v_x$. Conjugation, $\Re z$ and $|z|^2$ fail them; polynomials, $e^z$ and $\log z$ pass.
- Where $f'(z_0) = 0$, angles are multiplied by the order of the zero of $f - f(z_0)$.
:::
