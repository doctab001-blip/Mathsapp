// Draws the app icon, the opening screen and the Google Play banner from Hop the Frog.
// Needs Playwright. Run: node store/make-art.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const RES = path.join(root, 'android/app/src/main/res'), IOS = path.join(root, 'ios/App/App/Assets.xcassets');
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.goto('file://' + path.join(root, 'index.html'));
  await page.evaluate(() => document.fonts.ready);
  const css = '<style>*{margin:0;box-sizing:border-box}html,body{height:100%;overflow:hidden}body{background:transparent;display:grid;place-items:center;font-family:Fredoka;color:#1D3461}svg{display:block}.back{position:fixed;inset:0;background:linear-gradient(160deg,#FFE9A8,#FFC94F)}</style>';
  const stone = (w) => `<svg viewBox="0 0 84 54" style="width:${w};position:absolute;left:50%;bottom:0;transform:translateX(-50%)"><path d="M13 12Q15 5 22 5H62Q69 5 71 12L80 36Q83 50 72 50H12Q1 50 4 36Z" fill="#5E94D1"/><path d="M14 9Q16 3 22 3H62Q68 3 70 9L79 32Q82 42 72 42H12Q2 42 5 32Z" fill="#CFE3F9"/></svg>`;
const hop = `data:image/webp;base64,${fs.readFileSync(path.join(root, 'store/art/hop-large.webp')).toString('base64')}`;
  const frog = (w) => `<img src="${hop}" style="width:${w};position:relative;display:block">`;
  // The frog sits on a stone. size is its share of the picture.
  const mark = async (size) => `<div style="position:relative;width:${size}vmin;padding-bottom:${size * 0.2}vmin;display:grid;justify-items:center">${stone('96%')}${frog('88%')}</div>`;
  const shot = async (file, w, h, body, clear = false) => { await page.setViewportSize({ width: w, height: h }); await page.evaluate((b) => { document.documentElement.innerHTML = b; }, css + body); await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())])); fs.mkdirSync(path.dirname(file), { recursive: true }); await page.screenshot({ path: file, omitBackground: clear }); };
  const originals = await page.evaluate(() => document.fonts.size);
  if (!originals) throw new Error('fonts missing');
  const big = await mark(74), small = await mark(48), round = await mark(62), splash = await mark(26), logo = await mark(70);

  await shot(path.join(IOS, 'AppIcon.appiconset/AppIcon-512@2x.png'), 1024, 1024, `<div class="back"></div>${big}`);
  await shot(path.join(root, 'store/art/play-icon-512.png'), 512, 512, `<div class="back"></div>${big}`);
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    const at = (n) => path.join(RES, `mipmap-${d}`, n), s = 48 * k;
    await shot(at('ic_launcher.png'), s, s, `<div class="back" style="border-radius:22%"></div>${big}`, true);
    await shot(at('ic_launcher_round.png'), s, s, `<div class="back" style="border-radius:50%"></div>${round}`, true);
    await shot(at('ic_launcher_foreground.png'), 108 * k, 108 * k, small, true);
  }
  const plain = '<div style="position:fixed;inset:0;background:#F8FCFB"></div>';
  for (const n of ['', '-1', '-2']) await shot(path.join(IOS, `Splash.imageset/splash-2732x2732${n}.png`), 2732, 2732, plain + splash);
  for (const [d, w, h] of [['mdpi', 320, 480], ['hdpi', 480, 800], ['xhdpi', 720, 1280], ['xxhdpi', 960, 1600], ['xxxhdpi', 1280, 1920]]) {
    await shot(path.join(RES, `drawable-port-${d}/splash.png`), w, h, plain + logo.replace(/70vmin/g, '40vmin'));
    await shot(path.join(RES, `drawable-land-${d}/splash.png`), h, w, plain + logo.replace(/70vmin/g, '40vmin'));
  }
  await shot(path.join(RES, 'drawable/splash.png'), 480, 320, plain + logo.replace(/70vmin/g, '40vmin'));
  await browser.close();
})();
