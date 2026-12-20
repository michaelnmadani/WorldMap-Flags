// The Holy Land: Canaan, Israel and Judah in the Old Testament; Galilee, Samaria and Judea in the
// New. Every line says what the Bible tells of the place, in the app's own words, with where to
// read it. Positions come from the geocoding data named in `ob` (see scripts/build-bible-coords.ts).
import type { RawPlace } from '../types';

export const HOLY_LAND: RawPlace[] = [
  // ------------------------------------------------------------ Jerusalem and the hills of Judah
  {
    id: 'jerusalem', name: 'Jerusalem', kind: 'city', region: 'holyland', area: 'Hill country of Judah', tier: 1, ob: 'Jerusalem',
    facts: [
      { t: 'ot', text: 'King David took the stronghold of Zion and made Jerusalem his capital.', ref: '2 Samuel 5:6-9', q: 'Which city did David capture and make his capital?' },
      { t: 'ot', text: 'Solomon built the Temple here, on Mount Moriah.', ref: '2 Chronicles 3:1', q: 'In which city did Solomon build the Temple?' },
      { t: 'ot', text: 'The Babylonians burned the city and its Temple and carried the people away.', ref: '2 Kings 25:8-11' },
      { t: 'nt', text: 'Jesus rode into the city on a donkey while crowds spread branches on the road.', ref: 'Matthew 21:1-11', q: 'Which city did Jesus ride into on a donkey while crowds spread branches on the road?' },
      { t: 'nt', text: 'On the day of Pentecost the Holy Spirit came upon the disciples here.', ref: 'Acts 2:1-5', q: 'In which city were the disciples on the day of Pentecost?' },
    ],
  },
  {
    id: 'bethlehem', name: 'Bethlehem', kind: 'city', region: 'holyland', area: 'Hill country of Judah', tier: 1, ob: 'Bethlehem 1',
    facts: [
      { t: 'ot', text: 'Ruth came here with Naomi and gathered grain in the fields of Boaz.', ref: 'Ruth 1:22; 2:1-3', q: 'In which town did Ruth gather grain in the fields of Boaz?' },
      { t: 'ot', text: 'Samuel anointed the shepherd boy David here to be king.', ref: '1 Samuel 16:1-13', q: 'In which town did Samuel anoint the shepherd boy David?' },
      { t: 'nt', text: 'Jesus was born here and laid in a manger.', ref: 'Luke 2:4-7', q: 'In which town was Jesus born?' },
      { t: 'nt', text: 'Wise men from the east followed a star here.', ref: 'Matthew 2:1-11', q: 'To which town did the wise men follow a star?' },
    ],
  },
  {
    id: 'hebron', name: 'Hebron', kind: 'city', region: 'holyland', area: 'Hill country of Judah', tier: 2, ob: 'Hebron',
    facts: [
      { t: 'ot', text: 'Abram settled at Mamre here and built an altar.', ref: 'Genesis 13:18' },
      { t: 'ot', text: 'Abraham bought the cave of Machpelah here as a burial place for Sarah.', ref: 'Genesis 23:17-20', q: 'Near which city did Abraham buy a cave as a burial place for Sarah?' },
      { t: 'ot', text: 'The men of Judah anointed David king here, and he reigned here for seven and a half years.', ref: '2 Samuel 2:1-4, 11', q: 'In which city did the men of Judah make David their king?' },
    ],
  },
  {
    id: 'beersheba', name: 'Beersheba', kind: 'city', region: 'holyland', area: 'The Negev', tier: 2, ob: 'Beersheba 1',
    facts: [
      { t: 'ot', text: 'Abraham and Abimelech swore an oath beside a well here, which gave the place its name.', ref: 'Genesis 21:27-33', q: 'Where did Abraham and Abimelech swear an oath beside a well?' },
      { t: 'ot', text: '"From Dan to Beersheba" was a way of saying the whole land, from north to south.', ref: 'Judges 20:1' },
    ],
  },
  {
    id: 'bethel', name: 'Bethel', kind: 'city', region: 'holyland', area: 'Hill country of Ephraim', tier: 2, ob: 'Bethel 1',
    facts: [
      { t: 'ot', text: 'Jacob dreamed here of a ladder reaching to heaven, and named the place Bethel, "house of God".', ref: 'Genesis 28:10-19', q: 'Where did Jacob dream of a ladder reaching to heaven?' },
      { t: 'ot', text: 'King Jeroboam set up a golden calf here.', ref: '1 Kings 12:28-29' },
    ],
  },
  {
    id: 'jericho', name: 'Jericho', kind: 'city', region: 'holyland', area: 'Jordan valley', tier: 1, ob: 'Jericho 1',
    facts: [
      { t: 'ot', text: 'Its walls fell after the Israelites marched round the city for seven days.', ref: 'Joshua 6:1-20', q: "Which city's walls fell after the Israelites marched round it for seven days?" },
      { t: 'nt', text: 'Zacchaeus the tax collector climbed a sycamore tree here to see Jesus.', ref: 'Luke 19:1-10', q: 'In which town did Zacchaeus climb a tree to see Jesus?' },
      { t: 'nt', text: 'Jesus healed blind Bartimaeus by the roadside.', ref: 'Mark 10:46-52', q: 'Near which town did Jesus heal blind Bartimaeus?' },
    ],
  },
  {
    id: 'gilgal', name: 'Gilgal', kind: 'city', region: 'holyland', area: 'Jordan valley', tier: 3, site: 'uncertain', ob: 'Gilgal 1',
    facts: [
      { t: 'ot', text: "Israel's first camp after crossing the Jordan, where Joshua set up twelve stones taken from the river.", ref: 'Joshua 4:19-20', q: 'Where did Joshua set up twelve stones taken from the Jordan?' },
    ],
  },
  {
    id: 'ai', name: 'Ai', kind: 'city', region: 'holyland', area: 'Hill country of Ephraim', tier: 3, site: 'uncertain', ob: 'Ai 1',
    facts: [
      { t: 'ot', text: 'Israel was driven back from here at first, then took the city with an ambush.', ref: 'Joshua 7:2-5; 8:1-22', q: 'Which city did Joshua take by setting an ambush behind it?' },
    ],
  },
  {
    id: 'gibeon', name: 'Gibeon', kind: 'city', region: 'holyland', area: 'Hill country of Benjamin', tier: 3, ob: 'Gibeon',
    facts: [
      { t: 'ot', text: 'Its people tricked Joshua into a peace treaty by pretending to have come from far away.', ref: 'Joshua 9:3-15', q: "Which city's people tricked Joshua into a treaty by wearing worn-out clothes?" },
      { t: 'ot', text: 'Solomon asked God for wisdom here in a dream.', ref: '1 Kings 3:4-12', q: 'Where did Solomon ask for wisdom in a dream?' },
    ],
  },
  {
    id: 'shiloh', name: 'Shiloh', kind: 'city', region: 'holyland', area: 'Hill country of Ephraim', tier: 2, ob: 'Shiloh',
    facts: [
      { t: 'ot', text: 'The tabernacle was set up here after Israel entered the land.', ref: 'Joshua 18:1' },
      { t: 'ot', text: 'Hannah brought her son Samuel here to serve under Eli the priest.', ref: '1 Samuel 1:24-28', q: 'Where did Hannah bring the boy Samuel to serve in the house of the Lord?' },
    ],
  },
  {
    id: 'shechem', name: 'Shechem', kind: 'city', region: 'holyland', area: 'Hill country of Ephraim', tier: 2, ob: 'Shechem',
    facts: [
      { t: 'ot', text: "Abram's first stop in Canaan, where God promised the land to his descendants.", ref: 'Genesis 12:6-7', q: 'Where in Canaan did Abram first stop and build an altar?' },
      { t: 'ot', text: 'Joshua gathered the tribes here to renew their covenant with God.', ref: 'Joshua 24:1, 14-25', q: 'Where did Joshua gather the tribes at the end of his life to renew the covenant?' },
    ],
  },
  {
    id: 'gibeah', name: 'Gibeah', kind: 'city', region: 'holyland', area: 'Hill country of Benjamin', tier: 3, ob: 'Gibeah 1',
    facts: [
      { t: 'ot', text: "The home of Saul, Israel's first king.", ref: '1 Samuel 10:26; 15:34', q: 'Which town was the home of King Saul?' },
    ],
  },
  {
    id: 'ramah', name: 'Ramah', kind: 'city', region: 'holyland', area: 'Hill country of Benjamin', tier: 3, ob: 'Ramah 1',
    facts: [
      { t: 'ot', text: 'The home of the prophet Samuel, where he judged Israel and was buried.', ref: '1 Samuel 7:15-17; 25:1', q: 'Which town was the home of the prophet Samuel?' },
    ],
  },
  {
    id: 'mizpah', name: 'Mizpah', kind: 'city', region: 'holyland', area: 'Hill country of Benjamin', tier: 3, ob: 'Mizpah 3',
    facts: [
      { t: 'ot', text: 'Samuel gathered Israel here, and Saul was chosen as king by lot.', ref: '1 Samuel 10:17-24', q: 'Where was Saul chosen as king by lot?' },
    ],
  },
  {
    id: 'anathoth', name: 'Anathoth', kind: 'city', region: 'holyland', area: 'Hill country of Benjamin', tier: 3, ob: 'Anathoth',
    facts: [
      { t: 'ot', text: 'The home town of the prophet Jeremiah.', ref: 'Jeremiah 1:1', q: 'Which town was the home of the prophet Jeremiah?' },
    ],
  },
  {
    id: 'tekoa', name: 'Tekoa', kind: 'city', region: 'holyland', area: 'Hill country of Judah', tier: 3, ob: 'Tekoa',
    facts: [
      { t: 'ot', text: 'The home of the prophet Amos, who kept sheep here.', ref: 'Amos 1:1', q: 'Which town was the home of the prophet Amos, a keeper of sheep?' },
    ],
  },
  {
    id: 'adullam', name: 'Adullam', kind: 'city', region: 'holyland', area: 'Lowlands of Judah', tier: 3, ob: 'Adullam',
    facts: [
      { t: 'ot', text: 'David hid in a cave here, and about four hundred men gathered to him.', ref: '1 Samuel 22:1-2', q: 'At which cave did about four hundred men gather to David?' },
    ],
  },
  {
    id: 'engedi', name: 'En-gedi', kind: 'city', region: 'holyland', area: 'Shore of the Dead Sea', tier: 2, ob: 'Engedi',
    facts: [
      { t: 'ot', text: "David spared Saul's life in a cave here, cutting off only the corner of his robe.", ref: '1 Samuel 24:1-7', q: "Where did David cut off the corner of Saul's robe in a cave?" },
    ],
  },
  {
    id: 'ziklag', name: 'Ziklag', kind: 'city', region: 'holyland', area: 'The Negev', tier: 3, site: 'uncertain', ob: 'Ziklag',
    facts: [
      { t: 'ot', text: 'King Achish gave this town to David. Raiders burned it, and David rescued everyone they had taken.', ref: '1 Samuel 27:5-6; 30:1-19', q: 'Which town, given to David by King Achish, was burned by raiders?' },
    ],
  },
  {
    id: 'valley-of-elah', name: 'Valley of Elah', kind: 'city', region: 'holyland', area: 'Lowlands of Judah', tier: 2, ob: 'Valley of Elah',
    facts: [
      { t: 'ot', text: 'David killed the giant Goliath here with a sling and a stone.', ref: '1 Samuel 17:2, 48-50', q: 'In which valley did David fight Goliath?' },
    ],
  },
  {
    id: 'lachish', name: 'Lachish', kind: 'city', region: 'holyland', area: 'Lowlands of Judah', tier: 3, ob: 'Lachish',
    facts: [
      { t: 'ot', text: 'The king of Assyria besieged it, and sent his officers from here to threaten Jerusalem.', ref: '2 Kings 18:13-17; 2 Chronicles 32:9', q: "From which city did the king of Assyria send his officers to threaten Jerusalem in Hezekiah's time?" },
    ],
  },
  {
    id: 'beth-shemesh', name: 'Beth-shemesh', kind: 'city', region: 'holyland', area: 'Lowlands of Judah', tier: 3, ob: 'Beth-shemesh 1',
    facts: [
      { t: 'ot', text: 'Two cows pulling a cart brought the ark back here from the Philistines.', ref: '1 Samuel 6:10-15', q: 'To which town did two cows bring the ark back from the Philistines?' },
    ],
  },
  {
    id: 'kiriath-jearim', name: 'Kiriath-jearim', kind: 'city', region: 'holyland', area: 'Hill country of Judah', tier: 3, ob: 'Kiriath-jearim',
    facts: [
      { t: 'ot', text: 'The ark was kept here in the house of Abinadab for many years, until David came to fetch it.', ref: '1 Samuel 7:1-2; 1 Chronicles 13:5-7', q: 'In which town was the ark kept for many years in the house of Abinadab?' },
    ],
  },
  {
    id: 'sodom', name: 'Sodom', kind: 'city', region: 'holyland', area: 'Plain of the Jordan', tier: 2, site: 'uncertain', ob: 'Sodom',
    facts: [
      { t: 'ot', text: "Lot chose to live here. Genesis says that Lot's family fled, and then the city was destroyed.", ref: 'Genesis 13:10-12; 19:15-26', q: 'In which city did Lot live before it was destroyed?' },
    ],
  },

  // ------------------------------------------------------------ In and around Jerusalem (New Testament)
  {
    id: 'bethany', name: 'Bethany', kind: 'city', region: 'holyland', area: 'Judea', tier: 2, ob: 'Bethany 1',
    facts: [
      { t: 'nt', text: 'The village of Mary, Martha and Lazarus, where Jesus raised Lazarus from the tomb.', ref: 'John 11:1, 38-44', q: 'In which village did Jesus raise Lazarus?' },
      { t: 'nt', text: 'A woman poured costly perfume on Jesus in the house of Simon the leper.', ref: 'Mark 14:3-9' },
    ],
  },
  {
    id: 'bethphage', name: 'Bethphage', kind: 'city', region: 'holyland', area: 'Judea', tier: 3, site: 'traditional', ob: 'Bethphage',
    facts: [
      { t: 'nt', text: 'Jesus sent two disciples from here to fetch the donkey he rode into Jerusalem.', ref: 'Matthew 21:1-7', q: 'According to Matthew, which village had Jesus reached when he sent two disciples to fetch a donkey?' },
    ],
  },
  {
    id: 'emmaus', name: 'Emmaus', kind: 'city', region: 'holyland', area: 'Judea', tier: 2, site: 'uncertain', ob: 'Emmaus',
    facts: [
      { t: 'nt', text: 'The risen Jesus walked with two disciples on the road here, and they knew him when he broke bread.', ref: 'Luke 24:13-35', q: 'On the road to which village did two disciples walk with the risen Jesus?' },
    ],
  },
  {
    id: 'gethsemane', name: 'Gethsemane', kind: 'city', region: 'holyland', area: 'Jerusalem', tier: 1, site: 'traditional', ob: 'Gethsemane', at: 'jerusalem',
    facts: [
      { t: 'nt', text: 'Jesus prayed here on the night he was arrested.', ref: 'Matthew 26:30, 36-50', q: 'To which place on the Mount of Olives did Jesus go to pray on the night he was arrested?' },
    ],
  },
  {
    id: 'golgotha', name: 'Golgotha', aka: 'Calvary', kind: 'city', region: 'holyland', area: 'Jerusalem', tier: 2, site: 'traditional', ob: 'Golgotha', at: 'jerusalem',
    facts: [
      { t: 'nt', text: 'Jesus was crucified here. The name means "the place of a skull".', ref: 'Matthew 27:33-37', q: 'At which place, whose name means "the place of a skull", was Jesus crucified?' },
    ],
  },
  {
    id: 'mount-of-olives', name: 'Mount of Olives', kind: 'mountain', region: 'holyland', area: 'Jerusalem', tier: 2, ob: 'Mount of Olives', at: 'jerusalem',
    facts: [
      { t: 'ot', text: 'David went up it weeping when he fled from his son Absalom.', ref: '2 Samuel 15:30' },
      { t: 'nt', text: 'Jesus sat here with his disciples, looking across at the Temple.', ref: 'Mark 13:3' },
      { t: 'nt', text: 'Acts says Jesus was taken up into heaven from here.', ref: 'Acts 1:9-12', q: 'From which hill does Acts say Jesus was taken up into heaven?' },
    ],
  },
  {
    id: 'bethesda', name: 'Pool of Bethesda', kind: 'city', region: 'holyland', area: 'Jerusalem', tier: 3, ob: 'Bethesda', at: 'jerusalem',
    facts: [
      { t: 'nt', text: 'Jesus healed a man here who had been ill for thirty-eight years.', ref: 'John 5:2-9', q: 'At which pool did Jesus heal a man who had been ill for thirty-eight years?' },
    ],
  },
  {
    id: 'siloam', name: 'Pool of Siloam', kind: 'city', region: 'holyland', area: 'Jerusalem', tier: 3, ob: 'Siloam', at: 'jerusalem',
    facts: [
      { t: 'nt', text: 'Jesus sent a man born blind to wash in this pool, and he came back able to see.', ref: 'John 9:1-11', q: 'In which pool did the man born blind wash and come back able to see?' },
    ],
  },

  // ------------------------------------------------------------ Samaria and the centre
  {
    id: 'samaria', name: 'Samaria (city)', kind: 'city', region: 'holyland', area: 'Hill country of Samaria', tier: 2, ob: 'Samaria 1',
    facts: [
      { t: 'ot', text: 'King Omri bought this hill and built the capital of the northern kingdom on it.', ref: '1 Kings 16:23-24', q: 'Which city did King Omri build as the capital of the northern kingdom?' },
      { t: 'ot', text: 'After a three-year siege it fell to Assyria, and its people were carried away.', ref: '2 Kings 17:5-6' },
      { t: 'nt', text: 'Philip preached here, and there was great joy in the city.', ref: 'Acts 8:5-8' },
    ],
  },
  {
    id: 'sychar', name: 'Sychar', kind: 'city', region: 'holyland', area: 'Samaria', tier: 2, ob: 'Sychar',
    facts: [
      { t: 'nt', text: "Jesus talked with a Samaritan woman at Jacob's well here.", ref: 'John 4:5-26', q: 'Near which town did Jesus talk with a Samaritan woman at a well?' },
    ],
  },
  {
    id: 'dothan', name: 'Dothan', kind: 'city', region: 'holyland', area: 'Hill country of Samaria', tier: 3, ob: 'Dothan',
    facts: [
      { t: 'ot', text: 'Joseph found his brothers here, and they sold him to traders on their way to Egypt.', ref: 'Genesis 37:17-28', q: "Where did Joseph's brothers sell him to passing traders?" },
      { t: 'ot', text: "Elisha's servant saw the hills here full of horses and chariots of fire.", ref: '2 Kings 6:13-17', q: "At which town did Elisha's servant see horses and chariots of fire on the hills?" },
    ],
  },
  {
    id: 'mount-gerizim', name: 'Mount Gerizim and Mount Ebal', kind: 'mountain', region: 'holyland', area: 'Hill country of Samaria', tier: 3, ob: 'Mount Gerizim',
    facts: [
      { t: 'ot', text: 'The tribes stood before these two mountains, six on each side, to hear the blessings and the curses of the law.', ref: 'Deuteronomy 27:11-13; Joshua 8:33-34', q: 'Before which two mountains did the tribes stand to hear the blessings and the curses?' },
    ],
  },

  // ------------------------------------------------------------ The coast
  {
    id: 'joppa', name: 'Joppa', kind: 'city', region: 'holyland', area: 'Coastal plain', tier: 1, ob: 'Joppa',
    facts: [
      { t: 'ot', text: 'Jonah boarded a ship for Tarshish here, trying to run away.', ref: 'Jonah 1:3', q: 'At which port did Jonah board a ship to run away?' },
      { t: 'nt', text: 'Peter raised Tabitha, also called Dorcas, to life here.', ref: 'Acts 9:36-42', q: 'In which town did Peter raise Tabitha, also called Dorcas?' },
      { t: 'nt', text: 'Peter saw a vision on a rooftop here before he visited Cornelius.', ref: 'Acts 10:5-16' },
    ],
  },
  {
    id: 'caesarea', name: 'Caesarea', kind: 'city', region: 'holyland', area: 'Coastal plain', tier: 2, ob: 'Caesarea',
    facts: [
      { t: 'nt', text: 'Peter visited the Roman centurion Cornelius here, and his household believed.', ref: 'Acts 10:1, 24-48', q: 'In which city did the centurion Cornelius live?' },
      { t: 'nt', text: 'Paul was held here for two years before being sent to Rome.', ref: 'Acts 23:33; 24:27', q: 'In which city was Paul kept a prisoner for two years under the governor Felix?', tier: 3 },
    ],
  },
  {
    id: 'lydda', name: 'Lydda', aka: 'Lod', kind: 'city', region: 'holyland', area: 'Coastal plain', tier: 3, ob: 'Lod',
    facts: [
      { t: 'nt', text: 'Peter healed Aeneas here, who had been in bed for eight years.', ref: 'Acts 9:32-35', q: 'In which town did Peter heal Aeneas?' },
    ],
  },
  {
    id: 'gaza', name: 'Gaza', kind: 'city', region: 'holyland', area: 'Philistia', tier: 2, ob: 'Gaza',
    facts: [
      { t: 'ot', text: 'Samson carried off the city gates, and later brought down the temple of Dagon here.', ref: 'Judges 16:1-3, 21-30', q: 'In which Philistine city did Samson bring down the temple of Dagon?' },
      { t: 'nt', text: 'Philip met an Ethiopian official on the desert road that led down here from Jerusalem.', ref: 'Acts 8:26-39' },
    ],
  },
  {
    id: 'ashdod', name: 'Ashdod', aka: 'Azotus', kind: 'city', region: 'holyland', area: 'Philistia', tier: 3, ob: 'Ashdod',
    facts: [
      { t: 'ot', text: 'The Philistines put the captured ark in the temple of Dagon here, and the idol fell on its face.', ref: '1 Samuel 5:1-5', q: 'In which city did the idol Dagon fall on its face before the ark?' },
      { t: 'nt', text: 'Philip was found here, and went on preaching in all the towns as far as Caesarea. The New Testament calls the town Azotus.', ref: 'Acts 8:40' },
    ],
  },
  {
    id: 'ashkelon', name: 'Ashkelon', kind: 'city', region: 'holyland', area: 'Philistia', tier: 3, ob: 'Ashkelon',
    facts: [
      { t: 'ot', text: 'One of the five chief cities of the Philistines.', ref: '1 Samuel 6:17' },
    ],
  },
  {
    id: 'gath', name: 'Gath', kind: 'city', region: 'holyland', area: 'Philistia', tier: 2, ob: 'Gath 1',
    facts: [
      { t: 'ot', text: 'The home of Goliath, the giant David fought.', ref: '1 Samuel 17:4', q: 'Which Philistine city did Goliath come from?' },
      { t: 'ot', text: 'David fled here from Saul and pretended to be mad before King Achish.', ref: '1 Samuel 21:10-15' },
    ],
  },
  {
    id: 'ekron', name: 'Ekron', kind: 'city', region: 'holyland', area: 'Philistia', tier: 3, ob: 'Ekron',
    facts: [
      { t: 'ot', text: 'The last Philistine city to hold the captured ark before it was sent back to Israel.', ref: '1 Samuel 5:10-11', q: 'Which was the last Philistine city to hold the captured ark?' },
    ],
  },

  // ------------------------------------------------------------ Galilee and the north
  {
    id: 'nazareth', name: 'Nazareth', kind: 'city', region: 'holyland', area: 'Galilee', tier: 1, ob: 'Nazareth',
    facts: [
      { t: 'nt', text: 'The angel Gabriel told Mary here that she would have a son.', ref: 'Luke 1:26-31', q: 'In which town did the angel Gabriel visit Mary?' },
      { t: 'nt', text: 'Jesus grew up here.', ref: 'Luke 2:39-40, 51-52', q: 'In which town did Jesus grow up?' },
    ],
  },
  {
    id: 'cana', name: 'Cana', kind: 'city', region: 'holyland', area: 'Galilee', tier: 2, site: 'uncertain', ob: 'Cana',
    facts: [
      { t: 'nt', text: 'Jesus turned water into wine at a wedding here, the first of his signs.', ref: 'John 2:1-11', q: 'In which village did Jesus turn water into wine?' },
    ],
  },
  {
    id: 'capernaum', name: 'Capernaum', kind: 'city', region: 'holyland', area: 'Galilee', tier: 1, ob: 'Capernaum',
    facts: [
      { t: 'nt', text: 'Jesus made his home here when he began to preach in Galilee.', ref: 'Matthew 4:13-17', q: "Which town by the lake became Jesus's home during his ministry?" },
      { t: 'nt', text: 'Four men lowered a paralysed man through the roof to Jesus.', ref: 'Mark 2:1-12', q: 'In which town was a paralysed man lowered through a roof to Jesus?' },
    ],
  },
  {
    id: 'bethsaida', name: 'Bethsaida', kind: 'city', region: 'holyland', area: 'Galilee', tier: 2, site: 'uncertain', ob: 'Bethsaida 1',
    facts: [
      { t: 'nt', text: 'The home town of Philip, Andrew and Peter.', ref: 'John 1:44', q: 'Which town was the home of Philip, Andrew and Peter?' },
      { t: 'nt', text: 'Jesus healed a blind man here.', ref: 'Mark 8:22-26' },
    ],
  },
  {
    id: 'chorazin', name: 'Chorazin', kind: 'city', region: 'holyland', area: 'Galilee', tier: 3, ob: 'Chorazin',
    facts: [
      { t: 'nt', text: 'Jesus said this town had seen his mighty works and still had not changed its ways.', ref: 'Matthew 11:20-21' },
    ],
  },
  {
    id: 'magdala', name: 'Magdala', kind: 'city', region: 'holyland', area: 'Galilee', tier: 3, ob: 'Magdala',
    facts: [
      { t: 'nt', text: 'The name of Mary Magdalene is thought to mean "Mary of Magdala".', ref: 'Luke 8:2' },
    ],
  },
  {
    id: 'tiberias', name: 'Tiberias', kind: 'city', region: 'holyland', area: 'Galilee', tier: 3, ob: 'Tiberias',
    facts: [
      { t: 'nt', text: 'A city on the lake, which John also calls the Sea of Tiberias. Boats from here came to the place where Jesus had fed the five thousand.', ref: 'John 6:1, 23' },
    ],
  },
  {
    id: 'nain', name: 'Nain', kind: 'city', region: 'holyland', area: 'Galilee', tier: 3, ob: 'Nain',
    facts: [
      { t: 'nt', text: "Jesus raised a widow's only son to life at the town gate.", ref: 'Luke 7:11-15', q: "At which town did Jesus raise a widow's only son?" },
    ],
  },
  {
    id: 'gerasenes', name: 'Country of the Gerasenes', aka: 'Country of the Gadarenes', kind: 'region', region: 'holyland', area: 'East shore of the lake', tier: 3, site: 'traditional', ll: [35.65, 32.826], radius: 6,
    facts: [
      { t: 'nt', text: 'Jesus healed a man here who called himself Legion, and a herd of pigs rushed into the lake. Some Bibles call it the country of the Gadarenes.', ref: 'Mark 5:1-20', q: 'On the far side of the lake, where did Jesus heal a man who called himself Legion?' },
    ],
  },
  {
    id: 'caesarea-philippi', name: 'Caesarea Philippi', kind: 'city', region: 'holyland', area: 'North of Galilee', tier: 2, ob: 'Caesarea Philippi',
    facts: [
      { t: 'nt', text: 'Near here Peter said to Jesus, "You are the Christ."', ref: 'Matthew 16:13-16', q: 'Near which town did Peter say to Jesus, "You are the Christ"?' },
    ],
  },
  {
    id: 'megiddo', name: 'Megiddo', kind: 'city', region: 'holyland', area: 'Valley of Jezreel', tier: 2, ob: 'Megiddo',
    facts: [
      { t: 'ot', text: 'King Josiah was killed here in battle against Pharaoh Necho.', ref: '2 Kings 23:29-30', q: 'Where was King Josiah killed in battle against Pharaoh Necho?' },
      { t: 'nt', text: 'The name Armageddon in Revelation is usually understood to mean "the hill of Megiddo".', ref: 'Revelation 16:16' },
    ],
  },
  {
    id: 'jezreel', name: 'Jezreel', kind: 'city', region: 'holyland', area: 'Valley of Jezreel', tier: 3, ob: 'Jezreel 2',
    facts: [
      { t: 'ot', text: "Naboth's vineyard lay beside King Ahab's palace here.", ref: '1 Kings 21:1-16', q: "In which town was Naboth's vineyard, which King Ahab wanted?" },
    ],
  },
  {
    id: 'shunem', name: 'Shunem', kind: 'city', region: 'holyland', area: 'Valley of Jezreel', tier: 3, ob: 'Shunem',
    facts: [
      { t: 'ot', text: 'A woman here made a room for Elisha, and he later restored her son to life.', ref: '2 Kings 4:8-37', q: 'In which town did a woman make a room for the prophet Elisha?' },
    ],
  },
  {
    id: 'dan', name: 'Dan', kind: 'city', region: 'holyland', area: 'Far north of Israel', tier: 2, ob: 'Dan',
    facts: [
      { t: 'ot', text: 'The northernmost city of Israel: "from Dan to Beersheba" meant the whole land.', ref: 'Judges 20:1' },
      { t: 'ot', text: 'King Jeroboam set up a golden calf here.', ref: '1 Kings 12:28-30', q: 'In which city in the far north did King Jeroboam set up a golden calf?' },
    ],
  },
  {
    id: 'hazor', name: 'Hazor', kind: 'city', region: 'holyland', area: 'Upper Galilee', tier: 3, ob: 'Hazor 1',
    facts: [
      { t: 'ot', text: 'Joshua defeated its king Jabin and burned the city, which had been the head of the kingdoms around it.', ref: 'Joshua 11:1, 10-11', q: 'Which northern city, once the head of the kingdoms around it, did Joshua burn?' },
    ],
  },
  {
    id: 'tyre', name: 'Tyre', kind: 'city', region: 'holyland', area: 'Phoenicia', tier: 2, ob: 'Tyre',
    facts: [
      { t: 'ot', text: "King Hiram of Tyre sent cedar wood for Solomon's Temple.", ref: '1 Kings 5:1-10', q: "Which city's king, Hiram, sent cedar wood for the Temple?" },
      { t: 'nt', text: 'Jesus healed the daughter of a Syrophoenician woman in this region.', ref: 'Mark 7:24-30' },
      { t: 'nt', text: 'Paul stayed a week with the disciples here on his way to Jerusalem.', ref: 'Acts 21:3-6' },
    ],
  },
  {
    id: 'sidon', name: 'Sidon', kind: 'city', region: 'holyland', area: 'Phoenicia', tier: 2, ob: 'Sidon',
    facts: [
      { t: 'ot', text: 'Jezebel, who married King Ahab, was the daughter of the king of the Sidonians.', ref: '1 Kings 16:31' },
      { t: 'nt', text: "Paul's ship put in here on the way to Rome, and he was allowed to visit his friends.", ref: 'Acts 27:3', q: 'At which port was Paul allowed to visit friends at the start of his voyage to Rome?' },
    ],
  },
  {
    id: 'zarephath', name: 'Zarephath', kind: 'city', region: 'holyland', area: 'Phoenicia', tier: 3, ob: 'Zarephath',
    facts: [
      { t: 'ot', text: 'A widow fed Elijah here during a drought, and her flour and oil did not run out.', ref: '1 Kings 17:8-16', q: "In which town did a widow's flour and oil not run out while Elijah stayed with her?" },
    ],
  },

  // ------------------------------------------------------------ East of the Jordan
  {
    id: 'bethany-beyond-jordan', name: 'Bethany beyond the Jordan', aka: 'Bethabara', kind: 'city', region: 'holyland', area: 'East bank of the Jordan', tier: 3, site: 'traditional', ob: 'Bethany 2',
    facts: [
      { t: 'nt', text: 'John the Baptist was baptizing here when he called Jesus "the Lamb of God". Some Bibles call the place Bethabara.', ref: 'John 1:28-29', q: 'Where was John the Baptist baptizing when he called Jesus "the Lamb of God"?' },
    ],
  },
  {
    id: 'penuel', name: 'Penuel', aka: 'Peniel', kind: 'city', region: 'holyland', area: 'East of the Jordan', tier: 3, site: 'uncertain', ob: 'Penuel',
    facts: [
      { t: 'ot', text: 'Jacob wrestled here through the night and was given the name Israel.', ref: 'Genesis 32:24-31', q: 'Where did Jacob wrestle through the night and receive the name Israel?' },
    ],
  },
  {
    id: 'jabesh-gilead', name: 'Jabesh-gilead', kind: 'city', region: 'holyland', area: 'Gilead', tier: 3, site: 'uncertain', ob: 'Jabesh-gilead',
    facts: [
      { t: 'ot', text: "Saul's first act as king was to rescue this town. Years later its men gave Saul burial.", ref: '1 Samuel 11:1-11; 31:11-13', q: 'Which town did Saul rescue from the Ammonites at the start of his reign?' },
    ],
  },
  {
    id: 'ramoth-gilead', name: 'Ramoth-gilead', kind: 'city', region: 'holyland', area: 'Gilead', tier: 3, ob: 'Ramoth-gilead',
    facts: [
      { t: 'ot', text: 'King Ahab went into battle here in disguise and was killed by an arrow.', ref: '1 Kings 22:29-37', q: 'At which town was King Ahab killed in battle?' },
    ],
  },
  {
    id: 'heshbon', name: 'Heshbon', kind: 'city', region: 'holyland', area: 'East of the Jordan', tier: 3, ob: 'Heshbon',
    facts: [
      { t: 'ot', text: 'The city of Sihon, king of the Amorites, whom Israel defeated on the way to the promised land.', ref: 'Numbers 21:21-26', q: 'Which city was the capital of Sihon, king of the Amorites?' },
    ],
  },
  {
    id: 'rabbah', name: 'Rabbah', kind: 'city', region: 'holyland', area: 'Ammon', today: 'Amman', tier: 3, ob: 'Rabbah 1',
    facts: [
      { t: 'ot', text: "The chief city of the Ammonites, besieged by David's army under Joab.", ref: '2 Samuel 11:1; 12:26-29', q: 'Which was the chief city of the Ammonites?' },
    ],
  },

  // ------------------------------------------------------------ Mountains
  {
    id: 'mount-carmel', name: 'Mount Carmel', kind: 'mountain', region: 'holyland', area: 'By the Great Sea', tier: 1, ob: 'Mount Carmel',
    facts: [
      { t: 'ot', text: 'Elijah challenged the prophets of Baal here, and fire fell on his offering.', ref: '1 Kings 18:19-39', q: 'On which mountain did Elijah challenge the prophets of Baal?' },
    ],
  },
  {
    id: 'mount-tabor', name: 'Mount Tabor', kind: 'mountain', region: 'holyland', area: 'Galilee', tier: 3, ob: 'Mount Tabor',
    facts: [
      { t: 'ot', text: "At Deborah's word Barak went up this mountain with ten thousand men, and came down from it to fight Sisera.", ref: 'Judges 4:6, 10, 12-15', q: 'From which mountain did Barak come down with ten thousand men to fight Sisera?' },
    ],
  },
  {
    id: 'mount-gilboa', name: 'Mount Gilboa', kind: 'mountain', region: 'holyland', area: 'Valley of Jezreel', tier: 3, ob: 'Mount Gilboa',
    facts: [
      { t: 'ot', text: 'Saul and his son Jonathan died in battle against the Philistines here.', ref: '1 Samuel 31:1-6', q: 'On which mountain did Saul and Jonathan die in battle?' },
    ],
  },
  {
    id: 'mount-hermon', name: 'Mount Hermon', kind: 'mountain', region: 'holyland', area: 'Far north', tier: 3, ob: 'Mount Hermon',
    facts: [
      { t: 'ot', text: 'The highest mountain of the region, at the northern end of the land Israel took east of the Jordan.', ref: 'Deuteronomy 3:8-9', q: 'Which mountain marked the northern end of the land Israel took east of the Jordan?' },
    ],
  },
  {
    id: 'mount-nebo', name: 'Mount Nebo', kind: 'mountain', region: 'holyland', area: 'Moab', tier: 2, ob: 'Mount Nebo',
    facts: [
      { t: 'ot', text: 'Moses looked out over the promised land from here before he died.', ref: 'Deuteronomy 34:1-5', q: 'From which mountain did Moses see the promised land before he died?' },
    ],
  },

  // ------------------------------------------------------------ Waters
  {
    id: 'sea-of-galilee', name: 'Sea of Galilee', aka: 'Sea of Chinnereth, Lake of Gennesaret, Sea of Tiberias', kind: 'water', region: 'holyland', area: 'Galilee', tier: 1, ll: [35.59, 32.81], radius: 11, shape: 'lake:Sea of Galilee',
    facts: [
      { t: 'ot', text: 'The Old Testament calls it the Sea of Chinnereth, on the eastern border of the land.', ref: 'Numbers 34:11' },
      { t: 'nt', text: 'Jesus called fishermen by its shore to follow him.', ref: 'Matthew 4:18-22', q: 'By which lake did Jesus call the fishermen Peter, Andrew, James and John?' },
      { t: 'nt', text: 'Jesus calmed a storm on it, and walked on its water.', ref: 'Mark 4:35-41; Matthew 14:22-33', q: 'On which lake did Jesus calm a storm?' },
    ],
  },
  {
    id: 'jordan', name: 'River Jordan', kind: 'water', region: 'holyland', area: 'Jordan valley', tier: 1, ll: [35.56, 32.2], radius: 30, shape: 'river:Jordan',
    facts: [
      { t: 'ot', text: 'Its waters stopped so that Israel could cross into the promised land on dry ground.', ref: 'Joshua 3:14-17', q: 'Which river stopped flowing so that Israel could cross into the promised land?' },
      { t: 'ot', text: 'Naaman washed in it seven times and was healed.', ref: '2 Kings 5:10-14', q: 'In which river did Naaman wash seven times?' },
      { t: 'nt', text: 'John baptized Jesus in it.', ref: 'Mark 1:9-11', q: 'In which river was Jesus baptized?' },
    ],
  },
  {
    id: 'dead-sea', name: 'Dead Sea', aka: 'Salt Sea', kind: 'water', region: 'holyland', area: 'Jordan valley', tier: 1, ll: [35.48, 31.5], radius: 30, shape: 'lake:Dead Sea',
    facts: [
      { t: 'ot', text: 'The Bible calls it the Salt Sea. It formed part of the eastern border of the land.', ref: 'Numbers 34:12', q: 'Which lake does the Bible call the Salt Sea?' },
    ],
  },
  {
    id: 'cherith', name: 'Brook Cherith', kind: 'water', region: 'holyland', area: 'East of the Jordan', tier: 3, site: 'uncertain', ob: 'Cherith', radius: 5,
    facts: [
      { t: 'ot', text: 'Elijah hid here during a drought, and ravens brought him bread and meat.', ref: '1 Kings 17:2-6', q: 'By which brook did ravens bring food to Elijah?' },
    ],
  },

  // ------------------------------------------------------------ Lands
  {
    id: 'galilee', name: 'Galilee', kind: 'region', region: 'holyland', area: 'North of the land', tier: 1, ll: [35.36, 32.86], radius: 27,
    facts: [
      { t: 'ot', text: 'Isaiah spoke of "Galilee of the nations", where people walking in darkness would see a great light.', ref: 'Isaiah 9:1-2' },
      { t: 'nt', text: 'Jesus began to preach here, and called his first disciples by its lake.', ref: 'Matthew 4:12-23', q: 'In which northern region did Jesus begin to preach?' },
    ],
  },
  {
    id: 'samaria-region', name: 'Samaria (region)', kind: 'region', region: 'holyland', area: 'Centre of the land', tier: 2, ll: [35.2, 32.28], radius: 24,
    facts: [
      { t: 'nt', text: 'The land between Judea and Galilee. Jesus passed through it and stayed two days in a Samaritan town.', ref: 'John 4:3-5, 39-40', q: 'Which region lay between Judea and Galilee?' },
    ],
  },
  {
    id: 'judea', name: 'Judea', aka: 'Judah', kind: 'region', region: 'holyland', area: 'South of the land', tier: 2, ll: [35.05, 31.55], radius: 30,
    facts: [
      { t: 'ot', text: "As the kingdom of Judah it stayed loyal to David's family when the northern tribes broke away.", ref: '1 Kings 12:19-21', q: "Which southern kingdom stayed loyal to David's family when the kingdom split?" },
      { t: 'nt', text: 'John the Baptist preached in its wilderness.', ref: 'Matthew 3:1-6', q: 'In the wilderness of which region did John the Baptist preach?' },
    ],
  },
  {
    id: 'decapolis', name: 'Decapolis', kind: 'region', region: 'holyland', area: 'East of the Jordan', tier: 3, ll: [35.85, 32.55], radius: 30,
    facts: [
      { t: 'nt', text: 'A group of ten cities, most of them east of the Jordan. The man healed of many demons told his story here.', ref: 'Mark 5:15-20', q: 'In which region, whose name means "ten cities", did the healed man tell what Jesus had done?' },
    ],
  },
  {
    id: 'philistia', name: 'Philistia', kind: 'region', region: 'holyland', area: 'Southern coast', tier: 2, ll: [34.63, 31.62], radius: 28,
    facts: [
      { t: 'ot', text: 'The land of the Philistines along the coast, with five chief cities: Gaza, Ashdod, Ashkelon, Gath and Ekron.', ref: '1 Samuel 6:17', q: 'Which coastal land had five chief cities, among them Gaza and Gath?' },
    ],
  },
  {
    id: 'moab', name: 'Moab', kind: 'region', region: 'holyland', area: 'East of the Dead Sea', tier: 2, ll: [35.78, 31.35], radius: 32,
    facts: [
      { t: 'ot', text: "Ruth's homeland. She left it to go with Naomi to Bethlehem.", ref: 'Ruth 1:1-7, 16-19', q: "Which land was Ruth's home before she went with Naomi?" },
      { t: 'ot', text: 'Its king Balak sent for Balaam to curse Israel, but Balaam blessed them instead.', ref: 'Numbers 22:1-6; 24:10' },
    ],
  },
  {
    id: 'edom', name: 'Edom', kind: 'region', region: 'holyland', area: 'South of the Dead Sea', tier: 2, ll: [35.5, 30.45], radius: 45,
    facts: [
      { t: 'ot', text: "The land of Esau's descendants. Its king refused to let Israel pass through.", ref: 'Genesis 36:8; Numbers 20:14-21', q: "Which land, home of Esau's descendants, refused to let Israel pass through?" },
    ],
  },
  {
    id: 'gilead', name: 'Gilead', kind: 'region', region: 'holyland', area: 'East of the Jordan', tier: 3, ll: [35.82, 32.3], radius: 30,
    facts: [
      { t: 'ot', text: 'The hill country east of the Jordan, known for its healing balm.', ref: 'Jeremiah 8:22; Genesis 37:25', q: 'Which land east of the Jordan was known for its balm?' },
    ],
  },
];
