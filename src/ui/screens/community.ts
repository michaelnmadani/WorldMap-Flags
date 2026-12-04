// The community: a world leaderboard, private clubs and cloud backup.
// Children only ever see safe, generated nicknames. Signing in, joining clubs and anything
// to do with the account sits behind the grown-ups gate.
import {
  backupPlayer,
  createClub,
  deleteAccount,
  explain,
  familyExplorers,
  joinClub,
  leaderboard,
  leaveClub,
  linkPlayer,
  sendCode,
  signedInEmail,
  signOut,
  unlinkPlayer,
  verifyCode,
  type BoardRow,
} from '../../community/api';
import { communityReady } from '../../community/config';
import { ADJECTIVES, ANIMALS, clubName, nickname, randomNick, type NickParts } from '../../community/names';
import { isClockLength, store, type BoardLength, type Level, type Mode, type Player } from '../../core/store';
import { app, type Screen } from '../app';
import { avatarBadge, button, confirmSheet, iconButton, parentGate, segmented, sheet, stars, toast } from '../components';
import { formatNumber, h } from '../dom';
import { ICONS } from '../icons';

type Tab = 'world' | 'club';

export function communityScreen(): Screen {
  const player = store.player;
  if (!player) {
    queueMicrotask(() => app.go('players', {}, { replace: true }));
    return { el: h('div') };
  }

  const top = (right: HTMLElement | null) =>
    h('header', { class: 'topbar' }, iconButton(ICONS.back, 'Back', () => app.back()), h('h1', { class: 'topbar-title' }, '🌐 Community'), h('div', { class: 'spacer' }), right);

  if (!communityReady) {
    return {
      el: h(
        'div',
        null,
        top(null),
        h(
          'div',
          { class: 'scroll community' },
          h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, '🚧'), h('b', null, 'Coming soon!'), h('p', null, 'Soon you can see how explorers all around the world are doing, and start a club with your friends.')),
        ),
      ),
      captions: 'bottom',
    };
  }

  let tab: Tab = 'world';
  let mode: Mode = player.prefs.mode;
  let level: Level = player.prefs.level;
  let length: BoardLength = player.prefs.length;
  let period: 'week' | 'all' = 'week';
  let request = 0;
  let alive = true;

  const me = h('div', { class: 'community-me' });
  const list = h('div', { class: 'score-list' });
  const clubHead = h('div', { class: 'club-head hidden' });
  // Beat the Clock is always played at Hard, so its boards have no level to pick.
  const levelWrap = h('div', { class: 'filter-wrap' });

  const renderMe = () => {
    me.replaceChildren();
    if (player.cloud) {
      me.append(avatarBadge(player.avatar, player.color, 'sm'), h('span', null, 'You are ', h('b', null, nickname(player.cloud))));
    } else {
      me.append(
        h('span', { class: 'community-ask' }, 'Your scores are not on the world board yet. Ask a grown-up to switch it on.'),
        button('Grown-ups', openGrownups, { class: 'btn-small btn-ghost', icon: '🔒' }),
      );
    }
  };

  const message = (icon: string, text: string) => list.replaceChildren(h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, icon), text));

  const load = async () => {
    const mine = ++request;
    const club = player.cloud?.club ?? null;
    clubHead.classList.toggle('hidden', tab !== 'club');
    if (tab === 'club') {
      clubHead.replaceChildren(
        club
          ? h('span', null, '👥 ', h('b', null, club.name), h('span', { class: 'club-code' }, `Code ${club.code}`))
          : h('span', null, 'A club is a private scoreboard for your family, class or friends.'),
      );
      if (!club) {
        list.replaceChildren(
          h('div', { class: 'empty' }, h('div', { class: 'empty-icon' }, '👥'), 'You are not in a club yet.', button('Start or join a club', openGrownups, { class: 'btn-small', icon: '🔒' })),
        );
        return;
      }
    }
    const clock = isClockLength(length);
    levelWrap.classList.toggle('hidden', clock);
    if (clock && mode !== 'map' && mode !== 'flag') return message('⏱️', 'Beat the Clock is played with Maps and Flags.');
    message('🎈', 'Loading…');
    let rows: BoardRow[];
    try {
      rows = await leaderboard({ mode, level: clock ? 'hard' : level, length }, period, tab === 'club' ? club!.id : null);
    } catch (err) {
      if (alive && mine === request) message('📡', explain(err));
      return;
    }
    if (!alive || mine !== request) return;
    if (!rows.length) return message('🎈', period === 'week' ? 'No scores this week yet. Be the first!' : 'No scores here yet. Be the first!');
    list.replaceChildren(
      ...rows.map((r) =>
        h(
          'div',
          { class: `score-row ${r.explorer_id === player.cloud?.explorerId ? 'mine' : ''}` },
          h('span', { class: 'score-rank' }, ['🥇', '🥈', '🥉'][r.place - 1] ?? String(r.place)),
          avatarBadge(r.avatar, r.color, 'sm'),
          h('div', { class: 'score-who' }, h('div', { class: 'score-name' }, r.nickname), h('div', { class: 'score-extra' }, new Date(r.played_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }))),
          h('div', { class: 'score-right' }, h('div', { class: 'score-points' }, formatNumber(r.score)), stars(r.stars)),
        ),
      ),
    );
  };

  function openGrownups(): void {
    parentGate(() =>
      grownupsSheet(player!, () => {
        renderMe();
        void load();
      }),
    );
  }

  const pick = <T,>(options: { value: T; label: string; icon?: string }[], value: T, set: (v: T) => void, name: string, cls?: string) =>
    segmented<T>(options, value, (v) => {
      set(v);
      void load();
    }, { name, class: cls });
  levelWrap.appendChild(
    pick<Level>([{ value: 'easy', label: 'Easy', icon: '🐣' }, { value: 'medium', label: 'Medium', icon: '🦊' }, { value: 'hard', label: 'Hard', icon: '🦅' }], level, (v) => (level = v), 'Level'),
  );

  const el = h(
    'div',
    null,
    top(button('', openGrownups, { class: 'icon-btn', icon: '🔒', aria: 'Grown-ups: account and clubs', sound: 'select' })),
    h(
      'div',
      { class: 'scroll community scores' },
      me,
      h(
        'div',
        { class: 'filters' },
        pick<Tab>([{ value: 'world', label: 'World', icon: '🌍' }, { value: 'club', label: 'My club', icon: '👥' }], tab, (v) => (tab = v), 'Scoreboard'),
        pick<'week' | 'all'>([{ value: 'week', label: 'This week' }, { value: 'all', label: 'All time' }], period, (v) => (period = v), 'When'),
        pick<Mode>(
          [
            { value: 'map', label: 'Maps', icon: '🌍' },
            { value: 'flag', label: 'Flags', icon: '🚩' },
            { value: 'finder', label: 'Finder', icon: '🔍' },
            { value: 'mix', label: 'Mix', icon: '🎲' },
          ],
          mode,
          (v) => (mode = v),
          'Game',
        ),
        levelWrap,
        pick<BoardLength>(
          [
            { value: 10, label: '10' },
            { value: 20, label: '20' },
            { value: 30, label: '30' },
            { value: 'survival', label: '❤️ Survival' },
            { value: '1m', label: '⏱️ 1 min' },
            { value: '3m', label: '⏱️ 3 min' },
            { value: '5m', label: '⏱️ 5 min' },
          ],
          length,
          (v) => (length = v),
          'Length',
          'seg-wrap seg-lengths',
        ),
      ),
      clubHead,
      list,
    ),
  );

  return {
    el,
    captions: 'bottom',
    enter() {
      renderMe();
      void load();
    },
    leave() {
      alive = false;
    },
  };
}

