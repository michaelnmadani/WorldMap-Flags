// Which of today's countries share a land border, for the Neighbours challenge.
//
// Started from the map's own borders (public/data/meta.json) and then checked by hand:
// - borders that only exist through a faraway territory are left out (France and Brazil
//   meet in French Guiana, in South America);
// - the very short Botswana and Zambia border, too small for the map, is added.
// Countries that are not listed (islands such as Japan or Iceland) have no land neighbours.

const BORDERS: Record<string, string> = {
  AD: 'ES FR',
  AE: 'OM SA',
  AF: 'CN IR PK TJ TM UZ',
  AL: 'GR ME MK XK',
  AM: 'AZ GE IR TR',
  AO: 'CD CG NA ZM',
  AR: 'BO BR CL PY UY',
  AT: 'CH CZ DE HU IT LI SI SK',
  AZ: 'AM GE IR RU TR',
  BA: 'HR ME RS',
  BD: 'IN MM',
  BE: 'DE FR LU NL',
  BF: 'BJ CI GH ML NE TG',
  BG: 'GR MK RO RS TR',
  BI: 'CD RW TZ',
  BJ: 'BF NE NG TG',
  BN: 'MY',
  BO: 'AR BR CL PE PY',
  BR: 'AR BO CO GY PE PY SR UY VE',
  BT: 'CN IN',
  BW: 'NA ZA ZM ZW',
  BY: 'LT LV PL RU UA',
  BZ: 'GT MX',
  CA: 'US',
  CD: 'AO BI CF CG RW SS TZ UG ZM',
  CF: 'CD CG CM SD SS TD',
  CG: 'AO CD CF CM GA',
  CH: 'AT DE FR IT LI',
  CI: 'BF GH GN LR ML',
  CL: 'AR BO PE',
  CM: 'CF CG GA GQ NG TD',
  CN: 'AF BT IN KG KP KZ LA MM MN NP PK RU TJ VN',
  CO: 'BR EC PA PE VE',
  CR: 'NI PA',
  CZ: 'AT DE PL SK',
  DE: 'AT BE CH CZ DK FR LU NL PL',
  DJ: 'ER ET SO',
  DK: 'DE',
  DO: 'HT',
  DZ: 'LY MA ML MR NE TN',
  EC: 'CO PE',
  EE: 'LV RU',
  EG: 'IL LY PS SD',
  ER: 'DJ ET SD',
  ES: 'AD FR PT',
  ET: 'DJ ER KE SD SO SS',
  FI: 'NO RU SE',
  FR: 'AD BE CH DE ES IT LU MC',
  GA: 'CG CM GQ',
  GB: 'IE',
  GE: 'AM AZ RU TR',
  GH: 'BF CI TG',
  GM: 'SN',
  GN: 'CI GW LR ML SL SN',
  GQ: 'CM GA',
  GR: 'AL BG MK TR',
  GT: 'BZ HN MX SV',
  GW: 'GN SN',
  GY: 'BR SR VE',
  HN: 'GT NI SV',
  HR: 'BA HU ME RS SI',
  HT: 'DO',
  HU: 'AT HR RO RS SI SK UA',
  ID: 'MY PG TL',
  IE: 'GB',
  IL: 'EG JO LB PS SY',
  IN: 'BD BT CN MM NP PK',
  IQ: 'IR JO KW SA SY TR',
  IR: 'AF AM AZ IQ PK TM TR',
  IT: 'AT CH FR SI SM VA',
  JO: 'IL IQ PS SA SY',
  KE: 'ET SO SS TZ UG',
  KG: 'CN KZ TJ UZ',
  KH: 'LA TH VN',
  KP: 'CN KR RU',
  KR: 'KP',
  KW: 'IQ SA',
  KZ: 'CN KG RU TM UZ',
  LA: 'CN KH MM TH VN',
  LB: 'IL SY',
  LI: 'AT CH',
  LR: 'CI GN SL',
  LS: 'ZA',
  LT: 'BY LV PL RU',
  LU: 'BE DE FR',
  LV: 'BY EE LT RU',
  LY: 'DZ EG NE SD TD TN',
  MA: 'DZ',
  MC: 'FR',
  MD: 'RO UA',
  ME: 'AL BA HR RS XK',
  MK: 'AL BG GR RS XK',
  ML: 'BF CI DZ GN MR NE SN',
  MM: 'BD CN IN LA TH',
  MN: 'CN RU',
  MR: 'DZ ML SN',
  MW: 'MZ TZ ZM',
  MX: 'BZ GT US',
  MY: 'BN ID TH',
  MZ: 'MW SZ TZ ZA ZM ZW',
  NA: 'AO BW ZA ZM',
  NE: 'BF BJ DZ LY ML NG TD',
  NG: 'BJ CM NE TD',
  NI: 'CR HN',
  NL: 'BE DE',
  NO: 'FI RU SE',
  NP: 'CN IN',
  OM: 'AE SA YE',
  PA: 'CO CR',
  PE: 'BO BR CL CO EC',
  PG: 'ID',
  PK: 'AF CN IN IR',
  PL: 'BY CZ DE LT RU SK UA',
  PS: 'EG IL JO',
  PT: 'ES',
  PY: 'AR BO BR',
  QA: 'SA',
  RO: 'BG HU MD RS UA',
  RS: 'BA BG HR HU ME MK RO XK',
  RU: 'AZ BY CN EE FI GE KP KZ LT LV MN NO PL UA',
  RW: 'BI CD TZ UG',
  SA: 'AE IQ JO KW OM QA YE',
  SD: 'CF EG ER ET LY SS TD',
  SE: 'FI NO',
  SI: 'AT HR HU IT',
  SK: 'AT CZ HU PL UA',
  SL: 'GN LR',
  SM: 'IT',
  SN: 'GM GN GW ML MR',
  SO: 'DJ ET KE',
  SR: 'BR GY',
  SS: 'CD CF ET KE SD UG',
  SV: 'GT HN',
  SY: 'IL IQ JO LB TR',
  SZ: 'MZ ZA',
  TD: 'CF CM LY NE NG SD',
  TG: 'BF BJ GH',
  TH: 'KH LA MM MY',
  TJ: 'AF CN KG UZ',
  TL: 'ID',
  TM: 'AF IR KZ UZ',
  TN: 'DZ LY',
  TR: 'AM AZ BG GE GR IQ IR SY',
  TZ: 'BI CD KE MW MZ RW UG ZM',
  UA: 'BY HU MD PL RO RU SK',
  UG: 'CD KE RW SS TZ',
  US: 'CA MX',
  UY: 'AR BR',
  UZ: 'AF KG KZ TJ TM',
  VA: 'IT',
  VE: 'BR CO GY',
  VN: 'CN KH LA',
  XK: 'AL ME MK RS',
  YE: 'OM SA',
  ZA: 'BW LS MZ NA SZ ZW',
  ZM: 'AO BW CD MW MZ NA TZ ZW',
  ZW: 'BW MZ ZA ZM',
};

