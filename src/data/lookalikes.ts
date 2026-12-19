// Groups of flags that look alike. Hard mode uses these as sneaky wrong answers.
// Historical codes (H-...) are ignored automatically when they don't exist.
export const FLAG_LOOKALIKES: string[][] = [
  ['ID', 'MC', 'PL', 'SG', 'AT', 'LV'], // red & white bands
  ['TD', 'RO', 'AD', 'MD', 'BE'], // blue/yellow/red verticals
  ['IE', 'CI', 'IT', 'MX', 'IN', 'NE', 'H-ITK'], // green-white-orange/red
  ['NL', 'LU', 'RU', 'RS', 'SK', 'SI', 'HR', 'PY', 'FR', 'H-SCG', 'H-YU'], // red-white-blue
  ['AU', 'NZ', 'TV', 'FJ', 'H-HAW'], // blue ensigns with stars
  ['DK', 'NO', 'SE', 'FI', 'IS', 'CH', 'GE', 'H-GRL'], // crosses
  ['JO', 'PS', 'SD', 'AE', 'KW', 'IQ', 'SY', 'EG', 'YE', 'H-UAR', 'H-YAR', 'H-YMD', 'H-IQO', 'H-IQK', 'H-HEJ'], // pan-Arab colours
  ['GH', 'SN', 'ML', 'GN', 'CM', 'ET', 'BO', 'LT', 'BJ', 'BF', 'TG', 'GW', 'H-HV', 'H-MLF', 'H-ABY', 'H-GHO', 'H-RWO'], // green-yellow-red
  ['LB', 'PE', 'CA', 'AT', 'LV', 'H-CAR', 'MN', 'H-MNO', 'H-TAH'], // red-white-red
  ['NI', 'SV', 'HN', 'AR', 'GT', 'BW', 'EE', 'H-CAM'], // blue-white-blue
  ['CO', 'EC', 'VE', 'H-SVN', 'H-NGR'], // yellow-blue-red
  ['TR', 'TN', 'DZ', 'PK', 'MR', 'AZ', 'MV', 'MY', 'H-OTT', 'H-MRO', 'H-EGK', 'H-MYF', 'H-KMO'], // crescent & star
  ['US', 'LR', 'MY', 'UY', 'CU', 'CL', 'TG', 'H-US1777', 'H-TEX', 'H-US48', 'H-USG', 'H-BR4', 'H-MYF', 'H-SVO'], // stars & stripes
  ['VN', 'CN', 'MA', 'SO', 'H-SU'], // red/yellow star
  ['DE', 'BE', 'UG', 'H-DD', 'H-FRG', 'H-AH', 'H-AFK', 'AF'], // black-red-gold
  ['NG', 'GE', 'LY', 'H-LYG', 'SA', 'PK', 'H-BJO', 'H-EGK', 'H-MRO', 'H-KMO', 'H-BDO', 'BD'], // green flags
  ['QA', 'BH'], // serrated edges
  ['HT', 'LI'], // blue over red
  ['HU', 'BG', 'TJ', 'IR', 'IT', 'H-PER'], // tricolour red-white-green
  ['JP', 'BD', 'PW', 'LA', 'KR', 'H-KRE', 'H-BDO'], // circles
  ['GB', 'H-GBK', 'H-ENG', 'H-SCO', 'H-HAW', 'AU', 'H-USG'], // British crosses
  ['CZ', 'H-CS', 'PH', 'CU', 'BS'], // triangles at the hoist
  ['UA', 'KZ', 'SE', 'PW'], // blue & yellow
  ['EE', 'BW', 'SL', 'RW'], // pale blue bands
  ['ES', 'H-ESR', 'MU', 'H-CNO', 'GA', 'LT', 'H-SDO', 'H-CL1'], // plain horizontal bands
  ['MW', 'H-MWS', 'KE', 'SS'], // black, red and green with a sun or shield
  ['TW', 'WS', 'H-BUR', 'H-GEO', 'H-KHR', 'KH'], // red with a corner
  ['SC', 'H-SYC', 'H-WIF', 'BB'], // waves and sea colours
  ['H-SIAM', 'H-LAK', 'H-MUS', 'MA', 'TR', 'VN', 'CN', 'KG', 'H-YEK'], // red fields
  ['H-QING', 'H-SWK', 'BN', 'BT', 'VA'], // yellow fields
  ['CD', 'H-CDO', 'SO', 'FM', 'CV'], // stars on blue
  ['H-FRK', 'BA', 'XK', 'UA', 'SE', 'BB'], // blue and gold
  ['BR', 'H-BRE', 'H-BR4', 'JM', 'GA'], // green and yellow
  ['NP', 'H-NPO'], // two triangles
  ['H-PTK', 'PT', 'H-FRK', 'GT', 'SM'], // blue and white with a crest
  ['LS', 'H-LSO', 'H-CDO', 'SZ'], // hats, shields and stars on blue
];
