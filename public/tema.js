// Va en el <head>: pone el tema elegido antes de pintar, para que la página no parpadee.
document.documentElement.classList.remove('sin-js');
try { const t = localStorage.getItem('tema'); if (t === 'claro' || t === 'oscuro') document.documentElement.dataset.tema = t; } catch { /* sin almacenamiento */ }
