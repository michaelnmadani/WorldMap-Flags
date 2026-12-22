import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { MODES } from '../../src/ui/screens/home';
import { MODES as BIBLE_MODES } from '../../src/bible/screens/common';
import { JOURNEYS } from '../../src/bible/data/journeys';
import { STICKERS, medalOf } from '../../src/core/achievements';

const art = new URL('../../public/art/', import.meta.url).pathname;

describe('pictures', () => {
  it('has a picture for every game tile in every edition', () => {
    for (const { mode } of MODES) for (const e of ['kids', 'atlas']) expect(existsSync(`${art}${e}/${mode}.webp`), `${e} ${mode}`).toBe(true);
    for (const { mode } of BIBLE_MODES) expect(existsSync(`${art}bible/${mode}.webp`), mode).toBe(true);
    expect(existsSync(`${art}bible/journeys.webp`)).toBe(true);
  });

  it('has a picture for every journey, and none left over', () => {
    expect(readdirSync(`${art}bible/journeys`).sort()).toEqual(JOURNEYS.map((j) => `${j.id}.webp`).sort());
  });

  it('gives out more bronze and silver than gold', () => {
    const count = (tier: string) => STICKERS.filter((s) => medalOf(s.id) === tier).length;
    expect(count('gold')).toBeGreaterThan(0);
    expect(count('bronze') + count('silver')).toBeGreaterThan(count('gold'));
  });
});
