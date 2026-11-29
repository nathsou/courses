---
number: 1
title: Complex numbers
summary: "Why √−1 was needed to solve a cubic whose roots are all real, why multiplying complex numbers is rotating and scaling, and where Euler’s formula comes from."
duration: About 45 minutes
prerequisites: [colours]
theorems: [Euler’s formula, De Moivre’s formula]
---

Complex numbers are usually introduced to solve $x^2 = -1$. That was not why they were invented. For centuries, mathematicians were happy to say that $x^2 = -1$ has no solution. What forced their hand was a cubic equation whose three solutions are all ordinary real numbers.

## An impossible detour

In 1545 Gerolamo Cardano published a formula for the cubic equation $x^3 = px + q$:

$$
x = \sqrt[3]{\frac q2 + \sqrt{\frac{q^2}{4} - \frac{p^3}{27}}} + \sqrt[3]{\frac q2 - \sqrt{\frac{q^2}{4} - \frac{p^3}{27}}}.
$$

:cite[cardano1545] It works well on many examples. Then, in 1572, Rafael Bombelli tried it on $x^3 = 15x + 4$.:cite[bombelli1572] The answer is easy to guess: $x = 4$ works, since $64 = 60 + 4$. But the formula gives

$$
x = \sqrt[3]{2 + \sqrt{-121}} + \sqrt[3]{2 - \sqrt{-121}},
$$

a square root of a negative number. Bombelli's idea was to carry on regardless. Write $\sqrt{-121} = 11\sqrt{-1}$, treat $\sqrt{-1}$ as a symbol whose square is $-1$, and calculate:

$$
(2 + \sqrt{-1})^3 = 8 + 12\sqrt{-1} - 6 - \sqrt{-1} = 2 + 11\sqrt{-1}.
$$

So $\sqrt[3]{2 + 11\sqrt{-1}} = 2 + \sqrt{-1}$, and likewise $\sqrt[3]{2 - 11\sqrt{-1}} = 2 - \sqrt{-1}$. The formula's answer is

$$
(2 + \sqrt{-1}) + (2 - \sqrt{-1}) = 4.
$$

The imaginary parts cancel and the real root appears. The detour through $\sqrt{-1}$ led to a true and checkable answer. When the three roots of an irreducible cubic with rational coefficients are real, there is no way to avoid the detour: any formula in radicals must pass through square roots of negative numbers.

:::history{year=1572 title="Bombelli's Algebra"}
Bombelli called the new quantities *più di meno* and *meno di meno* ("plus of minus", "minus of minus") and wrote out rules for multiplying them. It took another two centuries before anyone drew them as points of a plane.
:::

## Points with a multiplication

A **complex number** is an expression $z = x + iy$ with $x, y$ real, where $i$ is a symbol with $i^2 = -1$. We call $x = \Re z$ the **real part** and $y = \Im z$ the **imaginary part**. Add and multiply by the usual rules of algebra, replacing $i^2$ by $-1$:

$$
(a + ib) + (c + id) = (a + c) + i(b + d), \qquad (a + ib)(c + id) = (ac - bd) + i(ad + bc).
$$

The complex numbers form a **field**, called $\C$: every nonzero $z$ has an inverse. To find it, multiply top and bottom by the **conjugate** $\bar z = x - iy$:

$$
\frac{1}{x + iy} = \frac{x - iy}{(x + iy)(x - iy)} = \frac{x - iy}{x^2 + y^2}.
$$

Caspar Wessel (1799) and Jean-Robert Argand (1806) made the picture that everyone now uses: the number $x + iy$ is the point $(x, y)$ of a plane.:cite[wessel1799,argand1806] Addition is then addition of vectors: put one arrow after the other. Multiplication is less obvious, and is the subject of the next section.

