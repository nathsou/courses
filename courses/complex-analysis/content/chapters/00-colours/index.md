---
number: 0
title: Colours that count
summary: "Drag the roots of a polynomial and watch the colours follow them. Every root is a point where all the colours meet, and the number of times they go round tells you how many roots there are."
duration: About 30 minutes
theorems: [Counting zeros by colour (seen here, proved in Chapter 12)]
---

Here is a picture of a function. The two black dots are draggable. Move them around before reading on.

::root-garden{title="Two roots" subtitle="Drag the black dots. Click anywhere to add another." zeros='[[-0.8, 0.3], [0.6, -0.5]]' allowPoles=false}

The picture shows the polynomial $f(z) = (z - a)(z - b)$, where $a$ and $b$ are the two dots. Every point $z$ of the plane is painted with a colour, and the colour depends on the value $f(z)$. Notice three things:

- Around each dot, **every colour appears exactly once**: red, orange, yellow, green, blue, purple, back to red, as you go round anticlockwise.
- The dots are the only places where all the colours meet.
- Far from the dots, the colours go round **twice** as you circle the whole picture.

This course is about functions like this one: functions of a complex variable. By the end of this short chapter you will be able to look at a picture like the one above and say how many roots the function has and where they are, without solving anything. Later chapters explain why the trick works, and the last chapter uses it to look at the zeros of the most famous function in mathematics.

## What the colours mean

Complex numbers are points of a plane (Chapter 1 builds them from scratch). A point $w$ has a distance from the origin, its **modulus** $|w|$, and a direction, its **argument** $\arg w$: the angle from the positive real axis, measured anticlockwise.

The colouring uses only the direction. Each direction gets a colour from a wheel: direction $0$ (pointing right) is red, a quarter turn is yellow-green, half a turn is blue-green, and so on round the wheel. You can see the wheel in the corner of every picture; click it to switch to the brighter wheel used in most books.

To draw a function $f$, we paint each point $z$ with the colour of the direction of $f(z)$. This picture is called the **phase portrait** of $f$ (the argument is also called the *phase*). The simplest one is the phase portrait of $f(z) = z$ itself, where each point is painted with its own direction:

::portrait{expr="z" title="The phase portrait of f(z) = z" subtitle="Each point is painted with the colour of its own direction. Hover to read off z and f(z)." w=2 aspect=1.6}

The faint bands are a second layer of information. Brightness steps up each time $|f(z)|$ doubles, so the bands are rings around a zero and crowd together where the function grows fast. You can switch them off; the colours alone carry the main message.

## Squares, cubes and roots

Now square. If $z$ points in direction $\theta$, then $z^2$ points in direction $2\theta$ (multiplying complex numbers adds their directions; Chapter 1 explains why). So as $z$ goes once round the origin, $z^2$ goes round twice, and the colours go round twice:

::portrait{expr="z^2" title="Squares and cubes" subtitle="Type another power: z^3, z^5, or z^-1." editable examples='["z^2", "z^3", "z^5", "z^-1", "z^-2"]' w=2}

The number of times the colours wind round the origin is the power. For $z^{-1} = 1/z$ the colours still go round once, but **clockwise**: the direction of $1/z$ is minus the direction of $z$.

Back to the polynomial $f(z) = (z - a)(z - b)$. Near the root $a$, the factor $z - b$ hardly changes. It is close to the fixed number $a - b$, so near $a$ the function behaves like a constant times $z - a$. And $z - a$ is just $z$ moved so that $a$ sits at the origin, so its colours go round once around $a$, like the portrait of $z$. The same happens near $b$. Far away, both factors look like $z$, so $f(z)$ looks like $z^2$ and the colours go round twice.

:::key
In a phase portrait, a **zero** of $f$ is a point where all the colours meet, going round in the order red, yellow, green, blue as you circle it anticlockwise. A zero of order $k$ (a root repeated $k$ times) is circled by $k$ copies of the wheel.
:::

## Poles

Functions can also blow up. The function $1/(z - c)$ is infinite at $z = c$, and we call $c$ a **pole**. Near a pole the colours also meet, but they go round the *other* way. The ring marks a pole:

::root-garden{title="Zeros and poles" subtitle="Black dots are zeros, rings are poles. Use the menu to choose what a click adds; click a chip below to change an order." zeros='[[-0.9, 0.2], [0.5, 0.6]]' poles='[[0.4, -0.6]]' circle=1.2 w=2}

