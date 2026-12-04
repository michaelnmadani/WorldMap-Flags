import { describe, expect, it } from 'vitest';
import { matchVoice, normalise, type VoiceContext } from '../../src/core/voiceMatch';
import { migrateSettings } from '../../src/core/store';

const q = (over: Partial<VoiceContext> = {}): VoiceContext => ({
  phase: 'question',
  names: [['France'], ['Niger'], ['Nigeria'], ['Côte d\'Ivoire', 'Ivory Coast']],
  count: 4,
  allowNames: true,
  ...over,
});

describe('voice answers', () => {
  it('picks a button by colour', () => {
    expect(matchVoice('Red', q())).toEqual({ type: 'choice', index: 0, by: 'colour' });
    expect(matchVoice('yellow!', q())).toMatchObject({ index: 1 });
    expect(matchVoice('I think green', q())).toMatchObject({ index: 2 });
    expect(matchVoice('BLUE', q())).toMatchObject({ index: 3 });
  });

  it('understands common mishearings of the colours', () => {
    expect(matchVoice('read', q())).toMatchObject({ index: 0 });
    expect(matchVoice('blew', q())).toMatchObject({ index: 3 });
  });

  it('uses the last colour when the player changes their mind', () => {
    expect(matchVoice('red no blue', q())).toMatchObject({ index: 3 });
  });

  it('ignores a colour for a button that is not there', () => {
    expect(matchVoice('blue', q({ count: 3, names: [] }))).toBeNull();
  });

  it('picks by country name, without confusing similar names', () => {
    expect(matchVoice('france', q())).toEqual({ type: 'choice', index: 0, by: 'name' });
    expect(matchVoice('is it Nigeria', q())).toMatchObject({ index: 2, by: 'name' });
    expect(matchVoice('niger', q())).toMatchObject({ index: 1, by: 'name' });
    expect(matchVoice('ivory coast', q())).toMatchObject({ index: 3 });
    expect(matchVoice('cote d ivoire', q())).toMatchObject({ index: 3 });
  });

  it('forgives a small slip in a long name', () => {
    expect(matchVoice('nigerea', q())).toMatchObject({ index: 2, by: 'name' });
  });

  it('does not pick names while Poppy is talking', () => {
    expect(matchVoice('france', q({ allowNames: false }))).toBeNull();
    expect(matchVoice('red', q({ allowNames: false }))).toMatchObject({ index: 0 });
  });

  it('accepts numbers only in short phrases', () => {
    expect(matchVoice('number two', q())).toEqual({ type: 'choice', index: 1, by: 'number' });
    expect(matchVoice('i want to go to the park', q())).toBeNull();
  });

  it('understands helper commands', () => {
    expect(matchVoice('hint please', q())).toEqual({ type: 'hint' });
    expect(matchVoice('fifty fifty', q())).toEqual({ type: 'fifty' });
    expect(matchVoice('say it again', q())).toEqual({ type: 'repeat' });
  });

  it('only listens for "next" after an answer', () => {
    const fb: VoiceContext = { phase: 'feedback', names: [], count: 0, allowNames: false };
    expect(matchVoice('next', fb)).toEqual({ type: 'next' });
    expect(matchVoice('red', fb)).toBeNull();
    expect(matchVoice('next', q())).toBeNull();
  });

  it('normalises accents and punctuation', () => {
    expect(normalise('São Tomé & Príncipe!')).toBe('sao tome and principe');
  });
});

describe('settings migration', () => {
  it('turns on the 3 second countdown for saves from before it existed', () => {
    expect(migrateSettings({ autoNext: 0 }).autoNext).toBe(3);
    expect(migrateSettings({ autoNext: 5 }).autoNext).toBe(5);
  });

  it('keeps "Tap Next" once chosen in the new version', () => {
    expect(migrateSettings({ autoNext: 0, v: 2 }).autoNext).toBe(0);
  });

  it('adds new settings with their defaults', () => {
    const s = migrateSettings({ music: false });
    expect(s.voiceAnswers).toBe(false);
    expect(s.music).toBe(false);
  });
});
