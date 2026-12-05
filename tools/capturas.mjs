// Saca las capturas del portfolio (compu y celu) desde las webs reales
// y deja un informe de cada link en img/webs/links.json.
// Se corre solo en GitHub Actions (ver .github/workflows/capturas.yml). Última tanda: 28/11/2026 (5).
import { chromium, devices } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const webs = [
  { id: 'aires',     url: 'https://aires.gabrielasa.com.ar/' },
  { id: 'marderock', url: 'https://marderock.com.ar/' },
  { id: 'fotos',     url: 'https://fotos.gabrielasa.com.ar/' },
  { id: 'canciones', url: 'https://canciones.gabrielasa.com.ar/' },
  { id: 'aleperalta',url: 'https://gaboce.github.io/AlePeraltapagina/' },
  { id: 'lm',        url: 'https://lmservicios.pages.dev/' },
  { id: 'otramirada', url: 'https://otra-mirada.pages.dev/' },
  { id: 'lajuanita', url: 'https://la-juanita-rock.pages.dev/' },
  { id: 'book',      url: 'https://gabrielasa.com.ar/book/' },
];

mkdirSync('img/webs', { recursive: true });
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
const informe = [];

async function captura(w, ctxOpts, file) {
  const ctx = await browser.newContext({ ...ctxOpts, locale: 'es-AR', reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  let status = 0, final = '', title = '', error = '';
  try {
    const r = await page.goto(w.url, { waitUntil: 'networkidle', timeout: 45000 });
    status = r ? r.status() : 0;
    await page.waitForTimeout(4500); // deja terminar animaciones de entrada, fuentes y la remera 3D
    final = page.url();
    title = await page.title();
    // Se guarda en WebP (pesa cerca de la mitad que JPG). Playwright no saca WebP directo:
    // se toma la captura y el mismo navegador la convierte.
    const png = (await page.screenshot({ type: 'png' })).toString('base64');
    const webp = await page.evaluate(async (b64) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.8).split(',')[1];
    }, png);
    writeFileSync(file, Buffer.from(webp, 'base64'));
  } catch (e) { error = String(e).slice(0, 300); }
  await ctx.close();
  return { status, final, title, error };
}

for (const w of webs) {
  const pc = await captura(w, { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, `img/webs/${w.id}-pc.webp`);
  const cel = await captura(w, { ...devices['iPhone 13'], deviceScaleFactor: 2 }, `img/webs/${w.id}-cel.webp`);
  informe.push({ id: w.id, url: w.url, pc, cel });
  console.log(w.id, pc.status, pc.final, pc.title, pc.error || '');
}
await browser.close();
writeFileSync('img/webs/links.json', JSON.stringify({ fecha: new Date().toISOString(), webs: informe }, null, 2));
