// Validates src/data/countries.ts against the atlas and flag set.
// Run: npx tsx scripts/check-countries.ts
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { COUNTRIES } from '../src/data/countries';
import type { Continent } from '../src/data/types';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors: string[] = [];
const warnings: string[] = [];

const atlas = JSON.parse(
  readFileSync(path.join(root, 'node_modules/world-atlas/countries-50m.json'), 'utf8'),
) as { objects: { countries: { geometries: { id?: string; properties: { name: string } }[] } } };
const atlasIds = new Set(
  atlas.objects.countries.geometries.map((g) => g.id).filter((id): id is string => typeof id === 'string'),
);

const CONTINENTS: Continent[] = ['Africa', 'Asia', 'Europe', 'North America', 'South America', 'Oceania'];
const LONG_NAME_OK = new Set(['Saint Vincent and the Grenadines']);

if (COUNTRIES.length !== 197) errors.push(`expected 197 entries, found ${COUNTRIES.length}`);

const seenCodes = new Set<string>();
const seenNums = new Set<string>();
const seenNames = new Set<string>();

for (const c of COUNTRIES) {
  const tag = `${c.code} ${c.name}`;
  if (!/^[A-Z]{2}$/.test(c.code)) errors.push(`${tag}: bad code`);
  if (seenCodes.has(c.code)) errors.push(`${tag}: duplicate code`);
  seenCodes.add(c.code);

  if (!/^(\d{3}|XK)$/.test(c.num)) errors.push(`${tag}: bad num '${c.num}'`);
  if (seenNums.has(c.num)) errors.push(`${tag}: duplicate num ${c.num}`);
  seenNums.add(c.num);
  if (c.num !== 'XK' && !c.ll && !atlasIds.has(c.num)) errors.push(`${tag}: num ${c.num} not in atlas and no ll`);
  if (c.num !== 'XK' && c.ll && !atlasIds.has(c.num)) warnings.push(`${tag}: not in atlas, uses ll marker`);

  if (seenNames.has(c.name)) errors.push(`${tag}: duplicate name`);
  seenNames.add(c.name);
  if (c.name.length > 24 && !LONG_NAME_OK.has(c.name)) warnings.push(`${tag}: name longer than 24 chars`);

  const flag = path.join(root, 'node_modules/flag-icons/flags/4x3', `${c.code.toLowerCase()}.svg`);
  if (!existsSync(flag)) errors.push(`${tag}: missing flag ${flag}`);

  if (!CONTINENTS.includes(c.continent)) errors.push(`${tag}: bad continent ${c.continent}`);
  if (![1, 2, 3].includes(c.tier)) errors.push(`${tag}: bad tier ${c.tier}`);
  if (!c.capital.trim()) errors.push(`${tag}: empty capital`);

  if (!c.fact.trim()) errors.push(`${tag}: empty fact`);
  if (c.fact.length > 140) errors.push(`${tag}: fact is ${c.fact.length} chars (max 140)`);
  if (/[()%]|\bkm\b|&/.test(c.fact)) errors.push(`${tag}: fact has TTS-unfriendly symbols`);
  // A name with a pronunciation override should not be read raw inside its own fact.
  if (c.say && c.fact.includes(c.name)) warnings.push(`${tag}: fact repeats a name that has a 'say' override`);

  if (c.ll) {
    const [lon, lat] = c.ll;
    if (!(lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90)) errors.push(`${tag}: ll out of range`);
  }
}

// Alphabetical order by display name.
for (let i = 1; i < COUNTRIES.length; i++) {
  if (COUNTRIES[i - 1].name.localeCompare(COUNTRIES[i].name, 'en') > 0) {
    errors.push(`not sorted: '${COUNTRIES[i - 1].name}' before '${COUNTRIES[i].name}'`);
  }
}

// Atlas features that look like sovereign countries but are not covered (sanity check).
const covered = new Set(COUNTRIES.map((c) => c.num));
const uncoveredAtlas = atlas.objects.countries.geometries
  .filter((g) => g.id && !covered.has(g.id))
  .map((g) => `${g.id}:${g.properties.name}`);

// Tier table.
const table: Record<string, Record<number, number>> = {};
for (const cont of CONTINENTS) table[cont] = { 1: 0, 2: 0, 3: 0 };
for (const c of COUNTRIES) table[c.continent][c.tier]++;
console.log('Tier counts per continent:');
console.log('  continent        T1  T2  T3  total');
const totals = { 1: 0, 2: 0, 3: 0 } as Record<number, number>;
for (const cont of CONTINENTS) {
  const t = table[cont];
  totals[1] += t[1];
  totals[2] += t[2];
  totals[3] += t[3];
  console.log(
    `  ${cont.padEnd(15)} ${String(t[1]).padStart(3)} ${String(t[2]).padStart(3)} ${String(t[3]).padStart(3)} ${String(t[1] + t[2] + t[3]).padStart(6)}`,
  );
  if (t[1] === 0 || t[2] === 0) errors.push(`${cont}: needs at least one tier 1 and one tier 2 country`);
}
console.log(
  `  ${'ALL'.padEnd(15)} ${String(totals[1]).padStart(3)} ${String(totals[2]).padStart(3)} ${String(totals[3]).padStart(3)} ${String(COUNTRIES.length).padStart(6)}`,
);

console.log(`\nAtlas features not used as quiz countries (territories etc.): ${uncoveredAtlas.length}`);
console.log('  ' + uncoveredAtlas.join(', '));

const longestFact = COUNTRIES.reduce((a, b) => (b.fact.length > a.fact.length ? b : a));
console.log(`\nLongest fact: ${longestFact.name} (${longestFact.fact.length} chars)`);

if (warnings.length) console.log('\nWarnings:\n  ' + warnings.join('\n  '));
if (errors.length) {
  console.error('\nERRORS:\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('\nAll checks passed.');