Follow the dashed circle. The number printed below the picture counts how many times the colours wind round it, anticlockwise. Move the zeros and the pole in and out of the circle and watch the count. It is always

$$
\text{(number of zeros inside)} - \text{(number of poles inside)},
$$

counting each zero and pole with its order. This is the **argument principle**. Chapter 12 proves it, and Chapter 15 uses it to count the zeros of the zeta function.

```quiz
q: 'A circle in a phase portrait has the colours winding round it 3 times clockwise. What can you say about the inside?'
options:
  - text: 'There are 3 more poles than zeros inside (counted with order).'
    correct: true
    why: 'Clockwise winding counts negatively: zeros − poles = −3.'
  - text: 'There are exactly 3 poles inside.'
    why: 'There could also be zeros, say 1 zero and 4 poles. Only the difference is fixed.'
  - text: 'There are 3 zeros inside.'
    why: 'Zeros make the colours wind anticlockwise.'
```

## A puzzle

Here is a polynomial with its roots hidden. You can only see the colours. Use the slider to make the circle large enough to enclose everything interesting.

::root-garden{title="A hidden polynomial" subtitle="How many roots does it have?" zeros='[[-0.9, 0.4], [0.3, 0.9], [0.8, -0.2, 2], [-0.3, -0.7]]' circle=0.5 editable=false hideHandles w=2.2}

```numeric
id: colours/hidden-degree
title: The degree of the hidden polynomial
prompt: 'How many roots does the hidden polynomial have, counted with order? (That is its degree.)'
answer: 5
tolerance: 0
hints:
  - 'Make the circle large, then follow it once round and count the red bands you cross.'
  - 'One of the roots is a double root: the colours wind twice around it.'
explain: 'Four distinct roots, one of them double: $4 + 1 = 5$. Far away the polynomial looks like $z^5$, so the colours wind five times round a large circle.'
```

That a polynomial of degree $n$ always has exactly $n$ roots, counted with order, is the **fundamental theorem of algebra**. The colour picture already makes it plausible: far away, the colours wind $n$ times, and they can only wind around points where they all meet. Chapter 9 turns this into a proof.

## Where this is going

Phase portraits work for every function in this course, not just polynomials. Here is a much stranger one, the **Riemann zeta function**, drawn over a tall strip of the plane:

::portrait{expr="zeta(z)" title="A glimpse of the zeta function" subtitle="The strip from height 9 to 27. The zeros on the dashed line Re z = 1/2 are the subject of the Riemann Hypothesis." x=0.5 y=18 w=9 aspect=0.9 mode="phase" vline=0.5}

Look for the points where all the colours meet: a column of them goes up the vertical line where the real part is $\frac12$. (There are others outside this picture, on the negative real axis, at $-2, -4, -6, \ldots$) In 1859 Bernhard Riemann suggested that all the zeros off the real axis lie on that line. That is the Riemann Hypothesis, and in 2026 it was proved true. Getting there takes fifteen chapters:

1. **Numbers and pictures** (Chapters 1–3): complex numbers, ways of drawing functions, the exponential and the logarithm.
2. **Derivatives** (Chapters 4–6): what it means for a complex function to be differentiable, and the surprising rigidity that follows.
3. **Integrals** (Chapters 7–9): integrating along curves, and Cauchy's theorem.
4. **Residues** (Chapters 10–12): singularities, the residue theorem, and the argument principle behind this chapter's trick.
5. **To the Riemann Hypothesis** (Chapters 13–15): analytic continuation, the zeta function and its zeros.

:::note[How to use the figures]
Every phase portrait can be zoomed with the $+$ and $-$ buttons (or a pinch, or ctrl/⌘ and the scroll wheel); some can be panned by dragging. Hover or tap to read off $z$ and $f(z)$. Handles can be moved with the arrow keys once focused (Tab), with Shift for bigger steps.
:::

:::key[Summary]
- A **phase portrait** paints each point $z$ with the colour of the direction of $f(z)$.
- At a **zero** all colours meet, in anticlockwise order; at a **pole** they meet in clockwise order. A point of order $k$ carries $k$ copies of the wheel.
- Around a closed curve the colours wind (zeros inside) − (poles inside) times.
:::
