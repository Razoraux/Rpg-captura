// Abre uma página do projeto no Chromium (sem servidor: as requisições são lidas do disco)
// e salva uma captura. Uso: node tools/shot.mjs <caminho.html?query> <saida.png> [largura] [altura] [esperaMs]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';

const [, , target, out, w = '1000', h = '780', wait = '300'] = process.argv;
const root = resolve(new URL('..', import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: +w, height: +h }, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH, deviceScaleFactor: +(process.env.DPR || 1) });
page.on('console', (m) => console.log('[console]', m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message));
await page.route('http://local/**', async (route) => {
  const url = new URL(route.request().url());
  const file = resolve(root, '.' + decodeURIComponent(url.pathname));
  try {
    const body = await readFile(file);
    await route.fulfill({ body, contentType: types[extname(file)] || 'application/octet-stream' });
  } catch { await route.fulfill({ status: 404, body: 'not found' }); }
});
await page.route(/^https?:\/\/(?!local\/)/, (route) => route.abort());
await page.goto('http://local/' + target);
await page.waitForTimeout(+wait);
if (process.env.KEYS) {
  for (const step of process.env.KEYS.split(process.env.SEP || ',')) {
    if (step.startsWith('type=')) { await page.keyboard.type(step.slice(5)); continue; }
    if (step.startsWith('eval=')) { console.log('[eval]', JSON.stringify(await page.evaluate(step.slice(5)))); continue; }
    if (step.startsWith('shot=')) { await page.screenshot({ path: step.slice(5) }); continue; }
    const [k, ms = '120'] = step.split(':');
    if (k === 'wait') { await page.waitForTimeout(+ms); continue; }
    await page.keyboard.down(k); await page.waitForTimeout(+ms); await page.keyboard.up(k); await page.waitForTimeout(60);
  }
  await page.waitForTimeout(400);
}
await page.screenshot({ path: out });
await browser.close();