export const NEIGHBOURS: Record<string, readonly string[]> = Object.fromEntries(Object.entries(BORDERS).map(([code, list]) => [code, list.split(' ')]));

/**
 * Pairs that are not land neighbours in the table above, but that someone could fairly argue
 * about: a border through a territory, a bridge or tunnel, a tiny or disputed meeting point,
 * or a very narrow strait. They are never offered as the wrong answer for each other.
 */
export const NEARLY_NEIGHBOURS: readonly (readonly [string, string])[] = [
  ['FR', 'BR'], // French Guiana
  ['FR', 'SR'], // French Guiana
  ['FR', 'NL'], // the island of Saint Martin
  ['ES', 'MA'], // Ceuta and Melilla
  ['MA', 'MR'], // through Western Sahara
  ['GB', 'ES'], // Gibraltar
  ['GB', 'CY'], // British bases on Cyprus
  ['GB', 'FR'], // the Channel Tunnel
  ['TR', 'CY'],
  ['DK', 'CA'], // Hans Island
  ['DK', 'SE'], // the Øresund Bridge
  ['NA', 'ZW'], // 150 metres apart
  ['SG', 'MY'], // causeway
  ['SG', 'ID'],
  ['BH', 'SA'], // causeway
  ['BH', 'QA'],
  ['QA', 'AE'], // close by, with a strip of Saudi Arabia in between
  ['CU', 'US'], // Guantánamo Bay
  ['RU', 'US'], // the Bering Strait
  ['RU', 'JP'],
  ['LK', 'IN'],
  ['AF', 'IN'], // claimed through Kashmir
  ['EG', 'SA'],
  ['EG', 'JO'],
  ['CN', 'TW'],
  ['KR', 'JP'],
  ['IT', 'MT'],
  ['AU', 'PG'],
  ['AU', 'ID'],
  ['AU', 'TL'],
  ['KZ', 'MN'], // 40 km apart
  ['DJ', 'YE'],
  ['ER', 'YE'],
  ['OM', 'IR'],
  ['AE', 'IR'],
  ['ES', 'DZ'],
  ['IT', 'TN'],
  ['GR', 'CY'],
  ['FI', 'EE'],
  ['HT', 'CU'],
  ['JM', 'CU'],
  ['BS', 'US'],
  ['BS', 'CU'],
  ['VE', 'TT'],
  ['ID', 'PH'],
  ['MY', 'PH'],
  ['JP', 'CN'],
  ['JP', 'KP'],
];

const NEARLY = new Set(NEARLY_NEIGHBOURS.flatMap(([a, b]) => [`${a}|${b}`, `${b}|${a}`]));

export function neighboursOf(code: string): readonly string[] {
  return NEIGHBOURS[code] ?? [];
}

export function areNeighbours(a: string, b: string): boolean {
  return neighboursOf(a).includes(b);
}

/** True when `b` must not be a wrong answer for "a neighbour of `a`". */
export function nearlyNeighbours(a: string, b: string): boolean {
  return NEARLY.has(`${a}|${b}`);
}
