import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BRANDS, calm, ed, edition, grownUp, keepAsTyped, resetEdition, tx } from '../../src/core/edition';
import { defaultGrownupSettings, defaultSettings, migrateGrownupSettings, migrateSettings, store } from '../../src/core/store';
import { GROWNUP_RULES, GROWNUP_TEXT } from '../../src/edition/grownupText';
import { LINE_ICONS } from '../../src/edition/grownupIcons';
import { STICKERS } from '../../src/core/achievements';
import { PHRASES, allLines, phrase, saidInGrownup } from '../../src/audio/lines';
import { voiceDir, voiceScore } from '../../src/audio/voice';
import { ALL } from '../../src/core/entities';

const root = new URL('../../', import.meta.url).pathname;
const as = (e: 'kids' | 'grownup' | undefined) => {
  (globalThis as { __GH_EDITION__?: string }).__GH_EDITION__ = e;
  resetEdition();
};
afterEach(() => as(undefined));

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return p.endsWith('edition') ? [] : sources(p);
    return p.endsWith('.ts') ? [p] : [];
  });
}

describe('two editions of one game', () => {
  it('is the kids\' edition unless asked otherwise, and leaves its words alone', () => {
    expect(edition()).toBe('kids');
    expect(grownUp()).toBe(false);
    expect(tx("Let's fly!")).toBe("Let's fly!");
    expect(tx('🔊 Turn your sound on!')).toBe('🔊 Turn your sound on!');
    expect(ed('a', 'b')).toBe('a');
    expect(BRANDS.kids.name).toBe('Globe Hopper');
  });

  it('the grown-up edition swaps the lines it knows and calms the rest', () => {
    as('grownup');
    expect(grownUp()).toBe(true);
    expect(ed('a', 'b')).toBe('b');
    expect(tx("Let's fly!")).toBe('Start');
    expect(tx('Which country is glowing?')).toBe('Which country is highlighted?');
    // surrounding spaces survive, so a label after an icon keeps its gap
    expect(tx(' Passport')).toBe(' Progress');
    // '' means: show nothing
    expect(tx('🔊 Turn your sound on!')).toBe('');
    // lines it has never seen: no Poppy, no shouting
    expect(tx("That's France!")).toBe("That's France.");
    expect(tx('Poppy reads the fun facts out loud!')).toBe('the narrator reads the facts out loud.');
    expect(tx('You earned a new sticker!')).toBe('You earned a new award.');
    expect(tx('🛂 +3 stamps')).toBe('🛂 +3 countries');
    // names and numbers are left alone
    expect(tx('Côte d’Ivoire')).toBe('Côte d’Ivoire');
    expect(tx('3,400 km')).toBe('3,400 km');
    expect(tx('')).toBe('');
  });

  it('shows a player\'s own name as it was typed, whatever the rules would make of it', () => {
    as('grownup');
    keepAsTyped(['Poppy', 'Max!', 'Al', 'Ada']);
    // alone on a line, in a sentence, and next to punctuation
    expect(tx('Poppy')).toBe('Poppy');
    expect(tx('Welcome, Poppy')).toBe('Welcome, Poppy');
    expect(tx('Reset Poppy?')).toBe('Reset Poppy?');
    expect(tx('Welcome, Max!')).toBe('Welcome, Max!');
    // the rules still do their work on the rest of the line
    expect(tx('Poppy earned a new sticker!')).toBe('Poppy earned a new award.');
    // a short name never shields the inside of another word
    expect(tx('Albania has 3 stamps')).toBe('Albania has 3 countries');
    // with no such player, the narrator is still never called Poppy
    keepAsTyped(['Ada']);
    expect(tx('Poppy reads the fun facts out loud!')).toBe('the narrator reads the facts out loud.');
    keepAsTyped([]);
  });

  it('every line the grown-up edition rewrites is still written that way in the kids\' edition', () => {
    // If a kids' line is reworded, its grown-up twin would silently stop applying: catch that here.
    const code = sources(root + 'src').map((f) => readFileSync(f, 'utf8').replace(/\\(['"`])/g, '$1')).join('\n');
    const missing = Object.keys(GROWNUP_TEXT).filter((line) => !code.includes(line));
    expect(missing).toEqual([]);
  });

  it('nothing the grown-up edition says still sounds like the kids\' one', () => {
    as('grownup');
    const shown = [
      ...Object.values(GROWNUP_TEXT),
      ...STICKERS.map((s) => tx(s.desc)),
      // of Poppy's phrases, the grown-up edition only keeps what names a place tapped in Explore
      ...Object.entries(PHRASES).filter(([key]) => /^(ocean|sea|territory|tapshape)/i.test(key)).flatMap(([, lines]) => lines.map((line) => tx(line))),
    ];
    for (const line of shown) {
      expect(line, line).not.toMatch(/Poppy|sticker|buddy|explorer\b|!$/);
    }
    // the rules never loop or grow a line without end
    for (const [from] of GROWNUP_RULES) expect(from.flags).toContain('g');
  });

  it('leaves a country\'s facts as written: only the exclamation marks are calmed', () => {
    as('grownup');
    const fact = 'Famous explorers set sail from here long ago, and its stamps are collected all over the world!';
    expect(calm(fact)).toBe('Famous explorers set sail from here long ago, and its stamps are collected all over the world.');
    // The app's own wording is still reworded...
    expect(tx('Poppy reads fun facts aloud!')).toBe('the narrator reads facts aloud.');
    // ...and the kids' edition changes nothing at all.
    as('kids');
    expect(calm(fact)).toBe(fact);
  });

  it('has a plain icon for every picture on the main screens', () => {
    for (const emoji of ['🌍', '🚩', '🔍', '🎲', '🗺', '🛂', '🏆', '⭐', '🎯', '⏱', '📍', '🎨', '🏘', '🏰', '🔒', '💡', '✂', '❤', '🤍', '🔥', '🥇', '🥈', '🥉']) {
      expect(LINE_ICONS[emoji], emoji).toMatch(/^<svg .*currentColor.*<\/svg>$/);
    }
  });
});

describe('each edition has its own voice', () => {
  const said = () => {
    const factDir = join(root, 'src/data/facts');
    const extra: Record<string, string[]> = {};
    for (const f of readdirSync(factDir).filter((n) => n.endsWith('.json'))) Object.assign(extra, JSON.parse(readFileSync(join(factDir, f), 'utf8')));
    return allLines(ALL, extra);
  };
  const recorded = (dir: string) => JSON.parse(readFileSync(join(root, 'public', dir, 'manifest.json'), 'utf8')) as { voice: string; clips: string[] };

  it('loads Poppy for the kids and the deep voice for the grown-up edition', () => {
    expect(voiceDir()).toBe('voice');
    as('grownup');
    expect(voiceDir()).toBe('voice-atlas');
  });

  it('the grown-up edition says questions, facts and places, never praise or the answer', () => {
    expect(saidInGrownup('f_fr')).toBe(true);
    expect(saidInGrownup('q_fr')).toBe(true);
    expect(saidInGrownup('x_fr')).toBe(true);
    expect(saidInGrownup('n_fr')).toBe(true);
    expect(saidInGrownup('p_oceanpacific_0')).toBe(true);
    expect(saidInGrownup('c_fr')).toBe(false);
    expect(saidInGrownup('a_fr')).toBe(false);
    expect(saidInGrownup(phrase('correct', 0).id)).toBe(false);
  });

  it('has a recording in each voice for every line that edition says', () => {
    const lines = said();
    const poppy = recorded('voice');
    expect(poppy.voice).toBe('af_bella');
    expect(lines.filter((l) => !poppy.clips.includes(l.id)).map((l) => l.id)).toEqual([]);
    const deep = recorded('voice-atlas');
    expect(deep.voice).toBe('am_onyx');
    const have = new Set(deep.clips);
    expect(lines.filter((l) => saidInGrownup(l.id) && !have.has(l.id)).map((l) => l.id)).toEqual([]);
    // ...and nothing it never says.
    expect(deep.clips.filter((id) => !saidInGrownup(id))).toEqual([]);
  });

  it('the phone voice leans deep in the grown-up edition and bright in the kids\' one', () => {
    const v = (name: string) => ({ name, lang: 'en-US', localService: true }) as SpeechSynthesisVoice;
    expect(voiceScore(v('Samantha'))).toBeGreaterThan(voiceScore(v('Daniel')));
    as('grownup');
    expect(voiceScore(v('Daniel'))).toBeGreaterThan(voiceScore(v('Samantha')));
  });
});

describe('facts in the grown-up edition', () => {
  it('switches facts off once for a save from before they were off by default', () => {
    const before = { ...defaultGrownupSettings(), showFacts: true, v: 2 };
    expect(migrateGrownupSettings(before).showFacts).toBe(false);
    // The rest of that save is kept.
    expect(migrateGrownupSettings({ ...before, bigText: true, music: true }).bigText).toBe(true);
    expect(migrateGrownupSettings({ ...before, bigText: true, music: true }).music).toBe(true);
  });

  it('keeps the player\'s own choice from then on', () => {
    const chosen = migrateGrownupSettings({ ...defaultGrownupSettings(), showFacts: true });
    expect(chosen.showFacts).toBe(true);
    expect(migrateGrownupSettings(chosen).showFacts).toBe(true);
  });

  it('leaves the kids\' edition as it was', () => {
    expect(migrateSettings({ ...defaultSettings(), v: 2 }).showFacts).toBe(true);
    expect(migrateSettings({ ...defaultSettings(), showFacts: false, v: 2 }).showFacts).toBe(false);
  });
});

describe('the editions share players and scores, not settings', () => {
  it('keeps one list of players and one scoreboard for both', () => {
    as('kids');
    const p = store.addPlayer('Ada', '🦊', '#ff4f81');
    store.setActive(p.id);
    store.data.scores.push({ playerId: p.id, name: 'Ada', avatar: '🦊', color: '#ff4f81', mode: 'map', level: 'easy', era: 'today', length: 10, timer: 0, region: 'world', score: 900, correct: 9, total: 10, stars: 3, date: 1 });
    store.save();
    as('grownup');
    expect(store.player?.name).toBe('Ada');
    expect(store.data.scores).toHaveLength(1);
    expect(store.data.scores[0].score).toBe(900);
  });

  it('gives the grown-up edition its own, quieter settings', () => {
    as('kids');
    expect(store.settings.music).toBe(defaultSettings().music);
    expect(store.settings.narrator).toBe('poppy');
    as('grownup');
    expect(store.settings).toEqual(defaultGrownupSettings());
    expect(store.settings.music).toBe(false);
    expect(store.settings.narrator).toBe('off');
    // ...and without a fact after each answer, which the kids' edition keeps.
    expect(store.settings.showFacts).toBe(false);
    expect(defaultSettings().showFacts).toBe(true);
    store.updateSettings({ bigText: true });
    expect(store.settings.bigText).toBe(true);
    as('kids');
    // changing one edition's settings leaves the other's alone
    expect(store.settings.bigText).toBe(false);
    expect(store.settings.music).toBe(true);
    expect(store.data.settingsGrownup?.bigText).toBe(true);
  });
});
