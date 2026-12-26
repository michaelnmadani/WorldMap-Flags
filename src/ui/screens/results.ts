import { gotRight, phrase, type Say } from '../../audio/lines';
import { sfx } from '../../audio/sfx';
import { narrator } from '../../audio/voice';
import { medalOf, sticker } from '../../core/achievements';
import { entity, withThe } from '../../core/entities';
import type { GameSummary } from '../../core/progress';
import type { AnswerRecord } from '../../core/quiz';
import type { GamePrefs } from '../../core/store';
import { app, type Screen } from '../app';
import { button, flagImg } from '../components';
import { formatNumber, h, wait } from '../dom';
import { confetti } from '../effects';
import { Mascot } from '../mascot';
import { awardIcon } from '../art';
import { ed } from '../../core/edition';

export function resultsScreen(params: {
  summary: GameSummary & { newStamps: number };
  records: AnswerRecord[];
  prefs: GamePrefs;
  /** set once the celebration has played, so coming Back to this screen shows it quietly */
  celebrated?: boolean;
}): Screen {
  const { summary, records, prefs } = params;
  const mascot = new Mascot('md');
  const title =
    summary.correct === summary.total && summary.total >= 10 && !summary.survival
      ? 'Perfect game!'
      : summary.stars >= 2
        ? 'Great game!'
        : summary.stars === 1
          ? 'Nice flying!'
          : 'Keep exploring!';
  const starEls = [0, 1, 2].map(() => h('span', { class: 'big-star' }, '★'));
  const scoreEl = h('div', { class: 'result-score' }, '0');
  const banners = h('div', { class: 'result-banners' });
  const stickerRow = h('div', { class: 'result-stickers' });

  const missed = records.filter((r) => !r.correct);
  const review = missed.length
    ? h(
        'section',
        { class: 'review' },
        h('h2', null, "Let's learn these:"),
        h(
          'div',
          { class: 'review-list' },
          ...missed.map((r) => {
            const e = entity(r.answer)!;
            const p = r.picked ? entity(r.picked) : null;
            return h(
              'div',
              { class: 'review-item' },
              e.flag ? flagImg(e.flag, `Flag of ${e.name}`, 'review-flag') : h('span', { class: 'review-flag fb-noflag' }, '🏰'),
              h(
                'div',
                { class: 'review-text' },
                h('div', { class: 'review-name' }, e.name),
                r.about && entity(r.about) ? h('div', { class: 'review-sub' }, `A neighbour of ${withThe(entity(r.about)!.name)}`) : null,
                h('div', { class: 'review-sub' }, p ? `You picked ${withThe(p.name)}` : 'Ran out of time'),
              ),
            );
          }),
        ),
      )
    : null;

  const chips = h(
    'div',
    { class: 'result-chips' },
    prefs.advanced === 'clock' ? h('span', { class: 'chip' }, `⏱️ ${prefs.minutes ?? 1} min`) : null,
    h('span', { class: 'chip' }, `✅ ${summary.correct}${summary.survival ? '' : ` of ${summary.total}`} right`),
    h('span', { class: 'chip' }, `🔥 Best streak ${summary.bestStreak}`),
    summary.newStamps ? h('span', { class: 'chip' }, `🛂 +${summary.newStamps} stamps`) : null,
  );

  const el = h(
    'div',
    null,
    h('div', { class: 'sky' }, h('div', { class: 'cloud c1' }), h('div', { class: 'cloud c2' }), h('div', { class: 'cloud c3' })),
    h(
      'div',
      { class: 'scroll results' },
      h('div', { class: 'results-hero' }, mascot.el),
      h('h1', { class: 'title' }, title),
      h('div', { class: 'big-stars', role: 'img', 'aria-label': `${summary.stars} of 3 stars` }, ...starEls),
      scoreEl,
      h('div', { class: 'result-label' }, 'points'),
      banners,
      chips,
      stickerRow,
      button('High scores', () => app.go('scores', { prefs }), { class: 'btn-ghost', icon: '🏆' }),
      review,
    ),
    h(
      'div',
      { class: 'row-buttons results-footer' },
      button('Play again', () => app.go('game', { prefs }, { replace: true }), { class: 'btn-primary', icon: '🔁', sound: 'pop' }),
      button('Home', () => app.go('home', {}, { replace: true }), { class: 'btn-secondary', icon: '🏠' }),
    ),
  );

  // Set when the player moves on, so the celebration doesn't keep sounding on the next screen.
  let left = false;
  return {
    el,
    captions: 'bottom',
    leave() {
      left = true;
    },
    enter() {
      mascot.setMood(summary.stars >= 1 ? 'cheer' : 'happy');
      if (params.celebrated) {
        // Back from the high scores: show the finished picture without replaying the party.
        starEls.forEach((s, i) => s.classList.toggle('on', i < summary.stars));
        scoreEl.textContent = formatNumber(summary.score);
        if (summary.isTopScore || summary.isPersonalBest) {
          banners.appendChild(h('div', { class: `banner ${summary.isTopScore ? 'gold' : ''}` }, summary.isTopScore ? '🏆 NEW HIGH SCORE!' : '🎉 Your best score ever!'));
        }
        for (const id of summary.newStickers) {
          const st = sticker(id);
          if (st) stickerRow.appendChild(h('div', { class: `sticker earned medal-${medalOf(st.id)}`, style: { '--st': st.color } as Partial<CSSStyleDeclaration> }, h('span', { class: 'sticker-emoji' }, awardIcon(st.emoji)), h('span', { class: 'sticker-name' }, st.name)));
        }
        return;
      }
      params.celebrated = true;
      void (async () => {
        sfx.fanfare();
        if (summary.stars >= 2) confetti.rain(summary.stars === 3 ? 160 : 90);
        const voice: Say[] = [];
        if (summary.correct === summary.total && summary.total >= 10 && !summary.survival) voice.push(phrase('perfect'));
        else voice.push(phrase(`stars${summary.stars}` as 'stars0'));
        voice.push(gotRight(summary.correct));
        if (summary.isTopScore) voice.push(phrase('highScore'));
        else if (summary.isPersonalBest) voice.push(phrase('personalBest'));
        if (summary.newStickers.length) voice.push(phrase('sticker'));
        // Everything Poppy says here is already on screen, so no speech bubble.
        void narrator.say(voice, { caption: '' });

        await wait(500);
        for (let i = 0; i < 3; i++) {
          if (left) return;
          if (i < summary.stars) {
            starEls[i].classList.add('on');
            sfx.star(i);
          }
          await wait(320);
        }
        // Count the score up.
        const start = performance.now();
        const dur = Math.min(1500, 400 + summary.score / 4);
        await new Promise<void>((resolve) => {
          let lastBlip = 0;
          const step = (t: number) => {
            const k = Math.min(1, (t - start) / dur);
            scoreEl.textContent = formatNumber(summary.score * (1 - Math.pow(1 - k, 3)));
            if (left) return resolve();
            if (t - lastBlip > 60 && k < 1) {
              sfx.count();
              lastBlip = t;
            }
            if (k < 1) requestAnimationFrame(step);
            else resolve();
          };
          requestAnimationFrame(step);
        });
        if (left) return;
        if (summary.isTopScore || summary.isPersonalBest) {
          const b = h('div', { class: `banner ${summary.isTopScore ? 'gold' : ''}` }, summary.isTopScore ? '🏆 NEW HIGH SCORE!' : '🎉 Your best score ever!');
          banners.appendChild(b);
          sfx.highScore();
          const r = scoreEl.getBoundingClientRect();
          for (let i = 0; i < 4; i++) {
            setTimeout(() => !left && confetti.firework(r.left + Math.random() * r.width, r.top - 40 + Math.random() * 120), i * 280);
          }
        } else if (summary.hadScores && summary.rank > 0 && summary.rank <= 3) {
          banners.appendChild(h('div', { class: 'banner' }, `${['🥇', '🥈', '🥉'][summary.rank - 1]} #${summary.rank} on the high scores${ed('!', '')}`));
        }
        for (const id of summary.newStickers) {
          const st = sticker(id);
          if (!st) continue;
          await wait(400);
          if (left) return;
          sfx.sticker();
          stickerRow.appendChild(
            h(
              'div',
              { class: `sticker earned pop-in medal-${medalOf(st.id)}`, style: { '--st': st.color } as Partial<CSSStyleDeclaration> },
              h('span', { class: 'sticker-emoji' }, awardIcon(st.emoji)),
              h('span', { class: 'sticker-name' }, st.name),
            ),
          );
        }
      })();
    },
  };
}
