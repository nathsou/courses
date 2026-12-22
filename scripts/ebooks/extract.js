/**
 * Runs inside the built course's pages (injected by build.mjs).
 *   prepare(answers)  opens everything a reader would have to click: proofs, hints, solutions, explanations
 *   figures()         marks the interactive figures that make a useful still picture
 *   extract()         turns the page into plain XHTML, with placeholders for formulas and pictures
 */
window.ebook = (() => {
  const tick = (ms = 0) => new Promise((r) => (ms ? setTimeout(r, ms) : requestAnimationFrame(() => setTimeout(r))));
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const text = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const esc = (s) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // ---------------------------------------------------------------- prepare

  /** answers: the expected answers of the page's typed-answer exercises, in order (they are not in the page). */
  async function prepare(answers, snippets = []) {
    sources = new Map(snippets.map((c) => [squash(c), dedent(c)]));
    const problems = [];
    // Depth 3 shows every inline aside of the astrophysics course; the three-level texts are all taken below.
    document.querySelector('.depth-seg [data-depth="3"]')?.click();
    $$('details:not(.badge)').forEach((d) => (d.open = true));
    await tick(200);
    // Try every option of every question: each has its own explanation.
    for (const q of $$('fieldset.quiz')) {
      const check = $$('.quiz-actions button', q).find((b) => /^Check/.test(text(b)));
      for (const o of $$('.opt', q)) {
        o.querySelector('input').click();
        await tick();
        check.click();
        await tick();
        o.dataset.right = o.classList.contains('right') ? '1' : '';
        o.why = q.querySelector('.feedback')?.cloneNode(true);
        o.why?.querySelector('strong')?.remove();
      }
    }
    $$('.box.predict .reveal').forEach((r) => (r.style.display = 'block'));
    $$('.gallery details, .tree details').forEach((d) => (d.open = true));

    const numeric = $$('.exercise').filter((e) => e.querySelector('form:not(.f) input'));
    if (numeric.length !== answers.length) problems.push(`${numeric.length} typed-answer exercises on the page, ${answers.length} in the source`);
    numeric.forEach((e, i) => {
      const input = e.querySelector('form input');
      input.value = answers[i] ?? '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      e.dataset.answer = answers[i] ?? '';
    });
    await tick();
    numeric.forEach((e) => e.querySelector('form').requestSubmit());
    for (const e of $$('.exercise')) {
      const button = (re) => $$('button', e).find((b) => re.test(text(b)) && !b.disabled);
      for (let b, i = 0; i < 12 && (b = button(/^(Hint|Another hint)/)); i++) { b.click(); await tick(); }
      button(/^(Show (a|the reference|the) solution|Compare with a model)/)?.click();
      await tick();
      // "Find the faulty line": try the lines until the explanation appears.
      if (e.querySelector('ol.lines button, ol.code button')) {
        for (const line of $$('ol.lines button, ol.code button', e)) {
          line.click();
          await tick();
          if (e.querySelector('.why, .verdict.right')) break;
        }
      }
    }
    await tick(300);
    for (const e of numeric) if (!e.querySelector('.explain') && !e.querySelector('.ok, [data-ok="true"]')) problems.push(`answer “${e.dataset.answer}” not accepted: ${text(e.querySelector('.title'))}`);

    // Proofs at several levels of detail: collect every level, then lay them out one after the other.
    const zooms = $$('section.zoom').map((z) => ({ z, tabs: $$('.levels button[role=tab]', z), levels: [] }));
    for (const { z, tabs, levels } of zooms) {
      for (const tab of tabs) {
        tab.click();
        await tick();
        const level = z.querySelector('.body .level')?.cloneNode(true);
        if (level) { level.dataset.name = text(tab); level.style.opacity = 1; levels.push(level); }
      }
      if (levels.length !== tabs.length) problems.push('a proof level is missing');
    }
    for (const { z, levels } of zooms) z.querySelector('.body').replaceChildren(...levels);

    // The compiler course prints listings light on dark; paper wants the opposite.
    $$('.inv').forEach((e) => e.classList.remove('inv'));
    return problems;
  }

  // ---------------------------------------------------------------- figures

  const codeOf = (el) => {
    const cm = el.querySelector('.cm-content');
    if (cm) return cm.cmTile?.view?.state.doc.toString() ?? $$('.cm-line', cm).map((l) => l.textContent).join('\n');
    return el.querySelector('textarea')?.value ?? '';
  };
  /** MDX strips the indentation of code passed to a component; take it back from the source where the text matches. */
  let sources = new Map();
  const squash = (s) => s.replace(/\s+/g, '');
  const dedent = (s) => { const pad = Math.min(...s.split('\n').filter((l) => l.trim()).map((l) => /^ */.exec(l)[0].length)); return s.split('\n').map((l) => l.slice(pad)).join('\n').replace(/^\n+/, ''); };
  const indented = (code) => sources.get(squash(code)) ?? code;
  const listing = (el) => $$('.ln', el).map((l) => (l.querySelector('.txt') ?? l).textContent.replace(/\u00a0/g, ' ').trimEnd()).join('\n');
  const isSnippet = (f) => f.matches('figure.figure') && $$('.code', f).length === 1 && $$('.ln', f).length > 0 && !f.querySelector('svg, table, select, input, .seg, .icon-btn');
  /** A widget that is really a page of prose (the map of open problems): keep it as text. */
  const isText = (b) => !$$('svg, canvas', b).some(big) && !b.querySelector('table') && $$('p', b).filter((p) => text(p).length > 25).length > 7;
  const big = (el) => { const r = el.getBoundingClientRect(); return r.width > 150 && r.height > 70; };

  /** Elements to photograph, marked with data-still. */
  function figures() {
    let n = 0;
    const mark = (el) => { if (el && big(el) && !el.closest('[data-still]')) el.dataset.still = n++; };
    // Panels that stick to the window would cover the pictures.
    $$('body *').forEach((e) => { const p = getComputedStyle(e).position; if (p === 'fixed' || (p === 'sticky' && !e.closest('table'))) e.style.visibility = 'hidden'; });
    $$('.sim-host').forEach((h) => mark(h));
    $$('figure.widget').forEach((f) => { const b = f.querySelector(':scope > .body'); if (b && !isText(b)) mark(b); });
    $$('.term-layer figure:not(.widget, .code-block, .equation, .figure, .plate, figure figure)').forEach((f) => {
      const code = codeOf(f), pictures = $$('svg, canvas', f).filter(big);
      if (!code) mark(f);
      else pictures.forEach(mark);
    });
    $$('figure.figure').forEach((f) => { if (f.closest('.main') && !isSnippet(f)) mark(f.querySelector('.figure-body')); });
    $$('.article svg').filter((s) => big(s) && !s.closest('figure, header, .katex, [data-still]')).forEach(mark);
    // Show the whole of a scrolling pane, within reason.
    $$('[data-still], [data-still] *').forEach((e) => {
      const o = getComputedStyle(e).overflowY;
      if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 4 && e.scrollHeight < 760) { e.style.maxHeight = 'none'; e.style.height = 'auto'; }
    });
    return n;
  }

  // ---------------------------------------------------------------- formulas

  const PLAIN = /^[A-Za-z0-9\u0391-\u03c9ϕϵϑ+\-−=<>≤≥()[\]{},.|/:;!→∈∞≈·×⋅′∣∼%∂∧∨¬∀∃⇒⇔↦∪∩⊆\u00a0\u200b ]*$/;
  const ROLES = /^(mord|mathnormal|mathrm|textrm|text|mtight|mbin|mrel|mopen|mclose|mpunct|mspace|mop|strut|sizing|reset-size\d+|size[36]|msupsub|vlist-t2?|vlist-r|vlist|vlist-s|pstrut|enclosing|has-tip|nobreak|allowbreak)$/;

  /** KaTeX 0.18 prefixed some of its class names (`base` became `katex-base`). */
  const bare = (c) => c.replace(/^katex-/, '');
  const has = (el, c) => [...el.classList].some((x) => bare(x) === c);

  /** HTML for a formula fragment that needs no two-dimensional layout, or null. */
  function simple(el, last) {
    let out = '', ok = true;
    const walk = (node, italic) => {
      if (!ok) return;
      if (node.nodeType === 3) {
        const t = node.data.replace(/\u200b/g, '');
        if (!PLAIN.test(t)) ok = false;
        else if (t) out += italic && /\p{L}/u.test(t) ? `<i>${esc(t)}</i>` : esc(t);
        return;
      }
      if (node.nodeType !== 1) return;
      const cls = [...node.classList].map(bare);
      if (cls.some((c) => !ROLES.test(c)) || node.tagName !== 'SPAN') return void (ok = false);
      if (cls.includes('strut') || cls.includes('pstrut') || cls.includes('vlist-s')) return;
      if (cls.includes('mspace')) {
        const w = parseFloat(node.style.marginRight || 0);
        if (w < 0) ok = false;
        else if (w > 0.12) out += '\u00a0';
        return;
      }
      if (cls.includes('msupsub')) {
        const parts = [...(node.querySelector('.vlist')?.children ?? [])];
        if (parts.length !== 1 || node.querySelector('.msupsub')) return void (ok = false);
        const tag = node.querySelector('.vlist-t2') ? 'sub' : 'sup';
        const before = out;
        out = '';
        [...parts[0].childNodes].forEach((c) => walk(c, italic));
        out = `${before}<${tag}>${out}</${tag}>`;
        return;
      }
      if (/top|position|height/.test(node.getAttribute('style') ?? '')) return void (ok = false);
      node.childNodes.forEach((c) => walk(c, italic || cls.includes('mathnormal')));
    };
    el.childNodes.forEach((c) => walk(c, false));
    if (!ok) return null;
    if (!last) out = out.replace(/\u00a0+$/, ' ');
    return out.length > 160 ? null : out;
  }

  let formulas; // placeholder number → KaTeX's HTML
  const clean = (el) => {
    const c = el.cloneNode(true);
    for (const e of [c, ...c.querySelectorAll('*')]) {
      for (const a of [...e.attributes]) if (!/^(class|style|d|viewBox|width|height|preserveAspectRatio|xmlns|x1|x2|y1|y2|stroke-width|fill|stroke)$/.test(a.name)) e.removeAttribute(a.name);
      e.classList?.remove('has-tip');
    }
    return c.outerHTML;
  };
  const picture = (html, alt, block) => {
    formulas.push(html);
    return `<img class="m" data-m="${formulas.length - 1}"${block ? ' data-block="1"' : ''} alt="${esc(alt)}"/>`;
  };
  const tex = (el) => el.querySelector('annotation')?.textContent.trim().replace(/\\(term|htmlData)\{[^{}]*\}/g, '') ?? '';

  function inlineMath(el) {
    const html = el.querySelector('.katex-html');
    if (!html) return esc(text(el));
    const bases = [...html.children];
    let alt = tex(el);
    return bases.map((b, i) => {
      if (has(b, 'newline')) return ' ';
      if (!has(b, 'base')) throw new Error(`unexpected KaTeX output: ${b.className}`);
      const s = simple(b, i === bases.length - 1);
      if (s !== null) return s.trim() ? `<span class="mx">${s}</span>` : ' ';
      const img = picture(`<span class="katex"><span class="katex-html">${clean(b)}</span></span>`, alt, false);
      alt = '';
      return img;
    }).join('');
  }
  const displayMath = (el) => block(`<div class="eq">${picture(`<span class="katex-display"><span class="katex">${clean(el.querySelector('.katex-html'))}</span></span>`, tex(el), true)}</div>`);

  // ---------------------------------------------------------------- XHTML

  let answers, images;
  /** Block content is wrapped in \u0001…\u0002 so that an enclosing paragraph can be split around it. */
  const block = (html) => `\u0001${html.replace(/[\u0001\u0002]/g, '')}\u0002`;
  const flat = (html) => html.replace(/[\u0001\u0002]/g, '');
  const paragraphs = (html, cls = '', id = '') =>
    html.split(/(\u0001[^\u0002]*\u0002)/).map((part) => {
      if (part.startsWith('\u0001')) return flat(part);
      if (!part.trim()) return '';
      const p = `<p${cls ? ` class="${cls}"` : ''}${id}>${part.trim()}</p>`;
      id = '';
      return p;
    }).join('');
  const kids = (el) => [...(el?.childNodes ?? [])].map(conv).join('');
  /** Children of an element that may hold bare text (prompts, quiz questions) as well-formed blocks. */
  const body = (el) => {
    let out = '', run = '';
    const end = () => { out += paragraphs(run); run = ''; };
    for (const c of el?.childNodes ?? []) {
      const h = conv(c);
      if (h.startsWith('\u0001')) { end(); out += flat(h); } else run += h;
    }
    end();
    return out;
  };
  const label = (...parts) => `<p class="label">${parts.filter(Boolean).join(' · ')}</p>`;
  const box = (head, content, cls = '') => block(`<div class="box${cls ? ` ${cls}` : ''}">${head}${content}</div>`);
  const pre = (code) => `<pre><code>${esc(code.replace(/\s+$/, ''))}</code></pre>`;
  /** Inline content of an element, for headings, labels and captions. */
  const title = (el) => (el ? flat(kids(el)).replace(/<\/?(p|div)\b[^>]*>/g, ' ').trim() : '');

  /** The compiler course writes captions with Markdown backticks but shows them as they are. */
  const caption = (e) => title(e.querySelector('figcaption')).replace(/`([^`<]+)`/g, '<code>$1</code>');

  function still(el, caption = '') {
    if (!el?.dataset?.still) return '';
    return `<img data-still="${el.dataset.still}" alt="${esc(caption)}"/>`;
  }
  /** A figure of the web version: its title, its code, its picture and its caption. */
  function figure({ kind, name, lead, code, stills = [], extra = '', caption }) {
    const pics = stills.map((s) => still(s, name)).join('');
    const head = kind || name ? label(kind, name) : '';
    const lines = code ? code.split('\n').length : 0;
    return block(`<figure class="${lines > 12 ? 'long' : code ? 'code' : 'pic'}">${head}${lead ? `<p class="cap">${lead}</p>` : ''}${code ? pre(code) : ''}${pics}${extra}${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`);
  }
  const verdicts = (f) => {
    const seen = $$('details.badge', f).map((b) => [text(b.querySelector('.title')), text(b.querySelector('.subject')), text(b.querySelector('.how'))].filter(Boolean)).filter((v) => v.length > 1);
    return seen.length ? `<ul class="note">${seen.map(([t, s, h]) => `<li><b>${esc(t)}</b>: ${esc(s)}${h ? ` (${esc(h)})` : ''}</li>`).join('')}</ul>` : '';
  };

  function answer(head, html) {
    const n = answers.length + 1;
    answers.push(`<div class="ans" id="answer-${n}"><p class="label"><a href="#question-${n}">${head}</a></p>${html}</div>`);
    return { id: ` id="question-${n}"`, link: `<p class="note"><a href="#answer-${n}">Answer ${n}</a></p>` };
  }

  const HANDLERS = [
    // Interface, not text.
    ['script, style, template, nav, input, select, textarea, .tip, .sr, .status, .lvl-pill, .lvl-hide, .search, .stamp, .actions, .reset, .chapter-nav, .depth, .mobile-bar, .skip-link, .sn-ref, .theme-toggle, .anchor, link, meta', () => ''],
    ['button.term, button.gloss', (e) => kids(e)],
    ['button', () => ''],
    ['svg', (e) => (e.dataset.still ? block(`<figure>${still(e)}</figure>`) : '')],
    ['canvas', () => ''],

    ['.katex-display', (e) => displayMath(e)],
    ['.katex', (e) => (e.querySelector('math[display=block]') && !e.closest('.katex-display') ? displayMath(e) : inlineMath(e))],
    ['figure.equation', (e) => block(`${flat(kids(e.querySelector('.row .body')))}${e.querySelector('figcaption') ? `<p class="cap">${title(e.querySelector('figcaption'))}</p>` : ''}`)],

    // Chapter headings.
    ['header.chapter-head', (e) => block(
      `<p class="eyebrow">${title(e.querySelector('.eyebrow, .kicker'))}</p><h1>${title(e.querySelector('h1'))}</h1>${paragraphs(kids(e.querySelector('.summary, .lede')), 'lede')}`)],
    ['.main .kicker', (e) => block(`<p class="eyebrow">${title(e)}</p>`)],
    ['p.lede', (e) => block(paragraphs(kids(e), 'lede'))],

    // Statements, proofs and boxes.
    ['.thm', (e) => box(`<p class="label">${title(e.querySelector('.head'))}</p>`, body(e.querySelector('.body')))],
    ['.proof', (e) => block(`<div class="proof">${`<p class="label">${title(e.querySelector('.head'))}</p>`}${body(e.querySelector('.body'))}<p class="qed">∎</p></div>`)],
    ['section.zoom', (e) => {
      const levels = $$('.level', e.querySelector('.body')).filter((l) => l.dataset.name);
      return block(levels.map((l, i) => `<div class="proof">${label(i ? '' : title(e.querySelector('header .title')), esc(l.dataset.name))}${body(l)}</div>`).join(''));
    }],
    ['aside.callout', (e) => box(label(title(e.querySelector('header .label')), title(e.querySelector('header .title'))), body(e.querySelector('.body')), e.dataset.kind === 'key' ? 'key' : '')],
    ['div.callout', (e) => { const t = e.querySelector('.callout-title'); const h = t ? label(title(t)) : ''; t?.remove(); return box(h, body(e), e.classList.contains('key') ? 'key' : ''); }],
    ['aside.aside', (e) => { const t = e.querySelector('.aside-kind'); const h = t ? label(title(t)) : ''; t?.remove(); return box(h, body(e), 'note'); }],
    ['.sidenote', (e) => ` <span class="note">[${flat(kids(e)).trim()}]</span>`],
    ['section.history', (e) => {
      const year = text(e.querySelector('.year')), who = text(e.querySelector('.people'));
      const h = label('History', year, title(e.querySelector('h4')));
      const people = who ? `<p class="note">${esc(who)}</p>` : '';
      const front = e.querySelector('.hook');
      const img = e.querySelector('.plate img');
      return front ? box(h, people + body(front) + (img ? flat(conv(img)) : '') + body(e.querySelector('.story')) + (e.querySelector('.back .source') ? `<p class="note">${title(e.querySelector('.back .source'))}</p>` : ''))
        : box(h, people + [...e.querySelector('.content').children].filter((c) => !c.matches('h4, .people')).map((c) => flat(conv(c))).join(''));
    }],
    ['aside.bridge', (e) => { const name = text(e.querySelector('.title')).replace(/\s*→$/, ''); return box(label(title(e.querySelector('.kicker')), title(e.querySelector('.kicker')).endsWith(name) ? '' : esc(name)), body(e.querySelector('.body')), 'note'); }],
    ['aside.bio', (e) => box(label(title(e.querySelector('.who .name')), title(e.querySelector('.who .life')), title(e.querySelector('.place'))), body(e.querySelector('.body')))],
    ['aside.exhibit', (e) => box(label('Bug museum', title(e.querySelector('.year')), title(e.querySelector('h3'))), body(e.querySelector('.summary')) + `<p class="note">${$$('.meta > span', e).map((s) => flat(kids(s)).trim()).join('. ')}</p>`)],
    ['.box.history', (e) => {
      const year = text(e.querySelector('.history-year'));
      return box(label('History', year, title(e.querySelector('.history-title'))), [...e.children].filter((c) => !c.matches('.box-label, .history-title')).map((c) => flat(conv(c))).join(''));
    }],
    ['.box.predict', (e) => {
      const choices = $$('.choices button', e), q = e.querySelector('p'), right = +e.dataset.answer;
      const a = answer(`Answer ${answers.length + 1}`, `<p><b>${String.fromCharCode(65 + right)}.</b> ${title(choices[right])}</p>${body(e.querySelector('.reveal'))}`);
      return block(`<div class="box"${a.id}>${label('Predict first')}${paragraphs(kids(q))}<ol type="A">${choices.map((c) => `<li>${title(c)}</li>`).join('')}</ol>${a.link}</div>`);
    }],
    ['.box', (e) => {
      const l = e.querySelector('.box-label');
      return box(label(title(l).replace(/^[^\p{L}\p{N}<]+/u, '')), [...e.childNodes].filter((c) => c !== l).map((c) => flat(conv(c))).join(''), e.classList.contains('keyeq') ? 'key' : '');
    }],
    ['.where', (e) => block(paragraphs(kids(e), 'note'))],

    // Astrophysics: one explanation at up to three levels of mathematics.
    ['.tiers', (e) => block($$(':scope > .tier', e).map((t) => {
      const tag = t.querySelector('.tier-tag');
      return `<div class="tier">${label(esc(['', 'Intuitive', 'High-school math', 'Engineering math'][+t.dataset.tier]))}${[...t.childNodes].filter((c) => c !== tag).map((c) => flat(conv(c))).join('')}</div>`;
    }).join(''))],
    ['span.lvl', (e) => (+e.dataset.max >= 3 ? kids(e) : '')],
    ['div.lvl', (e) => {
      const t = +e.dataset.max === 1 ? 'Intuitive' : text(e.querySelector('.lvl-tag')).replace(/^(∫|x²)/, '').replace(/Hide$/, '').trim();
      return block(`${t ? label(esc(t)) : ''}${body(e.querySelector('.lvl-body'))}`);
    }],
    ['details.hood', (e) => box(label('Under the hood', title(e.querySelector('summary b'))), body(e.querySelector('.hood-body')), 'note')],

    // Questions; the answers go to the end of the chapter.
    ['fieldset.quiz', (e) => {
      const opts = $$('.opt', e).map((o, i) => ({ o, letter: String.fromCharCode(65 + i), right: !!o.dataset.right, why: o.why ? body(o.why) : '' }));
      const reason = ({ letter, right, why }) => (right || why ? (why.startsWith('<p>') ? why : `<p>${why}</p>`).replace('<p>', right ? `<p><b>${letter} is right.</b> ` : `<p>${letter}: `) : '');
      const a = answer(`Answer ${answers.length + 1}`, [...opts.filter((x) => x.right), ...opts.filter((x) => !x.right)].map(reason).join(''));
      return block(`<div class="box"${a.id}>${label(title(e.querySelector('legend')).trim())}${body(e.querySelector('.q'))}<ol type="A">${opts.map(({ o }) => `<li>${flat(kids(o.querySelector('.text')))}</li>`).join('')}</ol>${a.link}</div>`);
    }],
    ['section.exercise', (e) => {
      const kind = title(e.querySelector('header .kind')).trim().replace(/^./, (c) => c.toUpperCase()), name = title(e.querySelector('header .title'));
      const editors = $$('.cm-editor', e), code = codeOf(e);
      const lines = $$('ol.lines button .t, ul.pool .line, ol.docket .rule', e).map((l) => `<li>${flat(kids(l))}</li>`).join('');
      const program = $$('ol.code button code', e).map((c) => c.textContent).join('\n');
      const blanks = [...(e.querySelector('.body')?.children ?? [])].find((c) => c.matches('.text'));
      blanks?.querySelectorAll('input, select').forEach((i) => i.replaceWith('______'));
      const rubric = $$('.rubric label span', e).map((s) => `<li>${flat(kids(s))}</li>`).join('');
      const hints = $$('.hint-list li', e).map((h) => `<li>${flat(kids(h))}</li>`).join('');
      const worked = editors.length > 1 ? pre(editors.at(-1).querySelector('.cm-content').cmTile.view.state.doc.toString()) : '';
      const reply = [
        hints && `<p><i>Hints</i></p><ol>${hints}</ol>`,
        e.dataset.answer && !e.querySelector('.help > .solution') && `<p><b>${esc(e.dataset.answer)}</b>${e.querySelector('.unit') ? ` ${title(e.querySelector('.unit'))}` : ''}</p>`,
        body(e.querySelector('.explain, .why, .verdict.right')),
        rubric && `<p><i>Check your proof</i></p><ul>${rubric}</ul>`,
        body(e.querySelector('.help > .solution, .sol')),
        worked,
      ].filter(Boolean).join('');
      const a = reply ? answer(`Answer ${answers.length + 1} · ${name || kind}`, reply) : { id: '', link: '' };
      const target = e.querySelector('.bar .target, .props');
      return block(`<div class="box"${a.id}>${label(kind, name)}${body(e.querySelector('.prompt'))}${lines ? `<ol>${lines}</ol>` : ''}${blanks ? body(blanks) : ''}${program ? pre(program) : code.trim() ? pre(code) : ''}${target ? `<p>${title(target)}</p>` : ''}${a.link}</div>`);
    }],
    ['details.coding-choice', (e) => kids(e.querySelector('.exercise')?.parentElement === e ? { childNodes: [e.querySelector('.exercise')] } : e)],

    // Figures.
    ['figure.sim', (e) => figure({ stills: [e.querySelector('.sim-host')], caption: title(e.querySelector('figcaption')) })],
    ['figure.widget', (e) => figure({ kind: '', name: title(e.querySelector('h4')), lead: title(e.querySelector('.sub')), stills: [e.querySelector(':scope > .body')], extra: e.querySelector(':scope > .body')?.dataset.still ? '' : body(e.querySelector(':scope > .body')), caption: title(e.querySelector(':scope > figcaption')) })],
    ['figure.photo', (e) => {
      const img = e.querySelector('img');
      return block(`<figure>${flat(conv(img))}<figcaption>${title(e.querySelector('.photo-caption'))} <span class="credit">${title(e.querySelector('.photo-credit'))}</span></figcaption></figure>`);
    }],
    ['figure.portrait', (e) => block(`<figure class="portrait">${flat(conv(e.querySelector('img')))}<figcaption><b>${title(e.querySelector('b'))}</b> ${title(e.querySelector('.portrait-years'))}${e.querySelector('.portrait-note') ? `. ${title(e.querySelector('.portrait-note'))}` : ''} <span class="credit">${title(e.querySelector('.portrait-credit'))}</span></figcaption></figure>`)],
    ['figure.code-block', (e) => figure({ code: e.querySelector('pre').textContent, caption: title(e.querySelector('figcaption')) })],
    ['figure.figure', (e) => (isSnippet(e)
      ? figure({ name: title(e.querySelector('.figure-head .title')), code: indented(listing(e)), caption: caption(e) })
      : figure({ stills: [e.querySelector('[data-still]')], caption: caption(e) }))],
    ['.term-layer figure', (e) => {
      const caption = title(e.querySelector(':scope > figcaption'));
      if (e.dataset.still) { const c = e.querySelector(':scope > figcaption'); return figure({ stills: [e], caption: c ? caption : '' }); }
      return figure({ name: title(e.querySelector(':scope > header .title, :scope > .title, :scope > h4, :scope > .name')), code: codeOf(e), stills: $$('[data-still]', e), extra: verdicts(e), caption });
    }],
    // The drawing of the family tree is far wider than a page; its table says the same.
    ['.tree', (e) => block(`${flat(kids(e.querySelector('details.table table')?.parentElement))}`)],

    // Reference lists.
    ['.timeline', (e) => block($$('li', e).map((l) => `<p><b>${title(l.querySelector('.year'))}</b> · <b>${title(l.querySelector('.title'))}</b>${l.querySelector('.people, .sub') ? ` <span class="note">${title(l.querySelector('.people, .sub'))}</span>` : ''}<br/>${title(l.querySelector('.text'))}</p>`).join(''))],
    ['pre', (e) => block(pre(e.textContent))],
    ['summary', (e) => block(`<p class="label">${title(e)}</p>`)],
    ['del', (e) => `~${kids(e)}~`], // "~1 km … ~300 km": tildes that Markdown took for strikethrough
    ['a', (e) => {
      const href = e.getAttribute('href'), inner = kids(e);
      if (!href || inner.includes('\u0001')) return inner;
      return `<a href="${esc(new URL(href, location.href).href)}">${inner}</a>`;
    }],
    ['img', (e) => { images.push(e.src); return `<img data-src="${images.length - 1}" alt="${esc(e.alt ?? '')}"/>`; }],
    ['table', (e) => block(`<table${idOf(e)}>${$$('tr', e).filter((r) => r.closest('table') === e).map((r) => `<tr>${[...r.children].map((c) => `<${c.localName}${c.colSpan > 1 ? ` colspan="${c.colSpan}"` : ''}>${flat(kids(c))}</${c.localName}>`).join('')}</tr>`).join('')}</table>`)],
    ['p', (e) => block(paragraphs(kids(e), '', idOf(e)))],
    ['h1, h2, h3, h4, h5, h6', (e) => block(`<${e.localName}${idOf(e)}>${flat(kids(e)).trim()}</${e.localName}>`)],
    ['ul, ol', (e) => block(`<${e.localName}${e.start > 1 ? ` start="${e.start}"` : ''}>${[...e.children].filter((c) => c.localName === 'li').map((l) => `<li${idOf(l)}>${flat(kids(l)).trim()}</li>`).join('')}</${e.localName}>`)],
    ['dl', (e) => block(`<dl>${$$('dt, dd', e).map((d) => `<${d.localName}${idOf(d)}>${flat(kids(d)).trim()}</${d.localName}>`).join('')}</dl>`)],
    ['blockquote', (e) => block(`<blockquote>${body(e)}</blockquote>`)],
    ['br', () => '<br/>'],
    ['.cite', (e) => ` ${kids(e)}`], // the site sets the gap with a margin
    ['strong, b, em, i, code, sub, sup, kbd', (e) => {
      const tag = { strong: 'b', em: 'i', kbd: 'code' }[e.localName] ?? e.localName, inner = kids(e);
      return inner ? `<${tag}>${inner}</${tag}>` : '';
    }],
    ['div, section, article, main, aside, header, footer, details, fieldset, figure, figcaption, form', (e) => { const b = body(e), id = idOf(e); return b ? block(id ? `<div${id}>${b}</div>` : b) : ''; }],
  ];
  const seen = new Set();
  function idOf(e) {
    if (!e.id || seen.has(e.id) || /\s/.test(e.id)) return '';
    seen.add(e.id);
    return ` id="${esc(e.id)}"`;
  }

  function conv(node) {
    if (node.nodeType === 3) return esc(node.data.replace(/[\u0001\u0002]/g, ''));
    if (node.nodeType !== 1) return '';
    for (const [sel, fn] of HANDLERS) if (node.matches(sel)) return fn(node);
    return kids(node);
  }

  function extract(selector) {
    formulas = []; answers = []; images = []; seen.clear();
    let html = body(document.querySelector(selector));
    if (answers.length) html += `<h2 id="answers">Answers</h2>${answers.join('')}`;
    // Keep punctuation on the same line as the formula it follows (or precedes).
    html = html.replace(/([(\[“‘]?)(<img class="m"(?![^>]*data-block)[^>]*\/>)([\p{P}\p{L}\p{N}]{1,14})?/gu, (all, a, img, b) => (a || b ? `<span class="nb">${a}${img}${b ?? ''}</span>` : img));
    return { html, formulas, images, title: text(document.querySelector(`${selector} h1`)) };
  }

  /** Start a figure that waits for a button before it has anything to show. */
  async function run(i) {
    const e = document.querySelector(`[data-still="${i}"]`), f = e.closest('figure') ?? e;
    let button;
    if (f.matches('.widget')) {
      if (/^(Press|Pick|Choose)/.test(text(e))) button = $$('button', f).find((b) => b.matches('.primary') || /^(Start|Run|Count|Factor|Generate|Next|Search)/.test(text(b)));
    } else if (f.closest('.term-layer')) {
      button = $$('button', f).find((b) => /^(Generate the plot|Run the benchmarks|Build the BDDs|Run|Explore all|Solve with proof|To the end|All the way)$/.test(text(b)));
    }
    if (!button || button.disabled) return false;
    button.click();
    return true;
  }

  return { prepare, figures, run, extract };
})();
