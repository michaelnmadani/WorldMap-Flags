// Lands of Milk and Honey: how a game went.
import { medalOf } from '../../core/achievements';
import { sfx } from '../../audio/sfx';
import { app, type Screen } from '../../ui/app';
import { awardIcon } from '../../ui/art';
import { button } from '../../ui/components';
import { factText, formatNumber, h, wait } from '../../ui/dom';
import { award } from '../awards';
import type { BibleSummary } from '../progress';
import type { BRecord } from '../quiz';
import type { BiblePrefs } from '../types';

export function resultsScreen(params: { summary: BibleSummary; records: BRecord[]; prefs: BiblePrefs; shown?: boolean }): Screen {
  const { summary, records, prefs } = params;
  const title = summary.correct === summary.total && summary.total >= 10 && !summary.survival ? 'A perfect game' : summary.stars >= 2 ? 'Well done' : summary.stars === 1 ? 'Good going' : 'Keep going';
  const starEls = [0, 1, 2].map(() => h('span', { class: 'big-star' }, '★'));
  const scoreEl = h('div', { class: 'result-score' }, '0');
  const banners = h('div', { class: 'result-banners' });
  const awardRow = h('div', { class: 'result-stickers' });

  const missed = records.filter((r) => !r.correct);
  const review = missed.length
    ? h(
        'section',
        { class: 'review' },
        h('h2', null, 'To look at again'),
        h(
          'div',
          { class: 'review-list' },
          ...missed.map((r) =>
            h(
              'div',
              { class: 'review-item' },
              h(
                'div',
                { class: 'review-text' },
                h('div', { class: 'review-q' }, factText(r.prompt)),
                h('div', { class: 'review-name' }, factText(r.answer), r.ref ? h('span', { class: 'review-ref' }, factText(` · ${r.ref}`)) : null),
                h('div', { class: 'review-sub' }, r.picked ? ['You picked ', factText(r.picked)] : 'Ran out of time'),
              ),
            ),
          ),
        ),
      )
    : null;

  const chips = h(
    'div',
    { class: 'result-chips' },
    h('span', { class: 'chip' }, `✅ ${summary.correct}${summary.survival ? '' : ` of ${summary.total}`} right`),
    h('span', { class: 'chip' }, `🔥 Best streak ${summary.bestStreak}`),
    summary.newPlaces ? h('span', { class: 'chip' }, `📍 ${summary.newPlaces} new ${summary.newPlaces === 1 ? 'place' : 'places'}`) : null,
  );

  const showAwards = () => {
    for (const id of summary.newAwards) {
      const a = award(id);
      if (a) awardRow.appendChild(h('div', { class: `sticker earned medal-${medalOf(a.id)}` }, h('span', { class: 'sticker-emoji' }, awardIcon(a.emoji)), h('span', { class: 'sticker-name' }, a.name)));
    }
  };
  const showBanner = () => {
    if (summary.isTopScore || summary.isPersonalBest) banners.appendChild(h('div', { class: `banner ${summary.isTopScore ? 'gold' : ''}` }, summary.isTopScore ? '🏆 New high score' : 'Your best score yet'));
    else if (summary.hadScores && summary.rank > 0 && summary.rank <= 3) banners.appendChild(h('div', { class: 'banner' }, `${['🥇', '🥈', '🥉'][summary.rank - 1]} Number ${summary.rank} on the scoreboard`));
  };

  const el = h(
    'div',
    null,
    h(
      'div',
      { class: 'scroll results' },
      h('h1', { class: 'title' }, title),
      h('div', { class: 'big-stars', role: 'img', 'aria-label': `${summary.stars} of 3 stars` }, ...starEls),
      scoreEl,
      h('div', { class: 'result-label' }, 'points'),
      banners,
      chips,
      awardRow,
      button('Scores', () => app.go('scores', { prefs }), { class: 'btn-ghost', icon: '🏆' }),
      review,
    ),
    h(
      'div',
      { class: 'row-buttons results-footer' },
      button('Play again', () => app.go('game', { prefs }, { replace: true }), { class: 'btn-primary', icon: '🔁', sound: 'pop' }),
      button('Home', () => app.go('home', {}, { replace: true }), { class: 'btn-secondary', icon: '🏠' }),
    ),
  );

  let left = false;
  return {
    el,
    captions: 'none',
    leave() {
      left = true;
    },
    enter() {
      if (params.shown) {
        starEls.forEach((s, i) => s.classList.toggle('on', i < summary.stars));
        scoreEl.textContent = formatNumber(summary.score);
        showBanner();
        showAwards();
        return;
      }
      params.shown = true;
      void (async () => {
        sfx.fanfare();
        await wait(400);
        for (let i = 0; i < 3; i++) {
          if (left) return;
          if (i < summary.stars) {
            starEls[i].classList.add('on');
            sfx.star(i);
          }
          await wait(300);
        }
        const start = performance.now();
        const dur = Math.min(1400, 400 + summary.score / 4);
        await new Promise<void>((resolve) => {
          const step = (t: number) => {
            const k = Math.min(1, (t - start) / dur);
            scoreEl.textContent = formatNumber(summary.score * (1 - Math.pow(1 - k, 3)));
            if (left || k >= 1) return resolve();
            requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
        if (left) return;
        showBanner();
        if (summary.isTopScore || summary.isPersonalBest) sfx.highScore();
        if (summary.newAwards.length) sfx.sticker();
        showAwards();
      })();
    },
  };
}
