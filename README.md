# Respaldo del sitio en vivo v13 (proicfes.com.co)

Este respaldo guarda el sitio **construido** que estaba publicado en https://proicfes.com.co
el viernes 11 de diciembre de 2026 (hora de Bogotá), antes de reemplazarlo por contenido-v3.

## Qué versión es

- Service worker: `proicfes-v13-politica-v12` (comentario del 29-oct-2026).
- Archivos principales: `assets/index-Cs9aKM4i.js` y `assets/index-Bgo8rApQ.css`, fuente Nunito.
- Incluye el «Plan Calendario B 2027» en `/plan-marzo` (examen 18 de abril de 2027,
  inscripción por WhatsApp) y las páginas legales tal como estaban en vivo.
- El código fuente de esta versión **no está en GitHub**: se subió a Cloudflare Pages
  desde una carpeta aparte. Por eso este respaldo solo contiene los archivos construidos
  (HTML prerenderizado, JS, CSS, fuentes, imágenes, `sw.js`, `manifest.json`,
  `robots.txt` y `sitemap.xml`). No sirve para editar el sitio, solo para consultarlo
  o volver a publicarlo tal cual si hiciera falta.

## Contenido

- 28 páginas HTML prerenderizadas, una por carpeta (`<ruta>/index.html`), incluida `/404`.
- `assets/`: 40 JS, 1 CSS y 2 fuentes woff2 (incluye el chunk diferido `supabase-DaueY-7D.js`).
- `images/landing/`: las 8 imágenes webp (480/800/1200).
- Iconos, `logo.svg`, `og-image-v2.jpg`, `manifest.json`, `sw.js`, `robots.txt`, `sitemap.xml`.
- `cdn-cgi/`: script de Cloudflare que decodifica los correos protegidos en 4 páginas.
  Lo agrega Cloudflare al servir; se guarda para que el respaldo se vea igual.
- `respuestas-http-en-vivo.txt`: códigos y redirecciones del servidor en vivo.

## Redirecciones del servidor en vivo (no se pueden guardar como archivos)

- `/app` -> 302 `/inicio`
- `/leaderboard` -> 302 `/yo`
- `/ponderado-claro` -> 301 `/plan-marzo`
- `/condiciones-plan-marzo` -> 301 `/plan-marzo`
- `/404.html` -> 308 `/404`

Los archivos `_headers` y `_redirects` no son públicos (responden 404), así que no están aquí.

## Cómo abrirlo

```
cd backup-en-vivo-v13-2026-12-11
python3 -m http.server 8813
```

Luego abrir http://127.0.0.1:8813/ y http://127.0.0.1:8813/plan-marzo
(el servidor local redirige `/plan-marzo` a `/plan-marzo/`, que sirve la misma página).
Las rutas que no existen no muestran la página 404 propia en un servidor simple.

Nota: las 4 páginas con correo usan la protección de correo de Cloudflare; sin el script
`cdn-cgi` el correo no se mostraría, por eso se incluyó.
