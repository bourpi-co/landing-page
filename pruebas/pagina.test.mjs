// Revisa los archivos, sin navegador: enlaces, peso, textos y marca. Corre con `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PUBLICO = fileURLToPath(new URL('../public/', import.meta.url));
const leer = (n) => readFileSync(join(PUBLICO, n), 'utf8');
const html = leer('index.html'), css = leer('estilo.css'), js = leer('pagina.js') + leer('tema.js');
const todos = (re, texto = html) => [...texto.matchAll(re)].map((m) => m[1]);

test('los enlaces internos llevan a algo que existe', () => {
  const ids = new Set(todos(/\sid="([^"]+)"/g));
  for (const ancla of todos(/href="#([^"]*)"/g)) assert.ok(ids.has(ancla), `#${ancla} no existe`);
  for (const id of todos(/aria-(?:controls|labelledby)="([^"]+)"/g)) assert.ok(ids.has(id), `${id} no existe`);
});

test('los enlaces externos van solo a bourpi.app', () => {
  const externos = [...new Set(todos(/(?:href|content)="(https?:\/\/[^"]+)"/g))];
  assert.ok(externos.includes('https://app.bourpi.app'));
  for (const pagina of ['terminos', 'privacidad', 'soporte', 'borrar-cuenta']) assert.ok(externos.includes(`https://app.bourpi.app/${pagina}`), pagina);
  for (const url of externos) assert.match(url, /^https:\/\/(app\.)?bourpi\.app(\/|$)/, url);
});

test('no carga nada de otros servidores ni nombra el dominio en disputa', () => {
  for (const texto of [css, js]) assert.doesNotMatch(texto, /https?:\/\//);
  assert.doesNotMatch(html, /<(script|img|source|iframe)[^>]+(src|srcset)="(https?:)?\/\//);
  assert.doesNotMatch(html + css + js, /bourpi\.com/);
});

test('existen todos los archivos que usa la página, y no sobra ninguno', () => {
  const usados = new Set([
    ...todos(/(?:src|srcset|href)="((?!https?:|#)[^"]+)"/g), ...todos(/url\('([^']+)'\)/g, css),
    ...todos(/https:\/\/bourpi\.app\/(img\/[^"]+)"/g), 'index.html',
  ]);
  for (const archivo of usados) assert.ok(existsSync(join(PUBLICO, archivo)), archivo);
  const hay = readdirSync(PUBLICO, { recursive: true }).filter((f) => statSync(join(PUBLICO, f)).isFile());
  assert.deepEqual(hay.filter((f) => !usados.has(f)), []);
});

test('es liviana: menos de 600 KB en total y ninguna imagen de más de 100 KB', () => {
  let total = 0;
  for (const f of readdirSync(PUBLICO, { recursive: true })) {
    const { size } = statSync(join(PUBLICO, f));
    if (/\.(webp|png|jpg)$/.test(f)) assert.ok(size < 100_000, `${f}: ${size}`);
    if (statSync(join(PUBLICO, f)).isFile()) total += size;
  }
  assert.ok(total < 600_000, `total: ${total}`);
});

test('todas las imágenes tienen alt y medidas', () => {
  for (const img of html.match(/<img[^>]*>/g)) assert.match(img, /\swidth="\d+"\sheight="\d+"\salt="/, img);
});

test('las tiendas dicen «Próximamente» y no son enlaces', () => {
  for (const tienda of ['Google Play', 'App Store']) {
    const botones = html.match(new RegExp(`<(\\w+) class="boton tienda">(?:(?!</small>)[\\s\\S])*</small>${tienda}`, 'g'));
    assert.equal(botones?.length, 2, tienda);
    for (const b of botones) { assert.match(b, /^<span/); assert.match(b, /Próximamente en/); }
  }
});

test('la marca va como «Bourpi»; la tilde, solo en la razón social', () => {
  assert.doesNotMatch(html.replaceAll('BOÚRPI S.A.S.', ''), /boúrpi/i);
  assert.match(html, /© \d{4} BOÚRPI S\.A\.S\./);
});
