/**
 * Every `construct` exercise's reference answer passes its own property check; every `numeric` exercise has a
 * finite answer; exercise ids are unique.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
import YAML from 'yaml';
import { checkConstruct } from '../../src/lib/cx/check';

const root = path.resolve(import.meta.dirname, '../../content');
const files = ['chapters', 'appendices'].flatMap((kind) => {
  const dir = path.join(root, kind);
  return existsSync(dir) ? readdirSync(dir).map((d) => path.join(dir, d, 'index.md')).filter((f) => existsSync(f)) : [];
});
const blocks = (src: string, lang: string) => [...src.matchAll(new RegExp('^```' + lang + '\\s*\\n([\\s\\S]*?)^```\\s*$', 'gm'))].map((m) => YAML.parse(m[1]!) as Record<string, any>);
const ids = new Set<string>();

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const cons = blocks(src, 'construct');
  const nums = blocks(src, 'numeric');
  if (!cons.length && !nums.length) continue;
  describe(path.relative(root, file), () => {
    for (const ex of cons) {
      test(`construct ${ex.id}: the reference answer passes`, () => {
        expect(ids.has(ex.id)).toBe(false);
        ids.add(ex.id);
        const r = checkConstruct(ex.answer, ex.answer, ex.check, ex.variable ?? 'z');
        expect(r.msg).toBeTruthy();
        expect(r.ok, r.msg).toBe(true);
        // A constant is never a correct answer.
        expect(checkConstruct('1', ex.answer, ex.check, ex.variable ?? 'z').ok).toBe(false);
      });
    }
    for (const ex of nums) {
      test(`numeric ${ex.id} has a finite answer`, () => {
        expect(ids.has(ex.id)).toBe(false);
        ids.add(ex.id);
        expect(Number.isFinite(Number(ex.answer))).toBe(true);
      });
    }
  });
}
