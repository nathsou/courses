/**
 * The `cx` expression language: what readers type into every figure.
 *
 *   (z^2 - 1)/(z - i)^2     exp(1/z)     sum(n, 1, 20, n^-z)     2z(z - 1)
 *
 * Numbers, `i`, `pi`, `e`, the variable (`z`, or `s` for zeta pages), named parameters bound by the host
 * widget, + − × ÷ ^ (right-associative), implicit multiplication, and the functions in FUNCTIONS.
 * `sum` and `prod` take a bound variable and integer bounds.
 */

export type Node =
  | { kind: 'num'; re: number; im: number }
  | { kind: 'var'; name: string }
  | { kind: 'neg'; arg: Node }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/' | '^'; a: Node; b: Node }
  | { kind: 'call'; fn: string; args: Node[] }
  | { kind: 'loop'; op: 'sum' | 'prod'; index: string; from: number; to: number; body: Node };

/** Functions and their arity. */
export const FUNCTIONS: Record<string, number> = {
  exp: 1,
  log: 1,
  sqrt: 1,
  sin: 1,
  cos: 1,
  tan: 1,
  sinh: 1,
  cosh: 1,
  tanh: 1,
  conj: 1,
  re: 1,
  im: 1,
  abs: 1,
  arg: 1,
  gamma: 1,
  zeta: 1,
  eta: 1,
  xi: 1,
};

export const CONSTANTS: Record<string, [number, number]> = {
  i: [0, 1],
  pi: [Math.PI, 0],
  π: [Math.PI, 0],
  e: [Math.E, 0],
};

export class CxError extends Error {
  constructor(
    message: string,
    public at: number,
  ) {
    super(message);
  }
}

type Tok = { t: 'num' | 'id' | 'op' | '(' | ')' | ','; v: string; at: number };

function lex(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(i));
      if (!m) throw new CxError(`Unexpected “${ch}”`, i);
      out.push({ t: 'num', v: m[0], at: i });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-zπ_]/.test(ch)) {
      const m = /^[A-Za-zπ_][A-Za-z0-9_]*/.exec(src.slice(i))!;
      out.push({ t: 'id', v: m[0], at: i });
      i += m[0].length;
      continue;
    }
    if ('+-*/^×÷−·'.includes(ch)) {
      const v = ch === '×' || ch === '·' ? '*' : ch === '÷' ? '/' : ch === '−' ? '-' : ch;
      out.push({ t: 'op', v, at: i++ });
      continue;
    }
    if (ch === '(' || ch === '[') {
      out.push({ t: '(', v: '(', at: i++ });
      continue;
    }
    if (ch === ')' || ch === ']') {
      out.push({ t: ')', v: ')', at: i++ });
      continue;
    }
    if (ch === ',') {
      out.push({ t: ',', v: ',', at: i++ });
      continue;
    }
    throw new CxError(`Unexpected “${ch}”`, i);
  }
  return out;
}

export interface ParseOptions {
  /** Names of the free variable(s); default ["z"]. */
  variables?: string[];
  /** Names of parameters the host widget supplies. */
  params?: string[];
}

