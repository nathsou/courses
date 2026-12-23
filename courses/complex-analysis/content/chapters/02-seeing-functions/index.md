---
number: 2
title: Seeing functions
summary: "A complex function needs four dimensions to graph. Instead we draw mapping pictures, phase portraits and landscapes, read zeros and poles from them, and add a point at infinity to make the picture complete."
duration: About 45 minutes
prerequisites: [complex-numbers]
theorems: [Order of a zero or pole from the phase portrait]
---

The graph of a real function $y = f(x)$ is a curve in the plane: one dimension for $x$, one for $y$. A complex function $w = f(z)$ takes a point of a plane to a point of a plane, so its graph lives in $2 + 2 = 4$ dimensions. We cannot draw that. Instead we use several partial pictures, each showing something the others hide. This chapter introduces three and adds a fourth idea, the point at infinity.

## The mapping picture

The most direct picture puts two planes side by side: the $z$-plane on the left and the $w$-plane on the right. A grid drawn on the left is carried point by point to its image on the right.

::map-view{expr="z^2" title="What z² does to a grid" subtitle="Drag the point z. Then try other functions." domain='[0, 1.2, 0, 1.2]' lines=6 left='[0.6, 0.6, 0.9]' right='[0, 0.9, 1.6]' editable examples='["z^2", "z^3", "1/z", "exp(z)", "z + 1/z"]'}

Squaring doubles angles and squares lengths. So the quarter-plane is opened out onto the upper half-plane, and the square grid becomes a grid of parabolas. Notice something that the next chapters will explain: although the grid is bent, **the curves still cross at right angles**, everywhere except at $0$, where the angle is doubled.

Mapping pictures are good for seeing what a function does to shapes. They are bad at showing a function on the whole plane at once, because the image curves pile on top of one another. (Try $z^3$ on a larger domain.)

## The phase portrait

The prologue's picture colours each point $z$ by the direction of $f(z)$. Brightness adds the size: it steps up each time $|f(z)|$ doubles. Together they show where $f$ is zero, where it blows up, and how fast it grows, over a whole region at once. This is the picture we will use most, following Elias Wegert's book *Visual Complex Functions*.:cite[wegert2012]

## The landscape

The third picture forgets the direction and keeps the size. Draw the surface whose height above the point $z$ is $|f(z)|$: the **analytic landscape**. Zeros are pits where the surface touches the floor. Poles are spikes that shoot off to infinity (we cut them off). The landscape is coloured by phase, so it carries the phase portrait on its skin.

::lens{expr="(z^2 - 1)/(z^2 + 1)" examples='["(z^2 - 1)/(z^2 + 1)", "z^3 - 1", "sin(z)", "exp(z)", "1/z"]'}

The **level lines** lens draws the curves where $\Re f$ or $\Im f$ is a multiple of $\frac14$. These are the preimages of a square grid in the $w$-plane. Where $f$ is well behaved, they form a grid of small curved squares, which is again the right angles from the mapping picture.

```quiz
q: 'In a landscape picture, what does a pole of $f$ look like?'
options:
  - text: 'A spike going up without bound (cut off at the top of the picture).'
    correct: true
    why: 'At a pole $|f(z)| \to \infty$.'
  - text: 'A pit touching the floor.'
    why: 'That is a zero: $|f| = 0$ there.'
  - text: 'A flat region.'
    why: 'Constant $|f|$ would be flat; a pole is the opposite.'
```

## Reading zeros and poles

Suppose $f(a) = 0$. If $f$ is a polynomial, it factors as $f(z) = (z - a)^m g(z)$ with $g(a) \ne 0$. The number $m$ is the **order** of the zero. Near $a$, the factor $g(z)$ is nearly the constant $g(a)$, so

$$
f(z) \approx g(a)\,(z - a)^m \qquad \text{near } z = a.
$$

Multiplying by the constant $g(a)$ just turns the colour wheel. So near $a$ the portrait looks like the portrait of $(z - a)^m$: $m$ copies of the colour wheel around $a$, in the anticlockwise order red, yellow, green, blue.

A **pole of order $m$** is a point where $f(z) = g(z)/(z - a)^m$ with $g(a) \ne 0$. Near it, $f$ looks like a constant times $(z - a)^{-m}$, and the colours go round $m$ times in the **clockwise** order.

