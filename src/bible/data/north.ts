// Syria and Asia Minor: Damascus and Antioch, the towns of Paul's journeys, and the seven
// churches of Revelation.
import type { RawPlace } from '../types';

export const NORTH: RawPlace[] = [
  {
    id: 'damascus', name: 'Damascus', kind: 'city', region: 'north', area: 'Syria', today: 'Syria', tier: 1, ob: 'Damascus',
    facts: [
      { t: 'ot', text: 'Naaman, the army commander healed by Elisha, thought the rivers of Damascus better than the Jordan.', ref: '2 Kings 5:1, 9-12', q: "Which city's rivers did Naaman say were better than the Jordan?" },
      { t: 'nt', text: 'Saul was blinded by a light from heaven on the road here. In the city Ananias laid hands on him and he could see again.', ref: 'Acts 9:1-19', q: 'On the road to which city was Saul blinded by a light from heaven?' },
      { t: 'nt', text: 'Saul escaped from the city at night, lowered in a basket through the wall.', ref: 'Acts 9:22-25', q: 'From which city did Saul escape in a basket lowered through the wall?' },
    ],
  },
  {
    id: 'antioch', name: 'Antioch (Syria)', kind: 'city', region: 'north', area: 'Syria', today: 'Antakya, Turkey', tier: 1, ob: 'Antioch 1',
    facts: [
      { t: 'nt', text: 'The disciples were first called Christians here.', ref: 'Acts 11:26', q: 'In which city were the disciples first called Christians?' },
      { t: 'nt', text: 'The church here sent out Barnabas and Saul on the first missionary journey.', ref: 'Acts 13:1-3', q: "Which city's church sent out Barnabas and Saul?" },
    ],
  },
  {
    id: 'seleucia', name: 'Seleucia', kind: 'city', region: 'north', area: 'Syria', today: 'Turkey', tier: 3, ob: 'Seleucia',
    facts: [
      { t: 'nt', text: 'Barnabas and Saul sailed from this port for Cyprus.', ref: 'Acts 13:4', q: 'From which port did Barnabas and Saul sail for Cyprus?' },
    ],
  },
  {
    id: 'tarsus', name: 'Tarsus', kind: 'city', region: 'north', area: 'Cilicia', today: 'Turkey', tier: 2, ob: 'Tarsus',
    facts: [
      { t: 'nt', text: 'Paul was born here, "a citizen of no mean city".', ref: 'Acts 21:39; 22:3', q: 'In which city was Paul born?' },
    ],
  },
  {
    id: 'riblah', name: 'Riblah', kind: 'city', region: 'north', area: 'Land of Hamath', today: 'Syria', tier: 3, ob: 'Riblah 1',
    facts: [
      { t: 'ot', text: 'King Zedekiah was brought before the king of Babylon here after Jerusalem fell.', ref: '2 Kings 25:6', q: 'Where was King Zedekiah brought before the king of Babylon?' },
    ],
  },
  {
    id: 'lebanon', name: 'Lebanon', kind: 'mountain', region: 'north', area: 'North of Galilee', today: 'Lebanon', tier: 2, ll: [35.95, 34.15],
    facts: [
      { t: 'ot', text: "Cedar trees were cut here for Solomon's Temple and floated down the coast by sea.", ref: '1 Kings 5:6-9', q: "From which mountains came the cedar wood for Solomon's Temple?" },
    ],
  },
  {
    id: 'syria', name: 'Syria', aka: 'Aram', kind: 'region', region: 'north', area: 'North of the Holy Land', tier: 3, ll: [37.2, 34.7], radius: 170,
    facts: [
      { t: 'ot', text: 'The Old Testament also calls it Aram. Its kings in Damascus often fought with Israel.', ref: '1 Kings 20:1' },
      { t: 'nt', text: 'News of Jesus spread through all Syria.', ref: 'Matthew 4:24' },
    ],
  },
  {
    id: 'cyprus', name: 'Cyprus', kind: 'island', region: 'north', area: 'Island in the Great Sea', today: 'Cyprus', tier: 1, ll: [33.2, 35.0], radius: 95,
    facts: [
      { t: 'nt', text: 'The homeland of Barnabas.', ref: 'Acts 4:36', q: 'Which island was the homeland of Barnabas?' },
      { t: 'nt', text: 'Barnabas and Saul crossed it from Salamis to Paphos on the first journey.', ref: 'Acts 13:4-6' },
    ],
  },
  {
    id: 'salamis', name: 'Salamis', kind: 'city', region: 'north', area: 'Cyprus', today: 'Cyprus', tier: 3, ob: 'Salamis',
    facts: [
      { t: 'nt', text: 'Barnabas and Saul preached in the synagogues here, with John Mark as their helper.', ref: 'Acts 13:5', q: 'In which city of Cyprus did Barnabas and Saul first preach?' },
    ],
  },
  {
    id: 'paphos', name: 'Paphos', kind: 'city', region: 'north', area: 'Cyprus', today: 'Cyprus', tier: 3, ob: 'Paphos',
    facts: [
      { t: 'nt', text: 'The governor Sergius Paulus believed here, after the sorcerer who opposed Paul was struck blind for a time.', ref: 'Acts 13:6-12', q: 'In which city did the governor Sergius Paulus believe?' },
    ],
  },
  {
    id: 'perga', name: 'Perga', kind: 'city', region: 'north', area: 'Pamphylia', today: 'Turkey', tier: 3, ob: 'Perga',
    facts: [
      { t: 'nt', text: 'John Mark left Paul and Barnabas here and went back to Jerusalem.', ref: 'Acts 13:13', q: 'In which city did John Mark leave Paul and Barnabas?' },
    ],
  },
  {
    id: 'antioch-pisidia', name: 'Antioch of Pisidia', kind: 'city', region: 'north', area: 'Pisidia', today: 'Turkey', tier: 2, ob: 'Antioch 2',
    facts: [
      { t: 'nt', text: 'Paul preached in the synagogue here. Many believed, but he and Barnabas were driven out of the district.', ref: 'Acts 13:14-16, 42-50', q: 'In which city did Paul preach in the synagogue one Sabbath, and almost the whole city came to hear him the next?' },
    ],
  },
  {
    id: 'iconium', name: 'Iconium', kind: 'city', region: 'north', area: 'Lycaonia', today: 'Konya, Turkey', tier: 3, ob: 'Iconium',
    facts: [
      { t: 'nt', text: 'Paul and Barnabas spoke boldly here for a long time, then fled when they learned of a plan to stone them.', ref: 'Acts 14:1-6', q: 'From which city did Paul and Barnabas flee when they learned of a plan to stone them?' },
    ],
  },
  {
    id: 'lystra', name: 'Lystra', kind: 'city', region: 'north', area: 'Lycaonia', today: 'Turkey', tier: 2, ob: 'Lystra',
    facts: [
      { t: 'nt', text: 'After Paul healed a man who had never walked, the crowd took him and Barnabas for gods.', ref: 'Acts 14:8-18', q: 'In which city did a crowd take Paul and Barnabas for gods?' },
      { t: 'nt', text: 'Timothy, well spoken of by the believers here, joined Paul and became his companion.', ref: 'Acts 16:1-3', q: 'Timothy, who joined Paul, was well spoken of by the believers at Iconium and which other town?', tier: 3 },
    ],
  },
  {
    id: 'derbe', name: 'Derbe', kind: 'city', region: 'north', area: 'Lycaonia', today: 'Turkey', tier: 3, ob: 'Derbe',
    facts: [
      { t: 'nt', text: "The farthest town of Paul's first journey, where many became disciples.", ref: 'Acts 14:20-21', q: "Which town was the farthest point of Paul's first journey?" },
    ],
  },
  {
    id: 'troas', name: 'Troas', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 2, ob: 'Troas',
    facts: [
      { t: 'nt', text: 'Paul saw a vision here of a man of Macedonia asking for help.', ref: 'Acts 16:8-10', q: 'In which port did Paul see a vision of a man of Macedonia?' },
      { t: 'nt', text: 'A young man named Eutychus fell asleep and fell from a third-floor window here. He was taken up dead, but Paul went down to him, and he was brought back alive.', ref: 'Acts 20:6-12', q: 'In which city did Eutychus fall from a window?' },
    ],
  },
  {
    id: 'ephesus', name: 'Ephesus', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 1, ob: 'Ephesus',
    facts: [
      { t: 'nt', text: 'Paul taught here for more than two years.', ref: 'Acts 19:1, 8-10' },
      { t: 'nt', text: 'Silversmiths who made shrines of the goddess Artemis started a riot against Paul.', ref: 'Acts 19:23-41', q: 'In which city did the silversmiths start a riot against Paul?' },
      { t: 'nt', text: 'The first of the seven churches of Revelation, praised for its hard work but told it had left its first love.', ref: 'Revelation 2:1-7', q: 'Which of the seven churches was told it had left its first love?', tier: 2 },
    ],
  },
  {
    id: 'miletus', name: 'Miletus', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 3, ob: 'Miletus',
    facts: [
      { t: 'nt', text: 'Paul said farewell here to the elders of the church at Ephesus.', ref: 'Acts 20:17-38', q: 'In which city did Paul say farewell to the elders of Ephesus?' },
    ],
  },
  {
    id: 'smyrna', name: 'Smyrna', kind: 'city', region: 'north', area: 'Asia', today: 'Izmir, Turkey', tier: 3, ob: 'Smyrna',
    facts: [
      { t: 'nt', text: 'One of the seven churches of Revelation, poor and suffering, and told to be faithful.', ref: 'Revelation 2:8-11', q: 'Which of the seven churches was told, "Be faithful unto death"?' },
    ],
  },
  {
    id: 'pergamum', name: 'Pergamum', aka: 'Pergamos', kind: 'city', region: 'north', area: 'Asia', today: 'Bergama, Turkey', tier: 3, ob: 'Pergamum',
    facts: [
      { t: 'nt', text: 'One of the seven churches of Revelation, which held to its faith in a hard place.', ref: 'Revelation 2:12-17', q: 'Which of the seven churches was promised "hidden manna" and a white stone?' },
    ],
  },
  {
    id: 'thyatira', name: 'Thyatira', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 3, ob: 'Thyatira',
    facts: [
      { t: 'nt', text: 'Lydia, a seller of purple cloth who believed at Philippi, came from this city.', ref: 'Acts 16:14', q: 'From which city did Lydia, the seller of purple cloth, come?' },
      { t: 'nt', text: 'One of the seven churches of Revelation.', ref: 'Revelation 2:18-29' },
    ],
  },
  {
    id: 'sardis', name: 'Sardis', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 3, ob: 'Sardis',
    facts: [
      { t: 'nt', text: 'One of the seven churches of Revelation, told to wake up.', ref: 'Revelation 3:1-6', q: 'Which of the seven churches had a name for being alive, but was told it was dead?' },
    ],
  },
  {
    id: 'philadelphia', name: 'Philadelphia', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 3, ob: 'Philadelphia',
    facts: [
      { t: 'nt', text: 'One of the seven churches of Revelation, promised "an open door" that no one can shut.', ref: 'Revelation 3:7-13', q: 'Which of the seven churches was promised an open door that no one can shut?' },
    ],
  },
  {
    id: 'laodicea', name: 'Laodicea', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 2, ob: 'Laodicea',
    facts: [
      { t: 'nt', text: 'The last of the seven churches of Revelation, called lukewarm: neither cold nor hot.', ref: 'Revelation 3:14-22', q: 'Which of the seven churches was called lukewarm?' },
    ],
  },
  {
    id: 'colossae', name: 'Colossae', kind: 'city', region: 'north', area: 'Asia', today: 'Turkey', tier: 3, ob: 'Colossae',
    facts: [
      { t: 'nt', text: 'Paul wrote a letter to the church here.', ref: 'Colossians 1:1-2' },
    ],
  },
  {
    id: 'patmos', name: 'Patmos', kind: 'island', region: 'north', area: 'Island off Asia', today: 'Greece', tier: 2, ob: 'Patmos',
    facts: [
      { t: 'nt', text: 'John was on this island when he saw the visions written in Revelation.', ref: 'Revelation 1:9-11', q: 'On which island did John see the visions of Revelation?' },
    ],
  },
  {
    id: 'myra', name: 'Myra', kind: 'city', region: 'north', area: 'Lycia', today: 'Turkey', tier: 3, ob: 'Myra',
    facts: [
      { t: 'nt', text: 'Here the centurion moved Paul to a ship from Alexandria that was sailing for Italy.', ref: 'Acts 27:5-6', q: 'In which port did the centurion find a ship from Alexandria and put Paul on board?' },
    ],
  },
  {
    id: 'galatia', name: 'Galatia', kind: 'region', region: 'north', area: 'Middle of Asia Minor', today: 'Turkey', tier: 2, ll: [32.6, 39.2], radius: 150,
    facts: [
      { t: 'nt', text: 'Paul wrote a letter to the churches of this region.', ref: 'Galatians 1:1-2', q: 'Paul wrote one letter to the churches of a whole region. Which region?' },
      { t: 'nt', text: 'Paul travelled through it on his second and third journeys.', ref: 'Acts 16:6; 18:23' },
    ],
  },
  {
    id: 'asia', name: 'Asia (Roman province)', kind: 'region', region: 'north', area: 'West of Asia Minor', today: 'Turkey', tier: 2, ll: [28.3, 38.5], radius: 150,
    facts: [
      { t: 'nt', text: 'The Roman province around Ephesus. In two years everyone living there heard the message.', ref: 'Acts 19:10' },
      { t: 'nt', text: 'Revelation is addressed to seven churches in this province.', ref: 'Revelation 1:4, 11', q: 'The seven churches of Revelation were in which Roman province?' },
    ],
  },
  {
    id: 'cilicia', name: 'Cilicia', kind: 'region', region: 'north', area: 'South-east of Asia Minor', today: 'Turkey', tier: 3, ll: [34.9, 37.0], radius: 110,
    facts: [
      { t: 'nt', text: "The region of Tarsus, Paul's home city.", ref: 'Acts 21:39', q: "Tarsus, Paul's home, was a city of which region?" },
    ],
  },
];
