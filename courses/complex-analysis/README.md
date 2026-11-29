# Complex Analysis

*A short, visual introduction, from the square root of −1 to the Riemann Hypothesis.* Sixteen chapters: complex
numbers, phase portraits, holomorphic and conformal maps, power series, contour integrals and Cauchy's theorem,
residues and the argument principle, analytic continuation, the zeta function and the Riemann Hypothesis.

- Plan and decisions: [docs/PLAN.md](docs/PLAN.md)
- Chapters: `content/chapters/<nn>-<slug>/index.md`

```sh
npm ci
npm test                                                    # library and content tests
npm run check                                               # svelte-check
NODE_OPTIONS=--experimental-strip-types npm run build       # static site in dist/
```