:::key
Walk anticlockwise round a small circle about a point. If the colours run red → yellow → green → blue $m$ times, it is a zero of order $m$; if they run red → blue → green → yellow $m$ times, it is a pole of order $m$. If the colours do not go all the way round the wheel, it is neither.
:::

The same reading works for every function in this course, not only rational ones, once Chapter 8 shows that they all have power series.

```construct
id: seeing-functions/build-a-portrait
title: Build a function from its zeros and poles
prompt: 'Type a function with a **double zero at $1$**, a **simple zero at $-1$**, a **simple pole at $i$**, and no other zeros or poles in the disc $|z| < 3$.'
answer: '(z - 1)^2 (z + 1)/(z - i)'
view: [0, 0, 2.2]
check:
  kind: zeros-poles
  zeros: [[1, 0, 2], [-1, 0, 1]]
  poles: [[0, 1, 1]]
  radius: 3
hints:
  - 'A zero of order $m$ at $a$ comes from a factor $(z - a)^m$ in the numerator.'
  - 'A pole at $i$ comes from a factor $z - i$ in the denominator.'
```

## The point at infinity

What happens to $f(z) = 1/z$ as $z$ moves far away? It gets small. In the phase portrait of $1/z$, a large circle shows the colours going round once, clockwise, exactly as around a pole, but inside out. It is natural to say that $1/z$ has a **zero at infinity**, and that $z$ itself has a **pole at infinity**.

To make that precise, add a single point $\infty$ to the plane. There is a good way to picture the result, named after Bernhard Riemann. Put a sphere of radius 1 with its centre at the origin of the plane. Draw a straight line from the north pole $N$ through a point $P$ of the sphere and on to the plane. Where it meets the plane is the point $z$ that corresponds to $P$. This is **stereographic projection**:

- the south pole corresponds to $0$;
- the equator corresponds to the unit circle $|z| = 1$;
- points near the north pole correspond to points far away in the plane;
- the north pole itself corresponds to $\infty$.

The sphere with this labelling is the **Riemann sphere**, $\hat\C = \C \cup \{\infty\}$. Paint a phase portrait on it and the behaviour at infinity becomes visible as the colouring near the north pole:

::riemann-sphere{expr="z" examples='["z", "1/z", "z^2", "(z - 1)/(z + 1)", "z^3 - z"]'}

For $f(z) = z$ every colour meets at the north pole, just as they meet at the south pole: $f$ has a zero at $0$ and a pole at $\infty$. To tell the two apart, use the coordinate $u = 1/z$ near $\infty$: then $f = 1/u$, which has a pole at $u = 0$. For $1/z$ the roles swap: a zero at $\infty$ and a pole at $0$. A polynomial of degree $n$ has a pole of order $n$ at $\infty$. On the sphere, a rational function has exactly as many zeros as poles, counted with order, once $\infty$ is included. (Try $z^3 - z$: three zeros in the plane, a triple pole at $\infty$.)

One fact about stereographic projection will matter in Chapter 5. **It sends circles on the sphere to circles or straight lines in the plane**, and the lines are exactly the images of circles through the north pole. So on the Riemann sphere a straight line is just a circle that happens to pass through $\infty$.

```numeric
id: seeing-functions/pole-at-infinity
title: Order at infinity
prompt: 'What is the order of the pole at $\infty$ of $f(z) = \dfrac{z^5 - 1}{z^2 + 1}$?'
answer: 3
tolerance: 0
hints:
  - 'For large $|z|$, $f(z)$ behaves like $z^5/z^2$.'
explain: 'For large $z$, $f(z) \approx z^3$, a pole of order 3 at $\infty$. Check the count on the sphere: 5 zeros, and 2 poles in the plane plus 3 at $\infty$ make 5 poles.'
```

:::key[Summary]
- Three pictures of $f$: the **mapping picture** (grids and their images), the **phase portrait** (colour = direction of $f(z)$, brightness = size) and the **landscape** (height = $|f(z)|$).
- Zeros and poles, and their orders, can be read off the phase portrait.
- The **Riemann sphere** $\hat\C$ adds a point $\infty$; stereographic projection sends circles to circles or lines.
:::
