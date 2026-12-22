# Ebooks

Turns the built courses into EPUB files for an e-reader such as a Kindle Scribe.

```sh
npm ci --prefix courses/primes
npm run build --prefix courses/primes
node scripts/ebooks/build.mjs primes      # → dist/ebooks/primes.epub
```

Without a name it exports every course listed in `courses.mjs`: astrophysics, formal-verification, complex-analysis, primes and compiler-backends. `--chapter <text>` exports only the chapters whose address contains the text, which is handy while working on the scripts. The root `npm run build` empties `dist/`, ebooks included.

It needs [Playwright](https://playwright.dev) and its Chromium (at the root: `npm install --no-save playwright && npx playwright install chromium`).

## What becomes of a page

The script opens each chapter in Chromium, in the order of the site's sidebar, and rewrites it as plain XHTML.

- **Text** is kept whole: hidden proofs, solutions, hints and all levels of explanation included. Definitions that appear only when hovering over a symbol are not.
- **Quizzes and exercises** print their options; the answers, with the comment on each option, are at the end of the chapter and linked both ways.
- **Formulas** become text where italics and simple sub- and superscripts are enough, and small greyscale images sized in `em` otherwise, so they follow the reader's font size. Long inline formulas may break across lines.
- **Interactive figures** become one still picture of their initial state (after pressing *Run*, where there is such a button). WebGPU simulations are drawn in software in a second pass. A figure that comes out blank, or is too heavy to draw without a graphics card, is left out with a warning; its caption stays.

## Files

| File | Role |
| --- | --- |
| `courses.mjs` | the courses, their titles and where their pages keep things |
| `build.mjs` | visits the chapters, takes the pictures, links and packs the book |
| `extract.js` | runs in the page: the table of elements and what each becomes |
| `math.mjs` | draws the formulas |
| `server.mjs`, `files.mjs` | static server; ZIP and PNG writers |
| `style.css` | the book's stylesheet |

To add a course, add an entry to `courses.mjs`, export it, and look for its own components in the result: anything `extract.js` does not know is kept as text.

Expect a minute or two per course, and about seven for astrophysics, whose simulations are the slow part.

Check a book with [EPUBCheck](https://www.w3.org/publishing/epubcheck/). Amazon's *Send to Kindle* accepts the file as it is.
