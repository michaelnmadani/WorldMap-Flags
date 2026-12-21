/**
 * Validates the extra fun facts in src/data/facts/*.json.
 *   npx tsx scripts/check-facts.ts            all files
 *   npx tsx scripts/check-facts.ts group3     one file
 */
import { readdirSync, readFileSync } from 'node:fs';
import { COUNTRIES } from '../src/data/countries';
import { HISTORICAL } from '../src/data/historical';

const dir = new URL('../src/data/facts/', import.meta.url).pathname;
const only = process.argv[2];
const files = readdirSync(dir).filter((f) => f.endsWith('.json') && (!only || f === `${only}.json`));
const known = new Map<string, string>([...COUNTRIES.map((c) => [c.code, c.fact] as const), ...HISTORICAL.filter((h) => h.fact).map((h) => [h.code, h.fact!] as const)]);
// The quiet flag-only historical entries have no facts at all: any listed for them is an error.
const errors: string[] = [];
let total = 0;
const seenAll = new Map<string, string>();
for (const f of files) {
  const data = JSON.parse(readFileSync(dir + f, 'utf8')) as Record<string, string[]>;
  for (const [code, facts] of Object.entries(data)) {
    if (!known.has(code)) errors.push(`${f}: unknown code ${code}`);
    if (!Array.isArray(facts) || facts.length !== 20) errors.push(`${f}: ${code} has ${facts?.length} facts (need 20)`);
    const seen = new Set<string>();
    for (const fact of facts ?? []) {
      total++;
      const norm = fact.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (fact.length > 140) errors.push(`${code}: too long (${fact.length}): ${fact}`);
      if (fact.length < 25) errors.push(`${code}: too short: ${fact}`);
      if (/[()[\]{}<>&*#@_|~^\\]/.test(fact)) errors.push(`${code}: symbol that reads badly aloud: ${fact}`);
      if (/\b(km|mph|kph|approx|etc|e\.g|i\.e)\b/i.test(fact)) errors.push(`${code}: abbreviation: ${fact}`);
      if (!/[.!?]$/.test(fact)) errors.push(`${code}: no final punctuation: ${fact}`);
      if (seen.has(norm)) errors.push(`${code}: duplicate: ${fact}`);
      if (norm === known.get(code)?.toLowerCase().replace(/[^a-z0-9]/g, '')) errors.push(`${code}: repeats the existing fact`);
      if (seenAll.has(norm) && seenAll.get(norm) !== code) errors.push(`${code}: same fact as ${seenAll.get(norm)}: ${fact}`);
      seen.add(norm);
      seenAll.set(norm, code);
    }
  }
}
for (const e of errors) console.log('ERROR', e);
console.log(`${files.length} file(s), ${total} facts, ${errors.length} problem(s)`);
process.exit(errors.length ? 1 : 0);
