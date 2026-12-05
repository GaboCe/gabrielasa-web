// Arma las imágenes para compartir (1200×630) a partir de tools/og/*.html.
// Se corre en GitHub Actions, donde cargan las tipografías de Google.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const imgs = { 'webs': 'img/og-webs.jpg', 'precios-web': 'img/og-precios-web.jpg', 'arranquemos': 'img/og-arranquemos.jpg' };
const browser = await chromium.launch();
for (const [name, out] of Object.entries(imgs)) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto('file://' + resolve(`tools/og/${name}.html`), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.screenshot({ path: out, type: 'jpeg', quality: 88 });
  console.log('ok', out);
}
await browser.close();
