// Builds the PWA icons and the README mascot from Bolo: node scripts/make-icons.mjs [--svg-only]
// Writes icons/icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png (180, opaque) and docs/mascot.svg (Bolo, for the README).
// The PNGs are drawn by Google Chrome through playwright-core (`npm install` once): no other tools.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Bolo = require(join(root, 'mascot.js'));
const outDir = join(root, 'icons');
mkdirSync(outDir, { recursive: true });
mkdirSync(join(root, 'docs'), { recursive: true });

const COURT = '#1f5fbf', COURT_DARK = '#17488f', LINE = '#ffffff', RED = '#e63946';

// A padel court seen from above, behind Bolo. Bolo stays inside the maskable safe circle (r 205).
const SIZE = 360;
const head = Bolo.head('happy').replace('<svg ', `<svg x="${256 - SIZE / 2}" y="${256 - SIZE / 2 + 8}" width="${SIZE}" height="${SIZE}" `);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="${COURT}"/>
<rect x="0" y="0" width="512" height="256" fill="${COURT_DARK}"/>
<line x1="0" y1="256" x2="512" y2="256" stroke="${LINE}" stroke-width="10"/>
<line x1="256" y1="120" x2="256" y2="392" stroke="${LINE}" stroke-width="6" opacity="0.8"/>
<line x1="0" y1="120" x2="512" y2="120" stroke="${LINE}" stroke-width="6" opacity="0.8"/>
<line x1="0" y1="392" x2="512" y2="392" stroke="${LINE}" stroke-width="6" opacity="0.8"/>
<circle cx="256" cy="256" r="200" fill="none" stroke="${RED}" stroke-width="8" opacity="0.9"/>
${head}
</svg>
`;

writeFileSync(join(outDir, 'icon.svg'), svg);
// The whole Bolo, standalone (no CSS, no scripts). A fresh copy of mascot.js, so its gradient ids start at bolo1 again.
delete require.cache[require.resolve(join(root, 'mascot.js'))];
writeFileSync(join(root, 'docs', 'mascot.svg'), require(join(root, 'mascot.js')).svg('happy'));
console.log('icons/icon.svg\ndocs/mascot.svg');
if (process.argv.includes('--svg-only')) process.exit(0);

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(outDir, name) });
  await page.close();
  console.log(`icons/${name} ${size}`);
}
await browser.close();
