// The community: a world leaderboard, private clubs and cloud backup.
// Children only ever see safe, generated nicknames. Signing in, joining clubs and anything
// to do with the account sits behind the grown-ups gate. One grown-up's sign-in covers every
// player on the device, children and grown-ups alike. On the website (the free version) the
// world board is read-only: nobody signs in there.
import {
  backupPlayer,
  canSignIn,
  createClub,
  deleteAccount,
  explain,
  joinClub,
  leaderboard,
  leaveClub,
  linkPlayer,
  missingPlayers,
  refreshUnlock,
  restorePlayer,
  sendCode,
  signedInEmail,
  signOut,
  unlinkPlayer,
  verifyCode,
  type BoardRow,
} from '../../community/api';
import { communityReady } from '../../community/config';
import { ADJECTIVES, ANIMALS, clubName, nickname, randomNick } from '../../community/names';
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

  const signIn = canSignIn();
  const renderMe = () => {
    me.replaceChildren();
    if (!signIn) {
      me.append(h('span', { class: 'community-ask' }, 'This is the world board. To put your scores on it, play in the Globe Hopper app for iPhone and Android.'));
    } else if (player.cloud) {
      me.append(avatarBadge(player.avatar, player.color, 'sm', player.name), h('span', null, 'You are ', h('b', null, nickname(player.cloud))));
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
      ...rows.map((r, i) =>
        h(
          'div',
          // Rows slide in one after another (the first dozen; the rest are below the fold).
          { class: `score-row ${r.explorer_id === player.cloud?.explorerId ? 'mine' : ''}`, style: { '--i': String(Math.min(i, 12)) } as Partial<CSSStyleDeclaration> },
          h('span', { class: 'score-rank' }, ['🥇', '🥈', '🥉'][r.place - 1] ?? String(r.place)),
          avatarBadge(r.avatar, r.color, 'sm', r.nickname),
          h('div', { class: 'score-who' }, h('div', { class: 'score-name' }, r.nickname), h('div', { class: 'score-extra' }, new Date(r.played_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }))),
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
    top(signIn ? button('', openGrownups, { class: 'icon-btn', icon: '🔒', aria: 'Grown-ups: account and clubs', sound: 'select' }) : null),
    h(
      'div',
      { class: 'scroll community scores' },
      me,
      h(
        'div',
        { class: 'filters' },
        // Clubs need a sign-in, so the website only has the world board.
        signIn ? pick<Tab>([{ value: 'world', label: 'World', icon: '🌍' }, { value: 'club', label: 'My club', icon: '👥' }], tab, (v) => (tab = v), 'Scoreboard') : null,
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
        // Signing in on a new phone brings the whole family back at once.
        void refreshUnlock().catch(() => {});
        const back = (await missingPlayers().catch(() => [])).map((e) => restorePlayer(e).name);
        if (back.length) toast(`${back.join(', ')} ${back.length > 1 ? 'are' : 'is'} back!`, 4000);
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

  // Every player on this device, children and grown-ups, shares the one sign-in.
  const playersView = () => {
    const linked = store.data.players.filter((p) => p.cloud).length;
    const rows = store.data.players.map((p) => {
      const status = p.cloud ? h('span', { class: 'family-nick' }, nickname(p.cloud)) : h('span', { class: 'family-off' }, 'Not on the boards');
      const actions = p.cloud
        ? [
            button('', () => void busy(document.createElement('button'), () => linkPlayer(p, randomNick())), { class: 'btn-small btn-ghost', icon: '🎲', aria: `New nickname for ${p.name}` }),
            button('Remove', () =>
              confirmSheet(`Take ${p.name} off the boards?`, 'Their online scores and backup will be deleted. Progress on this device stays.', 'Remove', () => {
                void unlinkPlayer(p).then(() => { if (open) void render(); }, (err) => toast(explain(err)));
              }), { class: 'btn-small btn-ghost' }),
          ]
        : [button('Join', () => void busy(document.createElement('button'), () => linkPlayer(p, randomNick())), { class: 'btn-small btn-primary' })];
      return h(
        'div',
        { class: `family-row ${p.id === player.id ? 'me' : ''}` },
        avatarBadge(p.avatar, p.color, 'sm', p.name),
        h('div', { class: 'family-who' }, h('b', null, p.name), status),
        h('div', { class: 'family-actions' }, ...actions),
      );
    });
    return [
      h('h3', null, 'Players'),
      h(
        'p',
        { class: 'note' },
        `One sign-in covers everyone who plays on this device, children and grown-ups. Each player gets their own made-up nickname (up to 8 per account${linked ? `, ${linked} so far` : ''}).`,
      ),
      h('div', { class: 'family-list' }, ...rows),
    ];
  };

  const clubView = () => {
    if (!player.cloud) return [h('h3', null, 'Club'), h('p', { class: 'note' }, `Join ${player.name} above to start or join a club.`)];
    const club = player.cloud.club;
    if (club) {
      // The rest of the family can join the same club in one tap.
      const others = store.data.players.filter((p) => p !== player && p.cloud && p.cloud.club?.id !== club.id);
      return [
        h('h3', null, `${player.name}'s club`),
        h('p', null, h('b', null, club.name), ' · share this code with friends: ', h('b', { class: 'club-code' }, club.code)),
        h(
          'div',
          { class: 'row-buttons' },
          others.length
            ? button(`Add ${others.map((p) => p.name).join(', ')}`, () => void busy(document.createElement('button'), async () => {
                for (const p of others) await joinClub(p, club.code);
              }), { class: 'btn-small btn-ghost', icon: '👥' })
            : null,
          button('Leave this club', () => void busy(document.createElement('button'), () => leaveClub(player)), { class: 'btn-small btn-ghost' }),
        ),
      ];
    }
    const code = input({ type: 'text', placeholder: 'Club code', 'aria-label': 'Club code', maxlength: '6', autocapitalize: 'characters' });
    const join = button('Join', () => void busy(join, () => joinClub(player, code.value)), { class: 'btn-primary' });
    const start = button('Start a new club', () => void busy(start, async () => {
      const c = await createClub(player, Math.floor(Math.random() * ADJECTIVES.length), Math.floor(Math.random() * ANIMALS.length));
      toast(`${c.name} is ready. Code: ${c.code}`, 5000);
    }), { class: 'btn-ghost', icon: '✨' });
    return [
      h('h3', null, `${player.name}'s club`),
      h('p', { class: 'note' }, `A private scoreboard for family, a class or friends. Club names are made up for you, like “${clubName(25, 16)}”.`),
      h('div', { class: 'row-buttons' }, code, join),
      start,
    ];
  };

  const backupView = async () => {
    const out: HTMLElement[] = [h('h3', null, 'Backup')];
    const linked = store.data.players.filter((p) => p.cloud);
    if (linked.length) {
      const b = button(linked.length > 1 ? 'Back up everyone now' : `Back up ${linked[0].name} now`, () => void busy(b, async () => {
        for (const p of linked) await backupPlayer(p);
        toast('Backed up ✅');
      }), { class: 'btn-ghost', icon: '☁️' });
      out.push(h('p', { class: 'note' }, 'Progress is backed up after every game. On a new phone, sign in with the same email to bring players back.'), b);
    }
    try {
      for (const e of await missingPlayers()) {
        out.push(
          button(`Bring back ${e.save!.name} (${e.nickname})`, () => {
            restorePlayer(e);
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
    ...(store.data.accountUnlock ? [h('p', { class: 'unlock-note' }, '✨ The Explorer Pass is unlocked on this account.')] : []),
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
      // Check the unlock in the background; the page updates if it changed.
      const before = store.data.accountUnlock ?? null;
      void refreshUnlock().then(() => { if (open && (store.data.accountUnlock ?? null) !== before) void render(); }, () => {});
      body.replaceChildren(...playersView(), ...clubView(), ...(await backupView()), ...accountView(email));
    }
    changed();
  }

  body.append(h('p', null, 'Loading…'));
  sheet(body, { title: '👨‍👩‍👧 Community for grown-ups', onClose: () => (open = false) });
  void render();
}
