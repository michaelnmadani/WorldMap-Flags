// Places drawn on the globe that are not countries of their own (shown in Explore).
// Keys are the Natural Earth names used in public/data/world.json.
export const TERRITORIES: Record<string, { name: string; note: string }> = {
  Greenland: { name: 'Greenland', note: 'Greenland is the biggest island in the world! It is part of the Kingdom of Denmark.' },
  'Faeroe Is.': { name: 'Faroe Islands', note: 'The Faroe Islands belong to the Kingdom of Denmark. They have more sheep than people!' },
  'Puerto Rico': { name: 'Puerto Rico', note: 'Puerto Rico is a sunny Caribbean island that is part of the United States.' },
  Guam: { name: 'Guam', note: 'Guam is an island in the Pacific Ocean that is part of the United States.' },
  'W. Sahara': { name: 'Western Sahara', note: 'Western Sahara is a desert land in Africa whose future is still being decided.' },
  'Falkland Is.': { name: 'Falkland Islands', note: 'The Falkland Islands are a British territory famous for its penguins.' },
  'New Caledonia': { name: 'New Caledonia', note: 'New Caledonia is a French island in the Pacific with a giant coral lagoon.' },
  'Fr. Polynesia': { name: 'French Polynesia', note: 'French Polynesia is a group of French islands, including Tahiti.' },
  'Hong Kong': { name: 'Hong Kong', note: 'Hong Kong is a big, busy city with tall skyscrapers. It is part of China.' },
  Macao: { name: 'Macau', note: 'Macau is a small city on the south coast of China.' },
  Bermuda: { name: 'Bermuda', note: 'Bermuda is a British island in the Atlantic Ocean with pink sand beaches.' },
  Antarctica: { name: 'Antarctica', note: 'Antarctica is the icy continent at the bottom of the world. Countries agreed to keep it for peace and science, and scientists and penguins live there!' },
  Aruba: { name: 'Aruba', note: 'Aruba is a sunny Caribbean island that is part of the Kingdom of the Netherlands.' },
  'Curaçao': { name: 'Curaçao', note: 'Curaçao is a Caribbean island that is part of the Kingdom of the Netherlands.' },
};

export function territoryClipId(key: string): string {
  return 't_' + key.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}
