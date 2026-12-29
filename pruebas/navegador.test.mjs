// Abre la página en un navegador real: celular y escritorio, claro y oscuro. Corre con `npm run test:navegador`.
// Usa Chrome; con otro navegador: CHROME_BIN=/usr/bin/brave-browser npm run test:navegador
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url));
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
let servidor, navegador, url;

before(async () => {
  servidor = createServer(async (req, res) => {
    const ruta = normalize(new URL(req.url, 'http://x').pathname);
    try {
      const cuerpo = await readFile(join(PUBLICO, ruta === '/' ? 'index.html' : ruta));
      res.writeHead(200, { 'content-type': TIPOS[extname(ruta)] ?? 'text/html' }).end(cuerpo);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${servidor.address().port}/`;
  navegador = await chromium.launch(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' });
});
after(async () => { await navegador?.close(); servidor?.close(); });

async function abrir(ancho, alto, colorScheme = 'light', opciones = {}) {
  const contexto = await navegador.newContext({ viewport: { width: ancho, height: alto }, colorScheme, ...opciones });
  const pagina = await contexto.newPage();
  pagina.setDefaultTimeout(8000);
  const fallas = [];
  pagina.on('console', (m) => m.type() === 'error' && fallas.push(m.text()));
  pagina.on('pageerror', (e) => fallas.push(e.message));
  pagina.on('response', (r) => r.status() >= 400 && fallas.push(`${r.status()} ${r.url()}`));
  await pagina.goto(url, { waitUntil: 'load' });
  return { pagina, fallas, cerrar: () => contexto.close() };
}
const recorrer = (pagina) => pagina.evaluate(async () => {
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); }
});

for (const [nombre, ancho, alto] of [['escritorio', 1440, 900], ['portátil', 1100, 720], ['tableta', 768, 1024], ['celular', 390, 844], ['celular pequeño', 320, 640]]) {
  for (const tema of ['light', 'dark']) {
    test(`${nombre} en ${tema === 'dark' ? 'oscuro' : 'claro'}: carga todo, nada se sale y se puede tocar`, async () => {
      const { pagina, fallas, cerrar } = await abrir(ancho, alto, tema);
      await recorrer(pagina);
      await pagina.waitForFunction(() => [...document.images].every((i) => i.complete || !i.getClientRects().length));
      const r = await pagina.evaluate(() => ({
        sobra: document.documentElement.scrollWidth - innerWidth,
        rotas: [...document.images].filter((i) => i.getClientRects().length && !i.naturalWidth).map((i) => i.src),
        chicos: [...document.querySelectorAll('a, button, summary')].filter((e) => !e.matches('.saltar, .puntos a')).map((e) => [e.textContent.trim() || e.className, e.getBoundingClientRect()]).filter(([, b]) => b.height && b.height < 43.5).map(([t]) => t),
        cortados: [...document.querySelectorAll('h1, h2, h3, p, li')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && !e.closest('.reparto') && (b.left < 0 || b.right > innerWidth + 1); }).map((e) => e.textContent.slice(0, 30)),
      }));
      assert.deepEqual({ ...r, fallas }, { sobra: 0, rotas: [], chicos: [], cortados: [], fallas: [] });
      await cerrar();
    });
  }
}

test('el texto se lee en claro y en oscuro (contraste de 4,5 o más)', async () => {
  for (const tema of ['light', 'dark']) {
    const { pagina, cerrar } = await abrir(1440, 900, tema);
    const malos = await pagina.evaluate(() => {
      const luz = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const lienzo = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
      const rgba = (c) => { lienzo.clearRect(0, 0, 1, 1); lienzo.fillStyle = c; lienzo.fillRect(0, 0, 1, 1); return [...lienzo.getImageData(0, 0, 1, 1).data]; };
      const fondo = (e) => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c[3] > 250) return c.slice(0, 3); } return [255, 255, 255]; };
      return [...document.querySelectorAll('h1, h2, h3, p, li, a, summary, small, .boton, .reparto span, .puntos span')].filter((e) => e.textContent.trim() && e.getClientRects().length && !e.matches('.saltar, .puntos a')).map((e) => {
        const a = luz(rgba(getComputedStyle(e).color).slice(0, 3)), b = luz(fondo(e));
        return [e.textContent.trim().slice(0, 30), (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)];
      }).filter(([, c]) => c < 4.5);
    });
    assert.deepEqual(malos, [], tema);
    await cerrar();
  }
});

test('carga rápido: menos de 300 KB al abrir en celular y la página no salta', async () => {
  const { pagina, cerrar } = await abrir(390, 844);
  await pagina.waitForTimeout(1200);
  const r = await pagina.evaluate(() => new Promise((listo) => {
    let saltos = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) saltos += e.value; }).observe({ type: 'layout-shift', buffered: true });
    setTimeout(() => listo({ saltos, kb: performance.getEntriesByType('resource').reduce((s, e) => s + e.encodedBodySize, 0) / 1024 }), 200);
  }));
  assert.ok(r.kb > 0 && r.kb < 300, `${r.kb} KB`);
  assert.ok(r.saltos < 0.05, `saltos: ${r.saltos}`);
  await cerrar();
});

test('el botón de tema cambia y se recuerda', async () => {
  const { pagina, cerrar } = await abrir(1440, 900);
  const color = () => pagina.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const claro = await color();
  await pagina.locator('.tema').click();
  const oscuro = await color();
  assert.notEqual(oscuro, claro);
  await pagina.reload();
  assert.equal(await color(), oscuro);
  await cerrar();
});

test('el selector de pantallas funciona con el teclado', async () => {
  const { pagina, cerrar } = await abrir(1440, 900);
  await pagina.locator('#ver-inicio').focus();
  await pagina.keyboard.press('ArrowDown');
  assert.equal(await pagina.evaluate(() => document.activeElement.id), 'ver-rutina');
  assert.ok(await pagina.locator('#ficha-rutina').isVisible());
  assert.ok(!(await pagina.locator('#ficha-inicio').isVisible()));
  assert.match(await pagina.locator('.selector .pila img.activa').getAttribute('src'), /app-rutina/);
  await cerrar();
});

test('«Cómo funciona»: la pantalla del celular cambia con cada paso', async () => {
  const { pagina, cerrar } = await abrir(1440, 900);
  const vistas = [];
  for (const paso of await pagina.locator('.recorrido li').all()) {
    await paso.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await pagina.waitForTimeout(250);
    vistas.push(await pagina.locator('.fijo img.activa').getAttribute('src'));
  }
  assert.deepEqual(vistas, ['directorio', 'inicio', 'rutina', 'progreso'].map((n) => `img/app-${n}.webp`));
  await cerrar();
});

test('sin JavaScript se lee completa', async () => {
  const { pagina, cerrar } = await abrir(1440, 900, 'light', { javaScriptEnabled: false });
  assert.ok(await pagina.locator('h1').isVisible());
  for (const paso of await pagina.locator('.recorrido li').all()) assert.equal(await paso.evaluate((e) => getComputedStyle(e).opacity), '1');
  await cerrar();
});
