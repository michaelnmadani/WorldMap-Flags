// Greece, Rome and the West: the cities Paul visited in Macedonia and Achaia, and the voyage
// that took him to Rome.
import type { RawPlace } from '../types';

export const WEST: RawPlace[] = [
  {
    id: 'philippi', name: 'Philippi', kind: 'city', region: 'west', area: 'Macedonia', today: 'Greece', tier: 2, ob: 'Philippi',
    facts: [
      { t: 'nt', text: 'Lydia and her household were baptized here.', ref: 'Acts 16:12-15' },
      { t: 'nt', text: 'Paul and Silas were singing in prison at midnight when an earthquake opened the doors, and the jailer believed.', ref: 'Acts 16:12, 23-34', q: 'In which city did an earthquake open the prison where Paul and Silas were singing?' },
    ],
  },
  {
    id: 'thessalonica', name: 'Thessalonica', kind: 'city', region: 'west', area: 'Macedonia', today: 'Thessaloniki, Greece', tier: 2, ob: 'Thessalonica',
    facts: [
      { t: 'nt', text: 'Paul reasoned in the synagogue here for three Sabbaths, and a crowd then attacked the house of Jason.', ref: 'Acts 17:1-9', q: "In which city was Jason's house attacked because he had welcomed Paul?" },
    ],
  },
  {
    id: 'berea', name: 'Berea', kind: 'city', region: 'west', area: 'Macedonia', today: 'Greece', tier: 3, ob: 'Berea',
    facts: [
      { t: 'nt', text: 'The people here searched the Scriptures every day to see whether what Paul said was true.', ref: 'Acts 17:10-12', q: 'In which city did the people search the Scriptures every day to test what Paul said?' },
    ],
  },
  {
    id: 'athens', name: 'Athens', kind: 'city', region: 'west', area: 'Achaia', today: 'Greece', tier: 1, ob: 'Athens',
    facts: [
      { t: 'nt', text: 'Paul spoke at the Areopagus about an altar he had seen "to the unknown god".', ref: 'Acts 17:16-34', q: 'In which city did Paul find an altar "to the unknown god"?' },
    ],
  },
  {
    id: 'corinth', name: 'Corinth', kind: 'city', region: 'west', area: 'Achaia', today: 'Greece', tier: 1, ob: 'Corinth',
    facts: [
      { t: 'nt', text: 'Paul stayed a year and a half, making tents with Aquila and Priscilla.', ref: 'Acts 18:1-11', q: 'In which city did Paul make tents with Aquila and Priscilla?' },
      { t: 'nt', text: 'Paul later wrote two letters to the church here.', ref: '1 Corinthians 1:1-2; 2 Corinthians 1:1' },
    ],
  },
  {
    id: 'cenchreae', name: 'Cenchreae', aka: 'Cenchrea', kind: 'city', region: 'west', area: 'Achaia', today: 'Greece', tier: 3, ob: 'Cenchreae',
    facts: [
      { t: 'nt', text: 'The eastern port of Corinth, where Phoebe served the church.', ref: 'Romans 16:1', q: 'At which port near Corinth did Phoebe serve the church?' },
    ],
  },
  {
    id: 'macedonia', name: 'Macedonia', kind: 'region', region: 'west', area: 'North of Greece', today: 'Northern Greece', tier: 2, ll: [22.7, 40.95], radius: 120,
    facts: [
      { t: 'nt', text: 'After his vision at Troas, Paul crossed the sea to bring the message here.', ref: 'Acts 16:9-12', q: 'To which region was Paul called in a vision at Troas?' },
    ],
  },
  {
    id: 'achaia', name: 'Achaia', kind: 'region', region: 'west', area: 'South of Greece', today: 'Southern Greece', tier: 3, ll: [22.3, 37.85], radius: 110,
    facts: [
      { t: 'nt', text: 'The Roman province of southern Greece. Its governor Gallio refused to judge Paul.', ref: 'Acts 18:12-16', q: 'Gallio, who refused to judge Paul at Corinth, governed which province?' },
    ],
  },
  {
    id: 'crete', name: 'Crete', kind: 'island', region: 'west', area: 'Island in the Great Sea', today: 'Greece', tier: 2, ll: [24.9, 35.2], radius: 120,
    facts: [
      { t: 'nt', text: 'Paul left Titus here to put things in order and appoint elders.', ref: 'Titus 1:5', q: 'On which island did Paul leave Titus?' },
      { t: 'nt', text: "Paul's ship sheltered along its south coast on the voyage to Rome.", ref: 'Acts 27:7-13' },
    ],
  },
  {
    id: 'fair-havens', name: 'Fair Havens', kind: 'city', region: 'west', area: 'Crete', today: 'Greece', tier: 3, ob: 'Fair Havens',
    facts: [
      { t: 'nt', text: "Paul warned the ship's officers here not to sail on, but they did, and met a storm.", ref: 'Acts 27:8-15', q: 'At which harbour in Crete did Paul warn against sailing on?' },
    ],
  },
  {
    id: 'malta', name: 'Malta', aka: 'Melita', kind: 'island', region: 'west', area: 'Island south of Sicily', today: 'Malta', tier: 1, ob: 'Malta', radius: 18,
    facts: [
      { t: 'nt', text: 'Paul was shipwrecked here, and all 276 people on board reached land safely.', ref: 'Acts 27:37-44; 28:1', q: 'On which island was Paul shipwrecked?' },
      { t: 'nt', text: "A snake fastened on Paul's hand as he fed a fire, and he was unharmed.", ref: 'Acts 28:1-6' },
    ],
  },
  {
    id: 'syracuse', name: 'Syracuse', kind: 'city', region: 'west', area: 'Sicily', today: 'Italy', tier: 3, ob: 'Syracuse',
    facts: [
      { t: 'nt', text: "Paul's ship stopped here for three days on the way from Malta to Italy.", ref: 'Acts 28:12', q: "At which city of Sicily did Paul's ship stop for three days?" },
    ],
  },
  {
    id: 'puteoli', name: 'Puteoli', kind: 'city', region: 'west', area: 'Italy', today: 'Pozzuoli, Italy', tier: 3, ob: 'Puteoli',
    facts: [
      { t: 'nt', text: 'Paul landed here in Italy and stayed a week with believers before going on to Rome.', ref: 'Acts 28:13-14', q: 'At which port in Italy did Paul stay seven days with believers before going on to Rome?' },
    ],
  },
  {
    id: 'rome', name: 'Rome', kind: 'city', region: 'west', area: 'Italy', today: 'Italy', tier: 1, ob: 'Rome',
    facts: [
      { t: 'nt', text: 'Paul lived here for two years under guard in his own rented house, teaching all who came.', ref: 'Acts 28:16, 30-31', q: 'In which city did Paul live for two years in his own rented house, under guard, teaching all who came?' },
      { t: 'nt', text: 'Paul wrote a letter to the believers here before he had visited them.', ref: 'Romans 1:7-13' },
      { t: 'nt', text: 'The emperor Claudius ordered all Jews to leave the city, among them Aquila and Priscilla.', ref: 'Acts 18:2' },
    ],
  },
  {
    id: 'italy', name: 'Italy', kind: 'region', region: 'west', area: 'Heart of the Roman empire', today: 'Italy', tier: 2, ll: [13.2, 42.4], radius: 210,
    facts: [
      { t: 'nt', text: 'Paul was sent here by ship as a prisoner, to stand before Caesar.', ref: 'Acts 25:11-12; 27:1', q: 'To which land was Paul sent by ship as a prisoner, to stand before Caesar?' },
    ],
  },
  {
    id: 'spain', name: 'Spain', kind: 'region', region: 'west', area: 'Far west of the Roman world', today: 'Spain', tier: 3, ll: [-4.0, 40.0], radius: 320,
    facts: [
      { t: 'nt', text: 'Paul wrote that he hoped to travel on to Spain after visiting Rome.', ref: 'Romans 15:23-28', q: 'To which land in the far west did Paul hope to travel after Rome?' },
    ],
  },
  {
    id: 'illyricum', name: 'Illyricum', kind: 'region', region: 'west', area: 'East shore of the Adriatic', today: 'The western Balkans', tier: 3, ll: [18.0, 43.7], radius: 150,
    facts: [
      { t: 'nt', text: 'Paul wrote that he had preached the gospel from Jerusalem all the way round to Illyricum.', ref: 'Romans 15:19', q: 'Paul said he had preached from Jerusalem all the way round to which land?' },
    ],
  },
  {
    id: 'cyrene', name: 'Cyrene', kind: 'city', region: 'west', area: 'North Africa', today: 'Libya', tier: 2, ob: 'Cyrene',
    facts: [
      { t: 'nt', text: 'Simon, who was made to carry the cross of Jesus, came from here.', ref: 'Mark 15:21', q: 'Which city did Simon, who carried the cross of Jesus, come from?' },
      { t: 'nt', text: 'People from the parts of Libya near Cyrene heard the disciples at Pentecost.', ref: 'Acts 2:1-11' },
    ],
  },
  {
    id: 'great-sea', name: 'The Great Sea', aka: 'Mediterranean Sea', kind: 'water', region: 'west', area: 'West of the Holy Land', tier: 1, ll: [20.0, 34.6], radius: 520,
    facts: [
      { t: 'ot', text: 'The Old Testament calls the Mediterranean the Great Sea. It was the western border of the promised land.', ref: 'Numbers 34:6', q: 'Which sea formed the western border of the promised land?' },
      { t: 'nt', text: "Paul's journeys crossed it again and again by ship.", ref: 'Acts 13:4; 21:1-3' },
    ],
  },
  {
    id: 'adria', name: 'Sea of Adria', kind: 'water', region: 'west', area: 'Between Crete and Sicily', tier: 3, ll: [18.6, 35.9], radius: 260,
    facts: [
      { t: 'nt', text: "On the fourteenth night of the storm Paul's ship was being driven across this sea. In his day the name covered the open water between Crete and Sicily.", ref: 'Acts 27:27', q: "Across which sea was Paul's ship driven on the fourteenth night of the storm?" },
    ],
  },
  {
    id: 'tarshish', name: 'Tarshish', kind: 'city', region: 'west', area: 'Far across the Great Sea', today: 'Perhaps southern Spain', tier: 3, site: 'uncertain', ob: 'Tarshish 1',
    facts: [
      { t: 'ot', text: 'Jonah tried to flee here by ship, far across the sea, instead of going to Nineveh.', ref: 'Jonah 1:3', q: 'To which far-off place did Jonah try to flee by ship?' },
    ],
  },
];