```quiz
q: 'What is $(1 + 2i)(3 - i)$?'
options:
  - text: '$5 + 5i$'
    correct: true
    why: '$3 - i + 6i - 2i^2 = 3 + 5i + 2 = 5 + 5i$.'
  - text: '$3 - 2i$'
    why: 'That multiplies the real parts and the imaginary parts separately, which is not the rule.'
  - text: '$1 + 5i$'
    why: 'Remember that $-2i^2 = +2$.'
```

## Multiplying is rotating and scaling

Every nonzero point of the plane has a distance from the origin and a direction. These are the **modulus** and the **argument**:

$$
|z| = \sqrt{x^2 + y^2}, \qquad \arg z = \text{the angle from the positive real axis to } z.
$$

So $z = r(\cos\theta + i\sin\theta)$ with $r = |z|$ and $\theta = \arg z$. This is the **polar form**. The argument is only defined up to whole turns of $2\pi$; when one value is needed, the **principal** one in $(-\pi, \pi]$ is used.

Multiply two numbers in polar form and use the addition formulas for sine and cosine:

$$
\begin{aligned}
r(\cos\theta + i\sin\theta)\cdot s(\cos\varphi + i\sin\varphi)
&= rs\big[(\cos\theta\cos\varphi - \sin\theta\sin\varphi) + i(\sin\theta\cos\varphi + \cos\theta\sin\varphi)\big]\\
&= rs\big(\cos(\theta + \varphi) + i\sin(\theta + \varphi)\big).
\end{aligned}
$$

:::key
**To multiply complex numbers, multiply their moduli and add their arguments.** Multiplying by $w$ rotates the whole plane by $\arg w$ and scales it by $|w|$.
:::

So the triangle with corners $0$, $1$, $w$ is carried by "multiply by $z$" to the triangle $0$, $z$, $zw$, which has the same shape. Try it:

::multiply-machine

Two special cases are worth remembering. Multiplying by $i$ is a quarter turn, which is why $i^2 = -1$: two quarter turns make a half turn. And multiplying by $\bar z$ undoes the rotation of $z$, so $z\bar z = |z|^2$ is real and positive.

```numeric
id: complex-numbers/modulus-product
title: Modulus of a product
prompt: 'Without expanding, find $|(3 + 4i)(1 - i)^4|$.'
answer: 20
tolerance: 0
hints:
  - 'The modulus of a product is the product of the moduli.'
  - '$|3 + 4i| = 5$ and $|1 - i| = \sqrt 2$.'
explain: '$5 \cdot (\sqrt2)^4 = 5 \cdot 4 = 20$.'
```

## Euler's formula

What should $e^{i\theta}$ mean? One definition of $e^x$ is a limit of compound interest: $e^x = \lim_{n\to\infty}(1 + x/n)^n$. Put $x = i\theta$ and look at what $(1 + i\theta/n)^n$ does geometrically. The number $1 + i\theta/n$ is very close to $1$. Its argument is about $\theta/n$ and its modulus is $\sqrt{1 + \theta^2/n^2}$, very slightly more than $1$. So raising it to the $n$-th power makes $n$ small turns of about $\theta/n$ each, and almost no growth.

::euler-polygon

As $n$ grows, the end point closes in on the point of the unit circle at angle $\theta$. This is **Euler's formula**:

:::theorem{name="Euler's formula" who="Euler" year=1748 status=sketched}
For every real $\theta$,
$$
e^{i\theta} = \cos\theta + i\sin\theta.
$$
:::

::::zoom{levels="Picture, Proof"}
:::level[Picture]
The polygon above makes $n$ turns of angle $\arctan(\theta/n) \approx \theta/n$, so it ends at total angle about $\theta$. Its modulus is $(1 + \theta^2/n^2)^{n/2}$, which tends to $1$.
:::
:::level[Proof]
The argument is exactly $n\arctan(\theta/n) \to \theta$, because $\arctan(u)/u \to 1$ as $u \to 0$. The modulus is $(1 + \theta^2/n^2)^{n/2} = \exp\big(\tfrac n2\log(1 + \theta^2/n^2)\big)$, and $\tfrac n2\log(1 + \theta^2/n^2) \le \theta^2/(2n) \to 0$. So $(1 + i\theta/n)^n \to \cos\theta + i\sin\theta$. Chapter 3 defines $e^z$ for every complex $z$ by its power series and shows that the two definitions agree.
:::
::::

