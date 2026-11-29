// Groups of flags that look alike. Hard mode uses these as sneaky wrong answers.
// Historical codes (H-...) are ignored automatically when they don't exist.
export const FLAG_LOOKALIKES: string[][] = [
  ['ID', 'MC', 'PL', 'SG', 'AT', 'LV'], // red & white bands
  ['TD', 'RO', 'AD', 'MD', 'BE'], // blue/yellow/red verticals
  ['IE', 'CI', 'IT', 'MX', 'IN', 'NE', 'H-ITK'], // green-white-orange/red
  ['NL', 'LU', 'RU', 'RS', 'SK', 'SI', 'HR', 'PY', 'FR', 'H-SCG', 'H-YU'], // red-white-blue
  ['AU', 'NZ', 'TV', 'FJ', 'H-HAW'], // blue ensigns with stars
  ['DK', 'NO', 'SE', 'FI', 'IS', 'CH', 'GE'], // crosses
  ['JO', 'PS', 'SD', 'AE', 'KW', 'IQ', 'SY', 'EG', 'YE', 'H-UAR', 'H-YAR', 'H-YMD'], // pan-Arab colours
  ['GH', 'SN', 'ML', 'GN', 'CM', 'ET', 'BO', 'LT', 'BJ', 'BF', 'TG', 'GW', 'H-HV'], // green-yellow-red
  ['LB', 'PE', 'CA', 'AT', 'LV', 'H-CAR'], // red-white-red
  ['NI', 'SV', 'HN', 'AR', 'GT', 'BW', 'EE'], // blue-white-blue
  ['CO', 'EC', 'VE', 'H-SVN'], // yellow-blue-red
  ['TR', 'TN', 'DZ', 'PK', 'MR', 'AZ', 'MV', 'MY', 'H-OTT'], // crescent & star
  ['US', 'LR', 'MY', 'UY', 'PR', 'CU', 'CL', 'TG', 'H-US1777', 'H-TEX'], // stars & stripes
  ['VN', 'CN', 'MA', 'SO', 'H-SU'], // red/yellow star
  ['DE', 'BE', 'UG', 'H-DD', 'H-FRG', 'H-AH'], // black-red-gold
  ['NG', 'GE', 'LY', 'H-LYG', 'SA', 'PK'], // green flags
  ['QA', 'BH'], // serrated edges
  ['HT', 'LI'], // blue over red
  ['HU', 'BG', 'TJ', 'IR', 'IT'], // tricolour red-white-green
  ['JP', 'BD', 'PW', 'LA', 'KR'], // circles
  ['GB', 'H-GBK', 'H-ENG', 'H-SCO', 'H-HAW', 'AU'], // British crosses
  ['CZ', 'H-CS', 'PH', 'CU', 'BS'], // triangles at the hoist
  ['UA', 'KZ', 'SE', 'PW'], // blue & yellow
  ['EE', 'BW', 'SL', 'RW'], // pale blue bands
];
