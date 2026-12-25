# Capacitación Técnica

Página del curso, simulador CNC y CAM. Se publica la carpeta completa: `index.html` ya no funciona sola.

## Cambios frecuentes

- **Fechas, cupo y costo de los cursos:** lista `PROXIMOS_CURSOS` al inicio de `js/sitio.js`.
- **Seguridad:** `_headers` define qué puede cargar la página. Si se agrega un servicio externo, hay que permitir ahí su dominio exacto.

## Archivos que se generan

No se editan a mano `css/sitio.css` ni `js/simulador.js`.

Después de cambiar clases de Tailwind en `index.html` o `js/sitio.js`:

    npx tailwindcss@3.4.17 -c tailwind.config.js -i css/fuente.css -o css/sitio.css --minify

Después de cambiar `js/fuente/simulador.js`:

    npm install --no-save three@0.160.0 esbuild
    npx esbuild js/fuente/simulador.js --bundle --minify --format=esm --charset=utf8 --legal-comments=eof --outfile=js/simulador.js
