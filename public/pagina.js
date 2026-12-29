// Botón de tema: sigue al sistema hasta que la persona elige.
const raiz = document.documentElement;
const oscuroDelSistema = matchMedia('(prefers-color-scheme: dark)');
const esOscuro = () => (raiz.dataset.tema ? raiz.dataset.tema === 'oscuro' : oscuroDelSistema.matches);
for (const boton of document.querySelectorAll('.tema')) {
  const nombrar = () => boton.setAttribute('aria-label', esOscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  nombrar();
  boton.addEventListener('click', () => {
    raiz.dataset.tema = esOscuro() ? 'claro' : 'oscuro';
    try { localStorage.setItem('tema', raiz.dataset.tema); } catch { /* sin almacenamiento */ }
    nombrar();
  });
}

// Selector de pantallas (como el reparto de personajes): clic y flechas del teclado.
const pestanas = [...document.querySelectorAll('.reparto [role=tab]')];
const pantallas = [...document.querySelectorAll('.selector .pila img')];
const fichas = [...document.querySelectorAll('.ficha')];
function mostrar(i, enfocar) {
  pestanas.forEach((p, k) => { p.setAttribute('aria-selected', k === i); p.tabIndex = k === i ? 0 : -1; });
  pantallas.forEach((p, k) => p.classList.toggle('activa', k === i));
  fichas.forEach((f, k) => { f.hidden = k !== i; });
  if (enfocar) pestanas[i].focus();
}
pestanas.forEach((p, i) => {
  p.addEventListener('click', () => mostrar(i));
  p.addEventListener('keydown', (e) => {
    const paso = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (paso) { e.preventDefault(); mostrar((i + paso + pestanas.length) % pestanas.length, true); }
  });
});
// Puntos laterales y barra de descarga.
const barra = document.querySelector('.barra');
const portada = document.querySelector('.portada'), bajar = document.querySelector('#descargar');
const visibles = new Map();
const mirar = new IntersectionObserver((v) => {
  for (const x of v) visibles.set(x.target, x.isIntersecting);
  barra.hidden = Boolean(visibles.get(portada) || visibles.get(bajar));
}, { threshold: .35 });
mirar.observe(portada); mirar.observe(bajar);
const enlaces = new Map([...document.querySelectorAll('.puntos a')].map((a) => [a.hash.slice(1), a]));
const centro = new IntersectionObserver((v) => {
  for (const x of v) if (x.isIntersecting) { enlaces.forEach((a) => a.removeAttribute('aria-current')); enlaces.get(x.target.id)?.setAttribute('aria-current', 'true'); }
}, { rootMargin: '-50% 0px -50% 0px' });
document.querySelectorAll('main > section').forEach((s) => centro.observe(s));
// «Cómo funciona»: la pantalla del celular fijo sigue al paso que está en el centro.
const pasos = [...document.querySelectorAll('.recorrido li')], vistas = [...document.querySelectorAll('.fijo img')];
const irAlPaso = (i) => { pasos.forEach((p, k) => p.classList.toggle('activa', k === i)); vistas.forEach((v, k) => v.classList.toggle('activa', k === i)); };
irAlPaso(0);
const paso = new IntersectionObserver((v) => { for (const x of v) if (x.isIntersecting) irAlPaso(pasos.indexOf(x.target)); }, { rootMargin: '-50% 0px -50% 0px' });
pasos.forEach((p) => paso.observe(p));
