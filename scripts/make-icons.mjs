// Draws the app icon (a job card on lemon, its title highlighted, circled in pink marker) and writes the PNG sizes the manifest needs.
// Run: node scripts/make-icons.mjs
import sharp from 'sharp';

const mark = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#FFF06A"/>
  <g transform="translate(${pad} ${pad}) scale(${(512 - 2 * pad) / 512})">
    <rect x="128" y="150" width="256" height="212" rx="26" fill="#FFFFFF" stroke="#1D2240" stroke-width="14"/>
    <rect x="152" y="192" width="168" height="26" fill="#8FF5C9"/>
    <rect x="160" y="180" width="150" height="30" rx="6" fill="#1D2240"/>
    <rect x="160" y="246" width="192" height="12" rx="6" fill="#1D2240" opacity=".5"/>
    <rect x="160" y="276" width="160" height="12" rx="6" fill="#1D2240" opacity=".5"/>
    <rect x="160" y="306" width="120" height="12" rx="6" fill="#1D2240" opacity=".5"/>
    <path d="M118 214 C 96 128, 300 92, 404 150 C 476 192, 440 334, 330 378 C 230 418, 96 392, 84 300 C 78 252, 104 214, 150 196"
      fill="none" stroke="#C41E63" stroke-width="18" stroke-linecap="round"/>
  </g>
</svg>`;

const out = [
  ['public/icons/icon-192.png', 192, 0],
  ['public/icons/icon-512.png', 512, 0],
  ['public/icons/maskable-512.png', 512, 72],
  ['public/icons/apple-touch-icon.png', 180, 24],
];
for (const [file, size, pad] of out) {
  await sharp(Buffer.from(mark(pad))).resize(size, size).png().toFile(file);
  console.log(file);
}
