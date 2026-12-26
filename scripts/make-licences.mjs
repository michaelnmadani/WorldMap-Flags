// Writes public/licences.txt: the licence of every open-source package whose code, fonts or
// pictures are inside the apps. Their licences ask for the text to travel with every copy, and
// each app shows this file in Settings → About.
//
//   npm run licences        (after adding, removing or updating a package; a unit test checks it)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Installed only for building, but what they hold ends up in the apps: the flag pictures,
// the kids' edition's fonts and the map data.
const ALSO = ['flag-icons', '@fontsource/fredoka', '@fontsource/nunito', 'world-atlas', 'us-atlas'];
// Listed by npm as needed at run time, but only by a command-line tool that is not in the apps.
const NOT_SHIPPED = new Set(['commander']);

/** The packages inside the apps, as [name, folder]. */
export function shipped() {
  const out = execFileSync('npm', ['ls', '--omit=dev', '--all', '--parseable'], { encoding: 'utf8' });
  const folders = out.split('\n').filter((l) => l.includes('node_modules'));
  const all = new Map();
  for (const dir of [...folders, ...ALSO.map((n) => join('node_modules', n))]) {
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
    if (!NOT_SHIPPED.has(pkg.name)) all.set(`${pkg.name} ${pkg.version}`, { pkg, dir });
  }
  return [...all.values()].sort((a, b) => a.pkg.name.localeCompare(b.pkg.name));
}

/**
 * Licence files are wrapped at 70 to 80 letters a line, which breaks raggedly on a phone. A
 * paragraph of full lines is running text, so it is joined up again and left to the screen to
 * wrap; anything with short lines (a heading, a list) is left as it is.
 */
function unwrap(text) {
  return text
    .split(/\n[ \t]*\n/)
    .map((para) => {
      const lines = para.split('\n').map((l) => l.trimEnd());
      const running = lines.length > 1 && lines.slice(0, -1).every((l) => l.trim().length >= 45);
      return running ? lines.map((l) => l.trim()).join(' ') : lines.join('\n');
    })
    .join('\n\n');
}

function licenceText(dir) {
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
  return file ? unwrap(readFileSync(join(dir, file), 'utf8').replace(/\r/g, '').trim()) : '';
}

export function build() {
  // Packages with the very same licence text are listed together above one copy of it.
  const byText = new Map();
  for (const { pkg, dir } of shipped()) {
    const text = licenceText(dir) || `Licence: ${pkg.license} (the package has no licence file of its own).`;
    if (!byText.has(text)) byText.set(text, []);
    byText.get(text).push(`${pkg.name} ${pkg.version} (${pkg.license})`);
  }
  const rule = '='.repeat(28);
  const parts = [...byText].map(([text, names]) => `${rule}\n${names.join('\n')}\n${rule}\n\n${text}\n`);
  return [
    'OPEN-SOURCE LICENCES',
    '',
    'Globe Hopper, Globe Hopper Atlas and Lands of Milk and Honey include the software, fonts and pictures listed here, with thanks to the people who made them. Each is used under its own licence, given in full below. (Maps, photographs, heights, scripture and voices that need only a credit are credited in Settings, About.)',
    '',
    ...parts,
  ].join('\n');
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const text = build();
  writeFileSync('public/licences.txt', text);
  console.log(`public/licences.txt: ${shipped().length} packages, ${Math.round(text.length / 1024)} KB`);
}
