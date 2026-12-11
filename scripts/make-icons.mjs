// Draws the app icon (a boxed classified ad circled in ballpoint blue) and writes the PNG sizes the manifest needs.
// Run: node scripts/make-icons.mjs
import sharp from 'sharp';

const mark = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#EDECE7"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <rect x="128" y="150" width="256" height="212" fill="#F5F4F0" stroke="#151515" stroke-width="14"/>
    <rect x="160" y="186" width="150" height="34" fill="#151515"/>
    <rect x="160" y="246" width="192" height="12" fill="#151515" opacity=".55"/>
    <rect x="160" y="276" width="160" height="12" fill="#151515" opacity=".55"/>
    <rect x="160" y="306" width="120" height="12" fill="#151515" opacity=".55"/>
    <path d="M118 214 C 96 128, 300 92, 404 150 C 476 192, 440 334, 330 378 C 230 418, 96 392, 84 300 C 78 252, 104 214, 150 196"
      fill="none" stroke="#2340C8" stroke-width="18" stroke-linecap="round"/>
  </g>
</svg>`;

const out = [
  ['public/icons/icon-192.png', 192, 0],
  ['public/icons/icon-512.png', 512, 0],
  ['public/icons/maskable-512.png', 512, 72],
  ['public/icons/apple-touch-icon.png', 180, 24],
  ['public/icon-192.png', 192, 0],
];
for (const [file, size, pad] of out) {
  await sharp(Buffer.from(mark(pad))).resize(size, size).png().toFile(file);
  console.log(file);
}
