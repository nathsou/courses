---
number: 5
title: Conformal maps
summary: "Holomorphic maps preserve angles. Möbius transformations send circles to circles and are the motions of the Riemann sphere; the Joukowski map turns a circle into a wing and the flow past a cylinder into the flow past an aerofoil."
duration: About 50 minutes
prerequisites: [derivative]
theorems: [Holomorphic maps with f′ ≠ 0 are conformal, Möbius maps send circles to circles, The Riemann mapping theorem (stated)]
---

The microscope of Chapter 4 showed that a holomorphic function, seen up close, rotates and scales. Rotating and scaling do not change angles. So a holomorphic map preserves the angle between any two curves that cross, wherever its derivative is not zero. Maps that preserve angles are called **conformal**. This chapter is about the most useful of them.

:::theorem{status=proved}
If $f$ is holomorphic at $z_0$ and $f'(z_0) \neq 0$, then $f$ preserves the angle (size and orientation) between any two smooth curves crossing at $z_0$.
:::

:::proof
Let $\gamma(t)$ be a smooth curve with $\gamma(0) = z_0$ and tangent $\gamma'(0) \neq 0$. By the chain rule, the image curve $f(\gamma(t))$ has tangent $f'(z_0)\gamma'(0)$. Multiplying by $f'(z_0)$ adds the same angle $\arg f'(z_0)$ to every tangent direction at $z_0$. So the angle between two tangents is unchanged.
:::

Here is a mapping picture to experiment with. Whatever function you type, the images of the horizontal and vertical lines keep crossing at right angles, except at the few points where $f' = 0$.

::map-view{expr="(z - i)/(z + i)" title="Conformal maps keep right angles" subtitle="Try the examples. The blue and red image curves always cross at right angles, except where f′ = 0." domain='[-1.5, 1.5, -1.5, 1.5]' lines=10 left='[0, 0, 1.7]' right='[0, 0, 1.7]' editable examples='["(z - i)/(z + i)", "1/z", "z^2", "exp(z)", "sin(z)", "z + 1/z"]'}

## Möbius transformations

The simplest conformal maps of the whole Riemann sphere are the **Möbius transformations**:

$$
M(z) = \frac{az + b}{cz + d}, \qquad ad - bc \neq 0.
$$

(The condition rules out constants.) We set $M(-d/c) = \infty$ and $M(\infty) = a/c$, so that $M$ is a one-to-one map of $\hat\C$ onto itself. Every Möbius map is a composition of four kinds of simple maps:

- translations $z \mapsto z + b$;
- rotations and scalings $z \mapsto az$;
- the **inversion** $z \mapsto 1/z$;

because, when $c \neq 0$,

$$
\frac{az + b}{cz + d} = \frac ac - \frac{ad - bc}{c}\cdot\frac{1}{cz + d}.
$$

Composition of Möbius maps corresponds to multiplication of the $2\times2$ matrices $\begin{pmatrix} a & b\\ c & d\end{pmatrix}$: compose two of them and multiply out.

:::theorem{name="Circles to circles" status=proved}
A Möbius map sends every circle or line to a circle or line.
:::

:::proof
Translations, rotations and scalings clearly do. For the inversion $w = 1/z$: a circle or line is the set of solutions of $A|z|^2 + B x + C y + D = 0$ with real coefficients (a line when $A = 0$). Divide by $|z|^2$ and use $x/|z|^2 = \Re(1/z) = u$, $-y/|z|^2 = \Im(1/z) = v$ and $1/|z|^2 = |w|^2$: the image satisfies $A + Bu - Cv + D|w|^2 = 0$, again a circle or line.
:::

A Möbius map is fixed by what it does to three points: given distinct $z_1, z_2, z_3$ and distinct $w_1, w_2, w_3$, there is exactly one Möbius map with $M(z_k) = w_k$. So three points are as many as you can choose freely.

A useful example is the **Cayley map**, which sends the upper half-plane to the unit disc:

$$
C(z) = \frac{z - i}{z + i}.
$$

Points above the real axis are closer to $i$ than to $-i$, so $|C(z)| < 1$ for them, while the real axis goes to the unit circle. (That is the first example in the mapping picture above.)

```construct
id: conformal/disc-to-half-plane
title: Back from the disc
prompt: 'Type a Möbius map that sends the **unit disc** onto the **upper half-plane**, the unit circle onto the real line.'
answer: 'i (1 + z)/(1 - z)'
view: [0, 0, 2]
check:
  kind: disc-to-half-plane
hints:
  - 'Invert the Cayley map: solve $w = (z - i)/(z + i)$ for $z$.'
  - 'You should get $z = i(1 + w)/(1 - w)$.'
explain: 'The inverse of the Cayley map is $i\,\dfrac{1 + z}{1 - z}$. Any other map that sends the disc onto the half-plane also passes: for example, first rotate the disc, then apply this map.'
```

