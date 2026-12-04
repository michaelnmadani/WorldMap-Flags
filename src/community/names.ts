// Safe nicknames for the community: a child never types a name that other people can see.
// A nickname is three numbers (adjective, animal, 10-99) and the words below.
// IMPORTANT: the same two lists live in supabase/migrations/*_community.sql. Keep them identical
// (tests/unit/community.test.ts checks this).
export const ADJECTIVES = [
  'Brave', 'Clever', 'Jolly', 'Speedy', 'Sunny', 'Mighty', 'Curious', 'Lucky',
  'Happy', 'Daring', 'Gentle', 'Zippy', 'Cosmic', 'Breezy', 'Bouncy', 'Wise',
  'Swift', 'Bright', 'Cheery', 'Bold', 'Quiet', 'Merry', 'Nimble', 'Proud',
  'Snowy', 'Golden', 'Starry', 'Misty', 'Rapid', 'Kind', 'Witty', 'Royal',
] as const;

export const ANIMALS = [
  'Otter', 'Panda', 'Falcon', 'Dolphin', 'Tiger', 'Koala', 'Penguin', 'Fox',
  'Owl', 'Lynx', 'Turtle', 'Parrot', 'Lemur', 'Gecko', 'Heron', 'Bison',
  'Puffin', 'Walrus', 'Jaguar', 'Zebra', 'Camel', 'Eagle', 'Badger', 'Narwhal',
  'Toucan', 'Yak', 'Kiwi', 'Llama', 'Moose', 'Orca', 'Quokka', 'Ibex',
] as const;

export interface NickParts {
  adj: number;
  animal: number;
  num: number;
}

export function nickname(p: NickParts): string {
  return `${ADJECTIVES[p.adj % ADJECTIVES.length]} ${ANIMALS[p.animal % ANIMALS.length]} ${p.num}`;
}

export function randomNick(rand: () => number = Math.random): NickParts {
  return {
    adj: Math.floor(rand() * ADJECTIVES.length),
    animal: Math.floor(rand() * ANIMALS.length),
    num: 10 + Math.floor(rand() * 90),
  };
}

/** Club names are picked the same way: "The Golden Puffins". */
export function clubName(adj: number, animal: number): string {
  return `The ${ADJECTIVES[adj % ADJECTIVES.length]} ${ANIMALS[animal % ANIMALS.length]}s`;
}

/** The pictures a player can choose. The database only accepts these (see gh_avatars in the migration). */
export const AVATARS = ['🦊', '🐼', '🐯', '🦁', '🐨', '🐸', '🐙', '🦄', '🐧', '🐵', '🐶', '🐱', '🐰', '🐻', '🦉', '🐬', '🦖', '🐢', '🦜', '🐝'];
