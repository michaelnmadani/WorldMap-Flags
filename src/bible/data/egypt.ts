// Egypt, Sinai and the lands to the south: Joseph, Moses and the Exodus, and the far lands the
// Bible names beyond them. Many camps of the Exodus are not known for sure and say so.
import type { RawPlace } from '../types';

export const EGYPT: RawPlace[] = [
  {
    id: 'egypt', name: 'Egypt', kind: 'region', region: 'egypt', area: 'Land of the Nile', tier: 1, ll: [31.1, 29.9], radius: 230,
    facts: [
      { t: 'ot', text: 'Joseph was sold here as a slave and rose to govern the whole land under Pharaoh.', ref: 'Genesis 39:1; 41:39-43', q: 'In which land did Joseph rise from slave to governor?' },
      { t: 'ot', text: 'The Israelites were slaves here until Moses led them out.', ref: 'Exodus 1:8-14; 12:40-41', q: 'In which land were the Israelites slaves before Moses led them out?' },
      { t: 'nt', text: 'Joseph and Mary fled here with the child Jesus to escape King Herod.', ref: 'Matthew 2:13-15', q: 'To which land did Joseph and Mary flee with the child Jesus?' },
    ],
  },
  {
    id: 'nile', name: 'River Nile', kind: 'water', region: 'egypt', area: 'Egypt', tier: 1, ll: [31.0, 27.6], radius: 200, shape: 'river:Nile',
    facts: [
      { t: 'ot', text: 'The baby Moses was hidden in a basket among the reeds at its edge.', ref: 'Exodus 2:1-6', q: 'At the edge of which river was the baby Moses hidden in a basket?' },
      { t: 'ot', text: 'In the first plague its water turned to blood.', ref: 'Exodus 7:17-21' },
      { t: 'ot', text: 'Pharaoh dreamed of seven fat cows and seven thin cows coming up out of it.', ref: 'Genesis 41:1-4', q: "Out of which river did the cows in Pharaoh's dream come?", tier: 2 },
    ],
  },
  {
    id: 'goshen', name: 'Goshen', kind: 'region', region: 'egypt', area: 'Eastern Nile delta', today: 'Egypt', tier: 2, ll: [32.0, 30.6], radius: 45,
    facts: [
      { t: 'ot', text: 'Pharaoh let Jacob and his family settle here, in the best of the land.', ref: 'Genesis 47:1-6, 27', q: "Joseph's brothers asked Pharaoh to let them live in which part of Egypt?" },
    ],
  },
  {
    id: 'rameses', name: 'Rameses', kind: 'city', region: 'egypt', area: 'Eastern Nile delta', today: 'Egypt', tier: 3, ob: 'Rameses',
    facts: [
      { t: 'ot', text: 'One of the store cities the Israelites built as slaves. The Exodus set out from here.', ref: 'Exodus 1:11; 12:37', q: 'From which Egyptian city did the Israelites set out at the Exodus?' },
    ],
  },
  {
    id: 'on', name: 'On', aka: 'Heliopolis', kind: 'city', region: 'egypt', area: 'Lower Egypt', today: 'Egypt', tier: 3, ob: 'Heliopolis',
    facts: [
      { t: 'ot', text: 'Joseph married Asenath, the daughter of a priest of On.', ref: 'Genesis 41:45', q: "Joseph's wife Asenath was the daughter of a priest of which city?" },
    ],
  },
  {
    id: 'tahpanhes', name: 'Tahpanhes', kind: 'city', region: 'egypt', area: 'Eastern Nile delta', today: 'Egypt', tier: 3, ob: 'Tahpanhes',
    facts: [
      { t: 'ot', text: 'Jeremiah was taken here by the people who fled to Egypt after Jerusalem fell.', ref: 'Jeremiah 43:5-8', q: 'To which Egyptian town was Jeremiah taken after Jerusalem fell?' },
    ],
  },
  {
    id: 'alexandria', name: 'Alexandria', kind: 'city', region: 'egypt', area: 'Coast of Egypt', today: 'Egypt', tier: 3, ob: 'Alexandria',
    facts: [
      { t: 'nt', text: 'The home city of Apollos, an eloquent teacher.', ref: 'Acts 18:24', q: 'Which city in Egypt was the home of Apollos?' },
      { t: 'nt', text: 'Paul sailed towards Rome on two ships from Alexandria.', ref: 'Acts 27:6; 28:11' },
    ],
  },
  {
    id: 'red-sea', name: 'Red Sea', kind: 'water', region: 'egypt', area: 'Between Egypt and Sinai', tier: 1, site: 'uncertain', ll: [33.0, 28.75], radius: 110,
    facts: [
      { t: 'ot', text: "The waters parted and Israel crossed on dry ground, escaping Pharaoh's army. Where they crossed is not known.", ref: 'Exodus 14:21-22; 15:4', q: 'Which sea did the Israelites cross on dry ground?' },
    ],
  },
  {
    id: 'marah', name: 'Marah', kind: 'city', region: 'egypt', area: 'Wilderness of Shur', today: 'Sinai, Egypt', tier: 3, site: 'uncertain', ob: 'Marah',
    facts: [
      { t: 'ot', text: 'The water here was bitter, until Moses threw in a piece of wood and it became sweet.', ref: 'Exodus 15:22-25', q: 'Where did bitter water become sweet when Moses threw in a piece of wood?' },
    ],
  },
  {
    id: 'elim', name: 'Elim', kind: 'city', region: 'egypt', area: 'Wilderness of Sinai', today: 'Sinai, Egypt', tier: 3, site: 'uncertain', ob: 'Elim',
    facts: [
      { t: 'ot', text: 'Israel camped here beside twelve springs and seventy palm trees.', ref: 'Exodus 15:27', q: 'Where did Israel camp beside twelve springs and seventy palm trees?' },
    ],
  },
  {
    id: 'rephidim', name: 'Rephidim', kind: 'city', region: 'egypt', area: 'Wilderness of Sinai', today: 'Sinai, Egypt', tier: 3, site: 'uncertain', ob: 'Rephidim',
    facts: [
      { t: 'ot', text: 'Moses struck a rock here and water came out for the people.', ref: 'Exodus 17:1-7' },
      { t: 'ot', text: "Israel fought the Amalekites here, and won for as long as Moses's hands were held up.", ref: 'Exodus 17:8-13', q: "Where did Aaron and Hur hold up Moses's hands during a battle?" },
    ],
  },
  {
    id: 'mount-sinai', name: 'Mount Sinai', aka: 'Horeb', kind: 'mountain', region: 'egypt', area: 'Wilderness of Sinai', today: 'Sinai, Egypt', tier: 1, site: 'traditional', ob: 'Mount Sinai',
    facts: [
      { t: 'ot', text: 'God spoke to Moses from a burning bush here.', ref: 'Exodus 3:1-6', q: 'At which mountain did Moses see the burning bush?' },
      { t: 'ot', text: 'Moses received the Ten Commandments here.', ref: 'Exodus 19:20; 20:1-17', q: 'On which mountain did Moses receive the Ten Commandments?' },
      { t: 'ot', text: 'Elijah heard "a still small voice" here.', ref: '1 Kings 19:8-13' },
    ],
  },
  {
    id: 'kadesh-barnea', name: 'Kadesh-barnea', kind: 'city', region: 'egypt', area: 'Wilderness of Zin', today: 'Sinai, Egypt', tier: 2, ob: 'Kadesh-barnea',
    facts: [
      { t: 'ot', text: 'Twelve spies were sent into Canaan from here. When the people heard their report they were afraid to go in, and Israel was turned back to wander for forty years.', ref: 'Numbers 13:25-33; 14:1-4, 32-34; 32:8; Deuteronomy 1:22-23', q: 'From which camp were the twelve spies sent into Canaan?' },
    ],
  },
  {
    id: 'ezion-geber', name: 'Ezion-geber', kind: 'city', region: 'egypt', area: 'Head of the Gulf of Aqaba', tier: 3, site: 'uncertain', ob: 'Ezion-geber',
    facts: [
      { t: 'ot', text: 'King Solomon built a fleet of ships here on the shore of the Red Sea.', ref: '1 Kings 9:26', q: 'At which port on the Red Sea did Solomon build ships?' },
    ],
  },
  {
    id: 'mount-hor', name: 'Mount Hor', kind: 'mountain', region: 'egypt', area: 'Edge of Edom', tier: 3, site: 'uncertain', ob: 'Mount Hor 1',
    facts: [
      { t: 'ot', text: 'Aaron died here, and his son Eleazar became priest after him.', ref: 'Numbers 20:22-29', q: 'On which mountain did Aaron die?' },
    ],
  },
  {
    id: 'midian', name: 'Midian', kind: 'region', region: 'egypt', area: 'East of the Gulf of Aqaba', today: 'North-west Arabia', tier: 2, site: 'traditional', ll: [35.6, 28.3], radius: 80,
    facts: [
      { t: 'ot', text: 'Moses fled here from Pharaoh, married Zipporah, and kept the flock of her father Jethro.', ref: 'Exodus 2:15-21; 3:1', q: 'To which land did Moses flee from Pharaoh?' },
    ],
  },
  {
    id: 'arabia', name: 'Arabia', kind: 'region', region: 'egypt', area: 'Desert lands east and south of Judea', tier: 3, ll: [37.6, 30.0], radius: 190,
    facts: [
      { t: 'nt', text: 'Paul wrote that he went away into Arabia after his conversion, before returning to Damascus.', ref: 'Galatians 1:17', q: 'Where did Paul say he went after his conversion, before returning to Damascus?' },
    ],
  },
  {
    id: 'ethiopia', name: 'Ethiopia', aka: 'Cush', kind: 'region', region: 'egypt', area: 'South of Egypt', today: 'Sudan (ancient Nubia)', tier: 3, ll: [32.6, 19.2], radius: 240,
    facts: [
      { t: 'ot', text: 'The Old Testament calls this land Cush. It marked the far southern end of the Persian empire, which stretched "from India to Ethiopia".', ref: 'Esther 1:1' },
      { t: 'nt', text: 'An official of its queen, Candace, was baptized by Philip on his way home.', ref: 'Acts 8:27-39', q: 'From which land did the official whom Philip baptized come?' },
    ],
  },
  {
    id: 'sheba', name: 'Sheba', kind: 'region', region: 'egypt', area: 'Far south of Arabia', today: 'Probably Yemen', tier: 2, site: 'uncertain', ll: [44.6, 15.5], radius: 170,
    facts: [
      { t: 'ot', text: 'Its queen travelled to Jerusalem to test Solomon with hard questions.', ref: '1 Kings 10:1-10', q: "Which land's queen came to test Solomon with hard questions?" },
    ],
  },
];