## Möbius maps move the sphere

Möbius maps look like an algebraic accident, but they have a geometric meaning. Paint a pattern on the Riemann sphere, turn the sphere, and project back to the plane. Every rotation of the sphere gives a Möbius map:

::mobius-sphere

Turning about the vertical axis spins the plane about $0$: the map $z \mapsto e^{i\varphi}z$. Turning about a horizontal axis moves $\infty$ into the plane and some finite point to $\infty$, which is why the picture develops a pole. Moving the sphere up and down without turning gives the scalings $z \mapsto kz$, and sliding it gives translations. With these motions every Möbius map can be obtained. They are as rigid as the motions of a ball, which is why there are so few of them.

## The Riemann mapping theorem

Möbius maps take discs to discs and half-planes. What other regions can be mapped conformally onto the unit disc? The answer is astonishingly generous.

:::theorem{name="The Riemann mapping theorem" who="Riemann" year=1851 status=stated}
Every simply connected open set $U \subsetneq \C$ (one without holes, and not the whole plane) can be mapped onto the open unit disc by a one-to-one holomorphic map.
:::

Riemann stated it in his thesis with a proof that relied on a principle later found to need repair; the first complete proofs came around 1900.:cite[riemann1851] We will not prove it. It says that, as far as conformal geometry is concerned, a square, a star, the inside of a coastline and the disc are all the same shape.

## The Joukowski map and flight

The **Joukowski map** is

$$
w = J(\zeta) = \zeta + \frac1\zeta.
$$

It sends circles centred at $0$ to ellipses, and the unit circle onto the segment $[-2, 2]$, traversed twice. Its derivative $1 - 1/\zeta^2$ vanishes at $\zeta = \pm1$, where angles are doubled. Take a circle that passes through $\zeta = 1$ and encloses $\zeta = -1$, slightly off-centre. Its image is a rounded front edge and a sharp back edge, the profile of an aircraft wing.

Why would anyone care? Because conformal maps carry *flows* to *flows*. Write a holomorphic function as $F = \phi + i\psi$. By the Cauchy–Riemann equations both parts satisfy **Laplace's equation**:

$$
\phi_{xx} + \phi_{yy} = (\psi_y)_x + (-\psi_x)_y = 0.
$$

Functions satisfying Laplace's equation are called **harmonic**. They describe steady heat flow, electrostatic potentials, and the flow of an ideal fluid. In that last case $F$ is the **complex potential**, the curves $\psi = $ constant are the streamlines, and the velocity is $\overline{F'(z)}$. Composing with a conformal map gives another harmonic function, so a flow you understand in one region becomes a flow in another.

The flow past a circular cylinder is easy to write down. The Joukowski map carries it onto the flow past a wing:

::wing

With no circulation, the flow whips round the sharp trailing edge, which a real fluid cannot do. In the first years of the twentieth century Martin Kutta and Nikolai Joukowski, working independently, chose the circulation $\Gamma$ that makes the flow leave the trailing edge smoothly, and found that the lift per unit span is then $\rho U\Gamma$ (density × speed × circulation). That was the first quantitative theory of lift, and it came out of a conformal map.

```quiz
q: 'Where does the Joukowski map $J(\zeta) = \zeta + 1/\zeta$ fail to be conformal?'
options:
  - text: 'At $\zeta = \pm1$, where $J''(\zeta) = 1 - 1/\zeta^2 = 0$.'
    correct: true
    why: 'There angles are doubled, which is how the smooth circle acquires a sharp trailing edge.'
  - text: 'On the unit circle.'
    why: 'It is conformal there except at $\pm1$; the circle is just flattened onto a segment.'
  - text: 'At $\zeta = 0$ only.'
    why: '$J$ has a pole at $0$, but the angle-doubling points are $\pm1$.'
```

:::key[Summary]
- Holomorphic maps preserve angles where $f' \neq 0$: they are **conformal**.
- **Möbius maps** $\frac{az + b}{cz + d}$ are generated by translations, scalings, rotations and $1/z$; they send circles and lines to circles and lines, and they correspond to motions of the Riemann sphere.
- Riemann mapping theorem: every simply connected proper subregion of $\C$ is conformally a disc.
- Real and imaginary parts of holomorphic functions are **harmonic**, so conformal maps carry flows to flows; the Joukowski map turns a cylinder into a wing.
:::
