// Source images for @capacitor/assets + the notification status-bar icon.
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const full = readFileSync('public/icon.svg', 'utf8');
const glyph = full.replace(/<rect[^>]*\/>/, ''); // cap + book only
// Adaptive icons crop to a circle/squircle: shrink the glyph into the safe zone.
const fg = glyph.replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="translate(256 256) scale(0.72) translate(-256 -269)">').replace('</svg>', '</g></svg>');

await sharp(Buffer.from(full)).resize(1024, 1024).png().toFile('assets/icon-only.png');
await sharp(Buffer.from(fg)).resize(1024, 1024).png().toFile('assets/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: '#FACC15' } }).png().toFile('assets/icon-background.png');

const logo = await sharp(Buffer.from(full)).resize(600, 600).png().toBuffer();
for (const name of ['splash.png', 'splash-dark.png'])
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: logo, gravity: 'center' }]).png().toFile(`assets/${name}`);

// Status-bar icon: white silhouette on transparent.
const pages = [...full.matchAll(/<path d="(M(?:116|396)[^"]*)"/g)].map((m) => `<path d="${m[1]}" fill="#000"/>`).join('');
const shapes = glyph.replace(/<svg[^>]*>|<\/svg>|<!--.*?-->/g, '').replace(/fill="#[0-9A-Fa-f]{6}"/g, 'fill="#FFFFFF"');
const mono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><mask id="m"><rect width="512" height="512" fill="#FFF"/>${pages}</mask></defs>
  <g transform="translate(256 256) scale(0.9) translate(-256 -269)"><g mask="url(#m)">${shapes}</g></g></svg>`;
for (const [dir, px] of [['mdpi', 24], ['hdpi', 36], ['xhdpi', 48], ['xxhdpi', 72], ['xxxhdpi', 96]]) {
  const out = `android/app/src/main/res/drawable-${dir}`;
  mkdirSync(out, { recursive: true });
  await sharp(Buffer.from(mono)).resize(px, px).png().toFile(`${out}/ic_stat_notify.png`);
}
console.log('native assets written');
