# Web de presentación de Bourpi

La página de `bourpi.app`: qué es Bourpi, para quién y cómo empezar. HTML, CSS y JavaScript sin framework.

| Carpeta o archivo | Qué es |
|---|---|
| `public/` | La página completa. Es lo único que se publica |
| `pruebas/` | Pruebas de archivos y pruebas en un navegador real |
| `Dockerfile`, `nginx.conf` | El servidor (puerto 3000) |

## Verla
```bash
npm run ver      # http://localhost:4300
```

## Probarla
```bash
npm install
npm test                                                      # enlaces, peso, textos y marca
CHROME_BIN=/usr/bin/brave-browser npm run test:navegador      # celular y escritorio, claro y oscuro
```

## Reglas
- **Colores:** tinta, papel y un acento (teal). Las variables están al inicio de `public/estilo.css`.
- **Nombre:** «Bourpi», sin tilde. La razón social es BOÚRPI S.A.S.
- **Enlaces:** solo a `bourpi.app` y `app.bourpi.app`.
- **Tiendas:** los botones dicen «Próximamente» y no son enlaces. Al publicar la app se cambian por las insignias oficiales.
- **Fotos:** solo con licencia comercial y sin marcas visibles. Fuente de cada una: `docs/fuentes-de-imagenes.md`, en el repo de documentos.

La página anterior quedó en la etiqueta `respaldo-landing-vieja-2026-12-29`.
