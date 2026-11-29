/**
 * Writes scripts/out/voice-lines.json: every line Poppy can say ({ id, text }).
 * The voice generator (scripts/generate-voice.py) turns these into public/voice/*.mp3.
 *
 * Run with:  npm run voice:lines
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { allLines } from '../src/audio/lines';
import { ALL } from '../src/core/entities';

const lines = allLines(ALL);
const ids = new Set<string>();
for (const l of lines) {
  if (ids.has(l.id)) throw new Error(`duplicate clip id ${l.id}`);
  ids.add(l.id);
}
const dir = new URL('./out/', import.meta.url).pathname;
mkdirSync(dir, { recursive: true });
writeFileSync(dir + 'voice-lines.json', JSON.stringify(lines, null, 1));
const chars = lines.reduce((n, l) => n + l.text.length, 0);
console.log(`${lines.length} lines, ${chars} characters -> scripts/out/voice-lines.json`);
