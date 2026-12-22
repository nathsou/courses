/**
 * The courses that can be exported as EPUB. `chapters` says where the reading order comes from:
 * the site's own sidebar, so a new chapter needs no change here.
 */
const svelte = { ready: '.term-layer', root: 'article.article', start: '/', sidebar: 'nav.sidebar' };

export const COURSES = {
  astrophysics: {
    title: 'The Cosmos, Computed',
    subtitle: 'An astrophysics course',
    subject: 'Astrophysics',
    base: '/astrophysics',
    ready: 'article.article',
    root: 'article.article',
    start: '/astrophysics/ch/scales/',
    sidebar: 'nav.sidebar',
  },
  'formal-verification': {
    ...svelte,
    title: 'For All Inputs',
    subtitle: 'Formal verification, from SAT solvers to verified systems',
    subject: 'Formal verification',
    start: '/chapters/for-all-inputs/',
    settle: 3500, // the workbenches verify their programs when the page opens
  },
  'complex-analysis': {
    ...svelte,
    title: 'Complex Analysis',
    subtitle: 'A short, visual introduction',
    subject: 'Complex analysis',
    start: '/chapters/colours/',
  },
  primes: {
    ...svelte,
    title: 'The Prime Staircase',
    subtitle: 'From the sieve to the Riemann Hypothesis',
    subject: 'Number theory',
    start: '/chapters/staircase/',
  },
  'compiler-backends': {
    title: 'SSA to Silicon',
    subtitle: 'How a compiler backend works',
    subject: 'Compilers',
    ready: '.main .article h1, .main h1',
    root: '.main',
    start: '/#/ch/intro',
    width: 1300,
    sidebar: '.toc',
  },
};
