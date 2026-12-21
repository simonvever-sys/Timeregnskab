// Renders the PWA icons from the logo geometry. Run with: node design/make-icons.cjs  (needs playwright)
const { chromium } = require('playwright');
const path = require('node:path');
const out = path.join(__dirname, '..', 'public');
const BG = '#4f46e5';

// Ring that fills up like a working day, with a dot in the middle. Geometry is on a 512 grid, centred.
const mark = (scale = 1) => `
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)" fill="none" stroke="#fff" stroke-linecap="round">
    <circle cx="256" cy="256" r="120" stroke-width="44" opacity=".3"/>
    <path d="M256 136A120 120 0 1 1 136 256" stroke-width="44"/>
    <circle cx="256" cy="256" r="22" fill="#fff" stroke="none"/>
  </g>`;
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${body}</svg>`;
const rounded = svg(`<rect width="512" height="512" rx="112" fill="${BG}"/>${mark(1)}`);
const bleed = svg(`<rect width="512" height="512" fill="${BG}"/>${mark(0.82)}`);

(async () => {
  const fs = require('node:fs');
  fs.writeFileSync(path.join(out, 'favicon.svg'), rounded);
  const browser = await chromium.launch();
  const render = async (markup, size, file, opaque) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0;background:${opaque ? BG : 'transparent'}">${markup.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`,
    );
    await page.screenshot({ path: path.join(out, file), omitBackground: !opaque });
    await page.close();
  };
  await render(rounded, 192, 'pwa-192.png', false);
  await render(rounded, 512, 'pwa-512.png', false);
  await render(bleed, 512, 'pwa-maskable-512.png', true);
  await render(bleed, 180, 'apple-touch-icon.png', true);
  await browser.close();
})();