// ---------------------------------------------------------------- grown-ups: account, nickname, club, backup
function grownupsSheet(player: Player, changed: () => void): void {
  const body = h('div', { class: 'grownups community-grownups' });
  let nick: NickParts = player.cloud ?? randomNick();
  let pendingEmail = '';
  let open = true;

  const busy = async (btn: HTMLButtonElement, work: () => Promise<unknown>) => {
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      await work();
    } catch (err) {
      toast(explain(err), 4000);
    } finally {
      btn.disabled = false;
      if (open) void render();
    }
  };

  const input = (attrs: Record<string, string>) => h('input', { class: 'name-input text-input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', ...attrs }) as HTMLInputElement;

  const signInView = () => {
    if (pendingEmail) {
      const code = input({ type: 'text', inputmode: 'numeric', placeholder: 'Code from the email', 'aria-label': 'Code from the email', maxlength: '10' });
      const go = button('Sign in', () => void busy(go, async () => {
        await verifyCode(pendingEmail, code.value);
        pendingEmail = '';
      }), { class: 'btn-primary' });
      return [
        h('p', null, `We sent a code to ${pendingEmail}. Type it here.`),
        h('div', { class: 'row-buttons' }, code, go),
        button('Use a different email', () => {
          pendingEmail = '';
          void render();
        }, { class: 'btn-small btn-ghost' }),
      ];
    }
    const email = input({ type: 'email', inputmode: 'email', placeholder: 'Grown-up\'s email', 'aria-label': 'Grown-up\'s email' });
    const send = button('Email me a code', () => void busy(send, async () => {
      const value = email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(value)) throw new Error('Please type a full email address.');
      await sendCode(value);
      pendingEmail = value;
    }), { class: 'btn-primary' });
    return [
      h('p', null, 'Sign in with a grown-up\'s email to put scores on the world board, start a club and back up progress. There is no password: we email you a code.'),
      email,
      send,
      h(
        'p',
        { class: 'note' },
        'What other players can see: a made-up nickname (like “Brave Otter 42”), the picture and scores. Never a real name, never the email, and there is no chat.',
      ),
    ];
  };

  const nickView = () => {
    const shown = h('b', { class: 'nick-preview' }, nickname(nick));
    if (player.cloud) {
      return [
        h('h3', null, `${player.name}'s nickname`),
        h('div', { class: 'manage-row' }, shown),
        h(
          'div',
          { class: 'row-buttons' },
          button('New nickname', () => void busy(document.createElement('button'), async () => {
            nick = randomNick();
            await linkPlayer(player, nick);
          }), { class: 'btn-small btn-ghost', icon: '🎲' }),
          button('Leave the community', () =>
            confirmSheet(`Take ${player.name} off the boards?`, 'Their online scores will be deleted. Progress on this device stays.', 'Remove', () => {
              void unlinkPlayer(player).then(() => { if (open) void render(); }, (err) => toast(explain(err)));
            }), { class: 'btn-small btn-danger' }),
        ),
      ];
    }
    const join = button(`Join as ${nickname(nick)}`, () => void busy(join, () => linkPlayer(player, nick)), { class: 'btn-primary' });
    return [
      h('h3', null, `Pick a nickname for ${player.name}`),
      h('p', { class: 'note' }, 'Nicknames are made from a list of friendly words, so no real names are shared.'),
      h('div', { class: 'manage-row' }, shown, button('Another', () => {
        nick = randomNick();
        void render();
      }, { class: 'btn-small btn-ghost', icon: '🎲' })),
      join,
    ];
  };

  const clubView = () => {
    if (!player.cloud) return [];
    const club = player.cloud.club;
    if (club) {
      return [
        h('h3', null, 'Club'),
        h('p', null, h('b', null, club.name), ' · share this code with friends: ', h('b', { class: 'club-code' }, club.code)),
        button('Leave this club', () => void busy(document.createElement('button'), () => leaveClub(player)), { class: 'btn-small btn-ghost' }),
      ];
    }
    const code = input({ type: 'text', placeholder: 'Club code', 'aria-label': 'Club code', maxlength: '6', autocapitalize: 'characters' });
    const join = button('Join', () => void busy(join, () => joinClub(player, code.value)), { class: 'btn-primary' });
    const start = button('Start a new club', () => void busy(start, async () => {
      const c = await createClub(player, Math.floor(Math.random() * ADJECTIVES.length), Math.floor(Math.random() * ANIMALS.length));
      toast(`${c.name} is ready. Code: ${c.code}`, 5000);
    }), { class: 'btn-ghost', icon: '✨' });
    return [
      h('h3', null, 'Club'),
      h('p', { class: 'note' }, `A private scoreboard for family, a class or friends. Club names are made up for you, like “${clubName(25, 16)}”.`),
      h('div', { class: 'row-buttons' }, code, join),
      start,
    ];
  };

  const backupView = async () => {
    const out: HTMLElement[] = [h('h3', null, 'Backup')];
    if (player.cloud) {
      const b = button(`Back up ${player.name} now`, () => void busy(b, async () => {
        await backupPlayer(player);
        toast('Backed up ✅');
      }), { class: 'btn-ghost', icon: '☁️' });
      out.push(h('p', { class: 'note' }, 'Progress is backed up after every game.'), b);
    }
    try {
      const here = new Set(store.data.players.map((p) => p.id));
      const missing = (await familyExplorers()).filter((e) => e.save && !here.has(e.local_id));
      for (const e of missing) {
        out.push(
          button(`Bring back ${e.save!.name} (${e.nickname})`, () => {
            const [adj, animal, num] = e.nickname.split(' ');
            store.data.players.push({
              ...e.save!,
              cloud: { explorerId: e.id, adj: Math.max(0, ADJECTIVES.indexOf(adj as never)), animal: Math.max(0, ANIMALS.indexOf(animal as never)), num: Number(num) || 10, club: null },
            });
            store.save();
            toast(`${e.save!.name} is back!`);
            void render();
          }, { class: 'btn-ghost', icon: '📥' }),
        );
      }
    } catch {
      /* offline: the restore list just stays empty */
    }
    return out;
  };

  const accountView = (email: string) => [
    h('h3', null, 'Account'),
    h('p', null, 'Signed in as ', h('b', null, email)),
    h(
      'div',
      { class: 'row-buttons' },
      button('Sign out', () => void busy(document.createElement('button'), signOut), { class: 'btn-small btn-ghost' }),
      button('Delete account', () =>
        confirmSheet('Delete the account?', 'This deletes the account and every online score, club and backup. Progress on this device stays.', 'Delete', () => {
          void deleteAccount().then(() => {
            toast('Account deleted');
            if (open) void render();
            changed();
          }, (err) => toast(explain(err)));
        }), { class: 'btn-small btn-danger' }),
    ),
  ];

  async function render(): Promise<void> {
    let email: string | null = null;
    try {
      email = await signedInEmail();
    } catch {
      email = null;
    }
    if (!open) return;
    if (!email) {
      body.replaceChildren(...signInView());
    } else {
      body.replaceChildren(...nickView(), ...clubView(), ...(await backupView()), ...accountView(email));
    }
    changed();
  }

  body.append(h('p', null, 'Loading…'));
  sheet(body, { title: '👨‍👩‍👧 Community for grown-ups', onClose: () => (open = false) });
  void render();
}