Euler published it in 1748.:cite[euler1748] With $\theta = \pi$ it gives the famous $e^{i\pi} = -1$. More useful is what it says about polar form. Every nonzero complex number is

$$
z = re^{i\theta}, \qquad r = |z|, \ \theta = \arg z,
$$

and the multiplication rule becomes the law of exponents: $re^{i\theta}\cdot se^{i\varphi} = rs\,e^{i(\theta + \varphi)}$.

## Powers and roots

Raising to the $n$-th power multiplies the argument by $n$:

:::theorem{name="De Moivre's formula" status=proved}
$(\cos\theta + i\sin\theta)^n = \cos n\theta + i\sin n\theta$ for every integer $n$.
:::

:::proof
By the multiplication rule, $n$ factors of modulus $1$ and argument $\theta$ give modulus $1$ and argument $n\theta$. For negative $n$, note that $1/(\cos\theta + i\sin\theta) = \cos\theta - i\sin\theta$ has argument $-\theta$.
:::

Trigonometric identities fall out. Expand $(\cos\theta + i\sin\theta)^2 = \cos^2\theta - \sin^2\theta + 2i\sin\theta\cos\theta$ and compare with $\cos2\theta + i\sin2\theta$. That gives both double-angle formulas at once.

Going the other way, the equation $z^n = w$ has exactly $n$ solutions when $w \ne 0$. A solution needs modulus $|w|^{1/n}$ and an argument $\theta$ with $n\theta = \arg w + 2\pi k$, so $\theta = (\arg w + 2\pi k)/n$ for $k = 0, 1, \ldots, n - 1$. The solutions are the corners of a regular $n$-gon:

::roots-of-unity

When $w$ goes once round the origin, each root moves only $1/n$ of a turn, onto the position of the next root. Remember this. It is why $\sqrt[n]{z}$ cannot be defined continuously on the whole plane (Chapter 3), and why the phase portrait of $z^n$ shows $n$ copies of the colour wheel.

```numeric
id: complex-numbers/cos3
title: A triple-angle formula
prompt: 'De Moivre gives $\cos 3\theta = a\cos^3\theta + b\cos\theta$ for some integers $a, b$. What is $a + b$?'
answer: 1
tolerance: 0
hints:
  - 'Expand $(c + is)^3$ with $c = \cos\theta$, $s = \sin\theta$, and take the real part.'
  - 'The real part is $c^3 - 3cs^2$. Replace $s^2$ by $1 - c^2$.'
explain: '$\cos3\theta = c^3 - 3c(1 - c^2) = 4c^3 - 3c$, so $a = 4$, $b = -3$ and $a + b = 1$. (Check with $\theta = 0$: $\cos 0 = 1 = 4 - 3$.)'
```

```quiz
q: 'How many complex numbers satisfy $z^6 = 1$, and how many of them are real?'
options:
  - text: '6 solutions, 2 of them real ($\pm1$).'
    correct: true
    why: 'They are $e^{2\pi ik/6}$ for $k = 0, \ldots, 5$; only $k = 0$ and $k = 3$ give real numbers.'
  - text: '2 solutions, both real.'
    why: 'Those are the real solutions; there are four more off the real line.'
  - text: '6 solutions, none real.'
    why: '$1^6 = 1$.'
```

:::key[Summary]
- Complex numbers were forced on mathematics by cubic equations with real roots (Cardano, Bombelli).
- $\C$ is the plane with a multiplication: moduli multiply and arguments add.
- Euler's formula $e^{i\theta} = \cos\theta + i\sin\theta$ turns polar form into $z = re^{i\theta}$.
- $z^n = w$ has $n$ solutions, the corners of a regular $n$-gon.
:::
