// The East: Mesopotamia, Assyria, Babylonia and Persia. Abraham's first home, and the lands of
// the exile and the return.
import type { RawPlace } from '../types';

export const EAST: RawPlace[] = [
  {
    id: 'ur', name: 'Ur', kind: 'city', region: 'east', area: 'Chaldea', today: 'Iraq', tier: 2, site: 'traditional', ob: 'Ur 1',
    facts: [
      { t: 'ot', text: "Abram's family set out from Ur of the Chaldeans to go to Canaan.", ref: 'Genesis 11:27-31', q: "From which city did Abram's family first set out?" },
    ],
  },
  {
    id: 'haran', name: 'Haran', kind: 'city', region: 'east', area: 'Upper Mesopotamia', today: 'Turkey', tier: 2, ob: 'Haran',
    facts: [
      { t: 'ot', text: "Abram's family settled here on the way. From here he went on to Canaan at God's call.", ref: 'Genesis 11:31-32; 12:1-5', q: "In which city did Abram's family settle on the way to Canaan?" },
      { t: 'ot', text: 'Jacob fled here to his uncle Laban, worked for him, and married Leah and Rachel.', ref: 'Genesis 27:43; 29:4-6, 15-30', q: 'To which city did Jacob flee to his uncle Laban?' },
    ],
  },
  {
    id: 'babylon', name: 'Babylon', aka: 'Babel', kind: 'city', region: 'east', area: 'Babylonia', today: 'Iraq', tier: 1, ob: 'Babylon 1',
    facts: [
      { t: 'ot', text: 'Genesis tells how people began a tower here to reach the heavens, and their language was confused.', ref: 'Genesis 11:1-9', q: 'Where did people begin to build a tower to reach the heavens?' },
      { t: 'ot', text: 'King Nebuchadnezzar carried the people of Judah into exile here.', ref: '2 Kings 24:10-16; 25:8-11', q: 'To which city were the people of Judah taken into exile?' },
      { t: 'ot', text: 'Daniel served at the royal court here.', ref: 'Daniel 1:1-6; 2:48', q: "In which city did Daniel serve at the king's court?" },
      { t: 'nt', text: "Matthew counts the ancestors of Jesus in three parts, the second ending at the exile to Babylon.", ref: 'Matthew 1:17' },
    ],
  },
  {
    id: 'nineveh', name: 'Nineveh', kind: 'city', region: 'east', area: 'Assyria', today: 'Iraq', tier: 1, ob: 'Nineveh',
    facts: [
      { t: 'ot', text: 'Jonah was sent to warn this great city, and its people turned from their evil ways.', ref: 'Jonah 3:1-10', q: 'Which great city changed its ways at the preaching of Jonah?' },
      { t: 'ot', text: 'The capital of Assyria, home of King Sennacherib.', ref: '2 Kings 19:36' },
      { t: 'nt', text: 'Jesus recalled how the people of Nineveh repented at the preaching of Jonah.', ref: 'Matthew 12:41' },
    ],
  },
  {
    id: 'susa', name: 'Susa', aka: 'Shushan', kind: 'city', region: 'east', area: 'Persia', today: 'Iran', tier: 2, ob: 'Susa',
    facts: [
      { t: 'ot', text: 'Esther became queen in the palace here.', ref: 'Esther 2:5-8, 16-17', q: 'In which Persian city did Esther become queen?' },
      { t: 'ot', text: "Nehemiah was the king's cupbearer here when he heard that the walls of Jerusalem lay in ruins.", ref: 'Nehemiah 1:1-3, 11', q: "In which city was Nehemiah serving the king when he heard about Jerusalem's walls?" },
    ],
  },
  {
    id: 'ecbatana', name: 'Ecbatana', aka: 'Achmetha', kind: 'city', region: 'east', area: 'Media', today: 'Hamadan, Iran', tier: 3, ob: 'Ecbatana',
    facts: [
      { t: 'ot', text: "A scroll with King Cyrus's order to rebuild the Temple was found in the palace here.", ref: 'Ezra 6:1-3', q: "In which city was the scroll with Cyrus's order to rebuild the Temple found?" },
    ],
  },
  {
    id: 'carchemish', name: 'Carchemish', kind: 'city', region: 'east', area: 'On the Euphrates', today: 'Border of Turkey and Syria', tier: 3, ob: 'Carchemish',
    facts: [
      { t: 'ot', text: 'King Nebuchadnezzar of Babylon defeated the army of Pharaoh Necho here.', ref: 'Jeremiah 46:2', q: 'At which city on the Euphrates did Nebuchadnezzar defeat Pharaoh Necho?' },
    ],
  },
  {
    id: 'euphrates', name: 'River Euphrates', kind: 'water', region: 'east', area: 'Mesopotamia', tier: 1, ll: [40.6, 34.7], radius: 220, shape: 'river:Euphrates',
    facts: [
      { t: 'ot', text: 'One of the four rivers that Genesis names flowing from Eden.', ref: 'Genesis 2:10-14' },
      { t: 'ot', text: "God promised Abram's descendants the land \"from the river of Egypt to the great river, the river Euphrates\".", ref: 'Genesis 15:18', q: 'Which "great river" marked the far edge of the land promised to Abram?' },
    ],
  },
  {
    id: 'tigris', name: 'River Tigris', aka: 'Hiddekel', kind: 'water', region: 'east', area: 'Mesopotamia', tier: 2, ll: [44.1, 34.2], radius: 200, shape: 'river:Tigris',
    facts: [
      { t: 'ot', text: 'Genesis names it among the four rivers flowing from Eden.', ref: 'Genesis 2:14' },
      { t: 'ot', text: 'Daniel saw a vision as he stood on its bank.', ref: 'Daniel 10:4-7', q: 'On the bank of which river did Daniel see a vision of a man clothed in linen?' },
    ],
  },
  {
    id: 'chebar', name: 'River Chebar', kind: 'water', region: 'east', area: 'Babylonia', today: 'Iraq', tier: 3, site: 'uncertain', ob: 'Chebar', radius: 30,
    facts: [
      { t: 'ot', text: 'Ezekiel was among the exiles by this river when he saw visions of God.', ref: 'Ezekiel 1:1-3', q: 'By which river in Babylonia did Ezekiel see visions of God?' },
    ],
  },
  {
    id: 'ararat', name: 'Mountains of Ararat', kind: 'mountain', region: 'east', area: 'Ararat', today: 'Eastern Turkey', tier: 1, site: 'traditional', ob: 'Ararat',
    facts: [
      { t: 'ot', text: "Noah's ark came to rest on the mountains of Ararat as the flood went down.", ref: 'Genesis 8:4', q: "Where did Noah's ark come to rest?" },
    ],
  },
  {
    id: 'assyria', name: 'Assyria', kind: 'region', region: 'east', area: 'Upper Tigris', today: 'Northern Iraq', tier: 2, ll: [43.2, 36.2], radius: 130,
    facts: [
      { t: 'ot', text: 'Its armies conquered the northern kingdom of Israel and carried its people away.', ref: '2 Kings 17:5-6, 23', q: 'Which empire conquered the northern kingdom of Israel?' },
    ],
  },
  {
    id: 'persia', name: 'Persia', kind: 'region', region: 'east', area: 'East of the Persian Gulf', today: 'Iran', tier: 2, ll: [52.6, 30.6], radius: 250,
    facts: [
      { t: 'ot', text: 'Cyrus, king of Persia, let the exiles return home to rebuild the Temple in Jerusalem.', ref: 'Ezra 1:1-4', q: "Which kingdom's ruler, Cyrus, let the exiles go home to rebuild the Temple?" },
    ],
  },
  {
    id: 'media', name: 'Media', kind: 'region', region: 'east', area: 'North of Persia', today: 'North-west Iran', tier: 3, ll: [48.6, 35.4], radius: 170,
    facts: [
      { t: 'ot', text: 'The Medes shared an empire with the Persians, and "the law of the Medes and Persians" could not be changed.', ref: 'Daniel 6:8, 12, 15' },
      { t: 'nt', text: 'People from Media were in Jerusalem on the day of Pentecost.', ref: 'Acts 2:9' },
    ],
  },
  {
    id: 'mesopotamia', name: 'Mesopotamia', kind: 'region', region: 'east', area: 'Between the Euphrates and the Tigris', today: 'Iraq and Syria', tier: 2, ll: [41.0, 35.7], radius: 190,
    facts: [
      { t: 'ot', text: "Abraham's servant travelled here to find a wife for Isaac, and met Rebekah at a well.", ref: 'Genesis 24:10-20', q: "To which land did Abraham's servant travel to find a wife for Isaac?" },
      { t: 'nt', text: 'Stephen said that God appeared to Abraham while he was still here.', ref: 'Acts 7:2' },
    ],
  },
];
