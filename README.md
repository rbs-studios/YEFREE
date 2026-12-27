# YEFREE, el juego social de RBS Studios

**[▶ Jugar YEFREE](https://rbs-studios.github.io/YEFREE/)** · gratis, en el navegador y sin descargar nada.

Tienda de juegos (`rbsgstore.html`) y el juego YEFREE (`index.html`).

## Archivos que debes añadir tú
Estos los usa el juego y no vienen en esta carpeta (respeta mayúsculas y minúsculas):

- `sprite.png`, `sprite-walk.png`, `yefito-sprite.png`, `infonito-sprite.png`
- `yefree-intro1.mp4`, `yefree-intro2.mp4`, `yefree-audio.mp3`

## Mundo 3D
`mundo3d.html` + `m3d-games.js` + `robot.glb` + `yefree-nervious.png` (todo en la misma carpeta que `index.html`). Ver `README-nube.md`, sección «Mundo 3D».

## Mascotas robot
Son Yefito, Bit y Data. `mascotas-dibujo.js` (hojas de animación, comida y muebles), `mascotas.js` (reglas y panel) y `mascotas.css`. Las hojas son `yefito-sprite.png`, `bit-quieto.png`, `bit-camina.png`, `data-quieta.png` y `data-corre.png`: para cambiar una animación, reemplaza el archivo con la misma cuadrícula.

## Página para crear la cuenta
`welcome/index.html` se abre en `/YEFREE/welcome/`. Crea cuentas o entra con una existente, y abre el juego ya dentro. Usa las mismas cuentas que la entrada del juego, que sigue igual. La dirección y la clave pública de Supabase están también ahí: si las cambias en `index.html`, cámbialas en los dos sitios.

## Google Analytics
`analitica.js` mide las visitas de todas las páginas y qué juegos se abren (evento `select_content`). El ID de medición (`G-…`) está en `ANALITICA_ID`, en la primera línea de código del archivo; si lo dejas vacío, no se envía nada. En copias locales tampoco.

## Aparecer en Google
`sitemap.xml` lista las páginas que Google debe conocer. Si añades un juego con página propia, ponle `<title>`, `<meta name="description">` y `<link rel="canonical">`, y súmalo a `sitemap.xml`. No borres `googlebe35ca51266505da.html` ni la etiqueta `google-site-verification` de `index.html`: con ellos Google comprueba que el sitio es tuyo.

## Publicar en GitHub Pages
Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
Tu sitio quedará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.
