// The grown-up edition's wording. Keys are lines exactly as the kids' edition writes them;
// values are what the grown-up edition shows instead ('' hides the line). Lines that are built
// from names or numbers are handled where they are made (see `ed` in core/edition.ts), and the
// rules at the bottom tidy everything else.
export const GROWNUP_TEXT: Record<string, string> = {
  // Title screen and players
  'Click to Play!': 'Start',
  'Tap to Play!': 'Start',
  '🔊 Turn your sound on!': '',
  'Your name': 'Name',
  'Pick a buddy': 'Picture',
  'Pick a colour': 'Colour',
  "Let's go!": 'Continue',
  'Edit explorer': 'Edit player',
  'New explorer': 'New player',
  'Add a new explorer': 'Add a player',
  "Who's exploring today?": 'Who is playing?',

  // Home
  'Flag Finder': 'Flag Finder',
  'Mix It Up': 'Mixed',
  'Tap the right flag!': 'Pick the flag of a named country',
  'A bit of everything!': 'Maps and flags together',
  'Where shall we fly today?': 'Choose a quiz',
  'Passport': 'Progress',
  'Stickers': 'Awards',
  '🎁 A free Beat the Clock round today': 'One free Beat the Clock round today',

  // Setting up a game
  "Let's fly!": 'Start',
  'How hard?': 'Difficulty',
  'Countries from…': 'Era',
  'How long?': 'Length',
  'Where?': 'Region',
  'Famous places': 'Well-known countries',
  'More places': 'About 120 countries',
  'Tricky!': 'All 197, with close look-alikes',
  'Every map is turned around. North is not at the top!': 'Every map is rotated, so north is not at the top.',
  'Long ago': 'Historical',

  // Challenges
  'Quick!': 'Sprint',
  'Keep going!': 'Standard',
  'Marathon!': 'Marathon',
  '🎁 Free round today': 'Free round today',
  '🔒 Free again tomorrow': 'Free again tomorrow',
  'Poppy drops a pin somewhere in the world and tells you how far away the mystery country is.':
    'A pin lands somewhere in the world, and you are told how far away the mystery country is.',
  'Poppy lights up a country. Which of the choices is right next door, sharing a border?':
    'A country is highlighted. Which of the choices shares a land border with it?',
  'No flag, only its colours! See how much of each colour a flag has, then work out whose flag it is.':
    'No flag, only its colours. A chart shows how much of each colour a flag has; work out whose flag it is.',
  'Who lives next door?': 'Which one shares a border?',
  'Pick the Hard level in any map game, then switch on "Rotate the map". North is not at the top any more!':
    'Choose the Hard level in any map game, then switch on "Rotate the map". North is no longer at the top.',

  // Playing
  'Which country is glowing?': 'Which country is highlighted?',
  'Which old country is glowing?': 'Which historical country is highlighted?',
  'Whose flag is this?': 'Which country flies this flag?',
  'Whose old flag is this?': 'Which historical country flew this flag?',
  'Whose flag has these colours?': 'Which flag has these colours?',
  'Mystery flag': 'Unknown flag',
  '🛂 New stamp!': 'New country',
  '🛂 Stamped!': 'Answered correctly',
  '3, 2, 1, Go!': '3, 2, 1',
  'Go!': 'Go',
  "⏰ Time's up!": "Time's up",
  "I can't hear you. Ask a grown-up to allow the microphone.": 'The microphone is not available. Allow it in your settings.',
  'Niger...': 'Niger…',

  // Results
  'Perfect game!': 'Perfect score',
  'Great game!': 'Well played',
  'Nice flying!': 'Good round',
  'Keep exploring!': 'Keep practising',
  "Let's learn these:": 'To review',
  '🏆 NEW HIGH SCORE!': 'New high score',
  '🎉 Your best score ever!': 'Personal best',
  '🏆 High Scores': '🏆 High scores',

  // Progress and awards
  '⭐ Sticker Book': '⭐ Awards',
  // Awards whose kids' names or wording speak of stamps, the passport or Mix It Up
  'First Stamp': 'First Answer',
  'Stamp Collector': 'Collector',
  'Passport Pro': 'Atlas Expert',
  'Get 2 stars or more in Mix It Up': 'Get 2 stars or more in Mixed',
  "Stamp 3 of the world's tiniest countries": "Answer 3 of the world's smallest countries correctly",
  'Finish a game with countries from long ago': 'Finish a game with historical countries',
  'Get a country right in any game to earn its stamp. Tap a flag to learn about it!':
    'A country is marked once you answer it correctly in any game. Tap a flag for its details.',

  // Explorer Pass
  'You have the Explorer Pass!': 'You have the Explorer Pass',
  'Every adventure is open. Thank you!': 'Everything is unlocked. Thank you.',
  'Open every adventure. Pay once, keep it forever.': 'Unlock everything. One payment, yours to keep.',
  "Let's play!": 'Continue',
  'Every adventure is open': 'Everything is unlocked',
  '👨‍👩‍👧 Ask a grown-up to help.': '',
  'Waiting for a grown-up to say yes. It opens as soon as they do.': 'Waiting for approval. It opens as soon as the purchase is approved.',
  'Which country is next door?': 'Which country shares a border?',
  'How far away is the mystery country?': 'Find a country from its distance to a pin',
  'Whose flag has this much of each colour?': 'Identify a flag from its colours alone',
  'As many as you can, as often as you like': 'Unlimited timed rounds',
  'Map Quiz, Flag Quiz, Flag Finder and Mix It Up on every level, countries of today and long ago, every continent, Explore, your Passport and Stickers, and one Beat the Clock round every day.':
    'Map Quiz, Flag Quiz, Flag Finder and Mixed on every level, today\'s and historical countries, every continent, Explore, Progress and Awards, and one Beat the Clock round every day.',

  // Settings
  '⚙️ Settings': 'Settings',
  '🔊 Sounds': 'Sound',
  '🎈 Narrator': 'Narration',
  '🎮 Game': 'Game',
  '✨ Display': 'Display',
  '📶 Offline': 'Offline',
  '⭐ Explorer Pass': 'Explorer Pass',
  '👨‍👩‍👧 Grown-ups': 'Players and data',
  'ℹ️ About': 'About',
  '👨‍👩‍👧 Grown-up settings': 'Players and data',
  'Open grown-up settings': 'Manage players and data',
  'Best female voice (automatic)': 'Best deep voice (automatic)',
  'Who talks?': 'Voice',
  'Read fun facts out loud': 'Read facts aloud',
  'Show what Poppy says': 'Captions',
  'Speech bubbles for reading along': 'Show spoken lines as text',
  'Starts when Poppy has finished the fun fact': 'Starts once the fact has been read',
  'Show fun facts': 'Show a fact after each answer',
  'Hints and 50:50': 'Hints and 50:50',
  'Helpers you can use a few times per game': 'Aids you can use a few times per game',
  'Calm motion': 'Reduce motion',
  'Less spinning, shaking and confetti': 'Fewer animations',
  'A little buzz on taps and answers': 'Haptic feedback on taps and answers',
  "Save Poppy's voice for offline": 'Save narration for offline use',
  'A big download, so use Wi-Fi': 'A large download; Wi-Fi recommended',
  '🔕 No sound on iPhone? Check the silent switch or Action button on the side of the phone.':
    'No sound on iPhone? Check the silent switch or the Action button.',
  '🔏 Privacy policy': 'Privacy policy',
  '✅ Saved on this device': 'Saved on this device',

  // Explore
  'Surprise me': 'Random country',

  // Updates
  'Almost ready!': 'Almost ready',
  "The update didn't finish. I'll try again next time.": 'The update did not finish. It will be tried again next time.',
  '✨ Updated to the newest version!': 'Updated to the latest version',
};

/** Calm punctuation: "That's France!" becomes "That's France." The only change made to facts and names. */
export const GROWNUP_CALM: [RegExp, string][] = [[/!+(?=["”’')\]]*(\s|$))/g, '.']];

/**
 * Applied, in order, to any line of the app's own wording that has no entry above.
 * Never to a country's facts: there "explorers" really are explorers, and "long ago" means long ago.
 */
export const GROWNUP_RULES: [RegExp, string][] = [
  [/Poppy[’']s voice/g, 'the narration'],
  [/\bPoppy\b/g, 'the narrator'],
  [/\bfun facts\b/g, 'facts'],
  [/\bfun fact\b/g, 'fact'],
  [/\bpassport stamps\b/g, 'countries'],
  [/\bstamps\b/g, 'countries'],
  [/\bstickers\b/g, 'awards'],
  [/\bsticker\b/g, 'award'],
  [/\bSticker\b/g, 'Award'],
  [/\bexplorers\b/g, 'players'],
  [/\bexplorer\b/g, 'player'],
  [/\blong ago\b/g, 'history'],
  ...GROWNUP_CALM,
];
