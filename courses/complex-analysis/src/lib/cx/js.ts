/** Compile a `cx` tree to a Float64 evaluator. */
import * as K from '$lib/complex/complex';
import * as S from '$lib/complex/special';
import { parse, type Node, type ParseOptions } from './parse';
import type { C } from '$lib/complex/complex';

export type Env = Record<string, C>;
export type Fn = (env: Env) => C;

const UNARY: Record<string, (a: C) => C> = {
  exp: K.exp,
  log: K.log,
  sqrt: K.sqrt,
  sin: K.sin,
  cos: K.cos,
  tan: K.tan,
  sinh: K.sinh,
  cosh: K.cosh,
  tanh: K.tanh,
  conj: K.conj,
  re: (a) => K.c(a.re),
  im: (a) => K.c(a.im),
  abs: (a) => K.c(K.abs(a)),
  arg: (a) => K.c(K.arg(a)),
  gamma: S.gamma,
  zeta: S.zeta,
  eta: S.eta,
  xi: S.xi,
};

export function compileJs(node: Node): Fn {
  switch (node.kind) {
    case 'num': {
      const v = K.c(node.re, node.im);
      return () => v;
    }
    case 'var': {
      const name = node.name;
      return (env) => env[name] ?? K.c(NaN, NaN);
    }
    case 'neg': {
      const a = compileJs(node.arg);
      return (env) => K.neg(a(env));
    }
    case 'bin': {
      const a = compileJs(node.a);
      const b = compileJs(node.b);
      switch (node.op) {
        case '+':
          return (env) => K.add(a(env), b(env));
        case '-':
          return (env) => K.sub(a(env), b(env));
        case '*':
          return (env) => K.mul(a(env), b(env));
        case '/':
          return (env) => K.div(a(env), b(env));
        case '^':
          return (env) => K.pow(a(env), b(env));
      }
      break;
    }
    case 'call': {
      const f = UNARY[node.fn]!;
      const a = compileJs(node.args[0]!);
      return (env) => f(a(env));
    }
    case 'loop': {
      const body = compileJs(node.body);
      const { index, from, to, op } = node;
      return (env) => {
        let acc = op === 'sum' ? K.ZERO : K.ONE;
        const inner: Env = { ...env };
        for (let k = from; k <= to; k++) {
          inner[index] = K.c(k);
          acc = op === 'sum' ? K.add(acc, body(inner)) : K.mul(acc, body(inner));
        }
        return acc;
      };
    }
  }
  throw new Error('unreachable');
}

/** Parse and compile to a function of one variable (default `z`) with optional parameters. */
export function fn(src: string, opts: ParseOptions & { params?: string[] } = {}): (z: C, params?: Env) => C {
  const v = (opts.variables ?? ['z'])[0]!;
  const f = compileJs(parse(src, opts));
  return (z, params = {}) => f({ ...params, [v]: z });
}
