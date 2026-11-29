/**
 * The course outline: single source of truth for navigation. A chapter becomes readable when a
 * matching `chapters/<nn>-<slug>/index.md` exists; until then it is listed as planned.
 */

export interface OutlineEntry {
  slug: string;
  number: string;
  title: string;
  summary: string;
  /** The theorem or result the chapter is built around. */
  theorem?: string;
  /** The `cx` function drawn as the chapter's emblem (a small phase portrait). */
  emblem?: string;
  milestone: string;
}

export interface OutlinePart {
  id: string;
  title: string;
  blurb: string;
  chapters: OutlineEntry[];
}

export const COURSE_TITLE = 'Complex Analysis';
export const COURSE_SUBTITLE = 'A short, visual introduction, from the square root of −1 to the Riemann Hypothesis';

export const PARTS: OutlinePart[] = [
  {
    id: '0',
    title: 'Prologue',
    blurb: 'One picture, the phase portrait, and the trick of counting zeros by colour.',
    chapters: [
      { slug: 'colours', number: '0', title: 'Colours that count', summary: 'Drag the roots of a polynomial and watch the colours follow them. Every root is a point where all the colours meet.', emblem: '(z-0.6-0.3i)(z+0.5)^2(z+0.1-0.7i)', milestone: 'M0' },
    ],
  },
  {
    id: 'I',
    title: 'Numbers and pictures',
    blurb: 'Complex numbers as points that can be multiplied, and three ways to draw a function of them.',
    chapters: [
      { slug: 'complex-numbers', number: '1', title: 'Complex numbers', summary: 'Why √−1 was needed to solve a cubic with real roots, why multiplying is rotating and scaling, and Euler’s formula.', theorem: 'Euler’s formula', emblem: 'z^5-1', milestone: 'M1' },
      { slug: 'seeing-functions', number: '2', title: 'Seeing functions', summary: 'A complex function needs four dimensions to graph. Instead: mapping pictures, phase portraits, landscapes, and the Riemann sphere.', emblem: '(z^2-1)/(z^2+1)', milestone: 'M1' },
      { slug: 'exp-log', number: '3', title: 'Exponential and logarithm', summary: 'The exponential wraps a strip around the plane; the logarithm unwraps it, but only up to 2πi. Branch cuts and a first Riemann surface.', emblem: 'log(z) @ 0, 0, 2', milestone: 'M1' },
    ],
  },
  {
    id: 'II',
    title: 'Derivatives',
    blurb: 'A complex derivative is a rotation and a scaling. That one fact explains angles, flows and power series.',
    chapters: [
      { slug: 'derivative', number: '4', title: 'The complex derivative', summary: 'Zoom into a holomorphic function and it becomes a rotation and a scaling. The Cauchy–Riemann equations say exactly that.', theorem: 'The Cauchy–Riemann equations', emblem: 'z^2', milestone: 'M1' },
      { slug: 'conformal', number: '5', title: 'Conformal maps', summary: 'Holomorphic maps preserve angles. Möbius transformations move the Riemann sphere, and the Joukowski map turns a circle into a wing.', theorem: 'Möbius maps send circles to circles', emblem: '(z-0.5i)/(1+0.5iz)', milestone: 'M1' },
      { slug: 'power-series', number: '6', title: 'Power series', summary: 'A power series converges on a disc. Why the series of 1/(1+x²) stops at |x| = 1: the answer is at ±i.', theorem: 'The disc of convergence', emblem: 'sum(n,0,12,z^n)', milestone: 'M1' },
    ],
  },
  {
    id: 'III',
    title: 'Integrals',
    blurb: 'Integrating along curves, Cauchy’s theorem and what it buys: a holomorphic function is rigid.',
    chapters: [
      { slug: 'contour-integrals', number: '7', title: 'Integrating along paths', summary: 'A contour integral is a sum of many small arrows. Around a circle, every power of z integrates to 0 except one.', theorem: '∮ dz/z = 2πi', emblem: '1/z', milestone: 'M2' },
      { slug: 'cauchy', number: '8', title: 'Cauchy’s theorem and formula', summary: 'Integrals of holomorphic functions do not see deformations of the path. The value at a point is the average around it.', theorem: 'Cauchy’s integral formula', emblem: '1/(z-0.4-0.3i)', milestone: 'M2' },
      { slug: 'consequences', number: '9', title: 'What Cauchy buys', summary: 'Liouville’s theorem, the fundamental theorem of algebra, the maximum modulus principle and the identity theorem.', theorem: 'The fundamental theorem of algebra', emblem: 'z^3-z+0.3', milestone: 'M2' },
    ],
  },
  {
    id: 'IV',
    title: 'Residues',
    blurb: 'Isolated singularities, the residue theorem, and counting zeros with a winding number.',
    chapters: [
      { slug: 'singularities', number: '10', title: 'Singularities', summary: 'Laurent series, and the three kinds of isolated singularity. Near an essential singularity, every colour comes back at every scale.', theorem: 'Casorati–Weierstrass', emblem: 'exp(1/z) @ 0, 0, 0.6', milestone: 'M2' },
      { slug: 'residues', number: '11', title: 'The residue theorem', summary: 'A contour integral only sees the residues inside. Real integrals and π²/6, by closing the contour.', theorem: 'The residue theorem', emblem: '1/((z^2+1)(z-0.6))', milestone: 'M2' },
      { slug: 'counting-zeros', number: '12', title: 'Counting zeros', summary: 'The argument principle explains the prologue’s colour counting. Rouché’s theorem, and the same idea deciding whether a feedback loop is stable.', theorem: 'The argument principle', emblem: '(z^3-1)/(z-0.3)', milestone: 'M2' },
    ],
  },
  {
    id: 'V',
    title: 'To the Riemann Hypothesis',
    blurb: 'Analytic continuation, the zeta function, and the line on which its zeros lie.',
    chapters: [
      { slug: 'continuation', number: '13', title: 'Analytic continuation', summary: 'A power series knows the whole function. Continuing along chains of discs, a wall that cannot be crossed, and the Gamma function.', theorem: 'Uniqueness of continuation', emblem: 'gamma(z) @ -1.5, 0, 3', milestone: 'M3' },
      { slug: 'zeta', number: '14', title: 'The zeta function', summary: 'ζ(s) = Σ n⁻ˢ, the Euler product, continuation to the whole plane, and the functional equation.', theorem: 'The functional equation', emblem: 'zeta(z) @ -4, 0, 16', milestone: 'M3' },
      { slug: 'riemann-hypothesis', number: '15', title: 'The Riemann Hypothesis', summary: 'The zeros on the critical line, why they control the primes, and the statement Riemann made in 1859.', theorem: 'The Riemann Hypothesis', emblem: 'zeta(z) @ 0.5, 17, 6', milestone: 'M3' },
    ],
  },
];

export const APPENDICES: OutlineEntry[] = [
  { slug: 'tools', number: 'A', title: 'Tools', summary: 'Uniform convergence, Green’s theorem, and the function language used in every figure.', milestone: 'M3' },
  { slug: 'reference', number: 'B', title: 'Glossary and bibliography', summary: 'Every term defined in the course and every source cited.', milestone: 'M3' },
];