export function parse(src: string, opts: ParseOptions = {}): Node {
  const toks = lex(src);
  const vars = new Set(opts.variables ?? ['z']);
  const params = new Set(opts.params ?? []);
  const bound: string[] = [];
  let p = 0;
  const peek = () => toks[p];
  const end = () => (toks.length ? toks[toks.length - 1]!.at + toks[toks.length - 1]!.v.length : 0);
  const expect = (t: Tok['t'], what: string) => {
    const k = toks[p];
    if (!k || k.t !== t) throw new CxError(`Expected ${what}`, k?.at ?? end());
    p++;
    return k;
  };

  function expr(): Node {
    let a = term();
    for (;;) {
      const k = peek();
      if (k?.t === 'op' && (k.v === '+' || k.v === '-')) {
        p++;
        a = { kind: 'bin', op: k.v, a, b: term() };
      } else return a;
    }
  }
  // Can the token start an operand (for implicit multiplication)?
  const startsOperand = (k: Tok | undefined) => !!k && (k.t === 'num' || k.t === 'id' || k.t === '(');
  function term(): Node {
    let a = unary();
    for (;;) {
      const k = peek();
      if (k?.t === 'op' && (k.v === '*' || k.v === '/')) {
        p++;
        a = { kind: 'bin', op: k.v, a, b: unary() };
      } else if (startsOperand(k)) {
        a = { kind: 'bin', op: '*', a, b: power() };
      } else return a;
    }
  }
  function unary(): Node {
    const k = peek();
    if (k?.t === 'op' && (k.v === '-' || k.v === '+')) {
      p++;
      const arg = unary();
      return k.v === '-' ? { kind: 'neg', arg } : arg;
    }
    return power();
  }
  function power(): Node {
    const base = atom();
    const k = peek();
    if (k?.t === 'op' && k.v === '^') {
      p++;
      return { kind: 'bin', op: '^', a: base, b: unary() };
    }
    return base;
  }
  function intConst(): number {
    let sign = 1;
    if (peek()?.t === 'op' && peek()!.v === '-') {
      sign = -1;
      p++;
    }
    const k = expect('num', 'an integer');
    const n = Number(k.v);
    if (!Number.isInteger(n)) throw new CxError('Bounds must be integers', k.at);
    return sign * n;
  }
  function atom(): Node {
    const k = peek();
    if (!k) throw new CxError('Unexpected end of input', end());
    if (k.t === 'num') {
      p++;
      return { kind: 'num', re: Number(k.v), im: 0 };
    }
    if (k.t === '(') {
      p++;
      const e = expr();
      expect(')', '“)”');
      return e;
    }
    if (k.t === 'id') {
      p++;
      const name = k.v;
      if (name === 'sum' || name === 'prod') {
        expect('(', '“(” after ' + name);
        const idx = expect('id', 'an index variable');
        expect(',', '“,”');
        const from = intConst();
        expect(',', '“,”');
        const to = intConst();
        expect(',', '“,”');
        if (to - from > 2000) throw new CxError('At most 2000 terms', idx.at);
        bound.push(idx.v);
        const body = expr();
        bound.pop();
        expect(')', '“)”');
        return { kind: 'loop', op: name, index: idx.v, from, to, body };
      }
      if (name in FUNCTIONS) {
        if (peek()?.t !== '(') throw new CxError(`${name} needs brackets: ${name}(…)`, k.at);
        p++;
        const args = [expr()];
        while (peek()?.t === ',') {
          p++;
          args.push(expr());
        }
        expect(')', '“)”');
        if (args.length !== FUNCTIONS[name]) throw new CxError(`${name} takes ${FUNCTIONS[name]} argument`, k.at);
        return { kind: 'call', fn: name, args };
      }
      if (bound.includes(name) || vars.has(name) || params.has(name)) return { kind: 'var', name };
      if (name in CONSTANTS) {
        const [re, im] = CONSTANTS[name]!;
        return { kind: 'num', re, im };
      }
      // "zi", "iz", "2pi": split a run of known single letters.
      const parts = splitIdent(name, vars, params, bound);
      if (parts) {
        let node: Node | undefined;
        for (const part of parts) {
          const leaf: Node = part in CONSTANTS ? { kind: 'num', re: CONSTANTS[part]![0], im: CONSTANTS[part]![1] } : { kind: 'var', name: part };
          node = node ? { kind: 'bin', op: '*', a: node, b: leaf } : leaf;
        }
        return node!;
      }
      throw new CxError(`Unknown name “${name}”`, k.at);
    }
    throw new CxError(`Unexpected “${k.v}”`, k.at);
  }

  if (!toks.length) throw new CxError('Type a function of ' + [...vars][0], 0);
  const tree = expr();
  if (p < toks.length) throw new CxError(`Unexpected “${toks[p]!.v}”`, toks[p]!.at);
  return tree;
}

function splitIdent(name: string, vars: Set<string>, params: Set<string>, bound: string[]): string[] | null {
  const known = (s: string) => vars.has(s) || params.has(s) || bound.includes(s) || s in CONSTANTS;
  // Greedy split into known names, preferring longer pieces ("pi" before "p").
  const out: string[] = [];
  let i = 0;
  while (i < name.length) {
    let found = '';
    for (let j = name.length; j > i; j--) {
      if (known(name.slice(i, j))) {
        found = name.slice(i, j);
        break;
      }
    }
    if (!found) return null;
    out.push(found);
    i += found.length;
  }
  return out.length > 1 ? out : null;
}

/** Free variables and parameters an expression uses. */
export function names(node: Node, acc = new Set<string>()): Set<string> {
  switch (node.kind) {
    case 'var':
      acc.add(node.name);
      break;
    case 'neg':
      names(node.arg, acc);
      break;
    case 'bin':
      names(node.a, acc);
      names(node.b, acc);
      break;
    case 'call':
      node.args.forEach((a) => names(a, acc));
      break;
    case 'loop': {
      const inner = names(node.body);
      inner.delete(node.index);
      inner.forEach((n) => acc.add(n));
      break;
    }
  }
  return acc;
}
