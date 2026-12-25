# RBSGstore + YEFREE

Tienda de juegos (`rbsgstore.html`) y el juego YEFREE (`index.html`).

## Archivos que debes añadir tú
Estos los usa el juego y no vienen en esta carpeta (respeta mayúsculas y minúsculas):

- `sprite.png`, `sprite-walk.png`, `yefito-sprite.png`, `infonito-sprite.png`
- `yefree-intro1.mp4`, `yefree-intro2.mp4`, `yefree-audio.mp3`

## Mundo 3D
`mundo3d.html` + `m3d-games.js` + `robot.glb` + `yefree-nervious.png` (todo en la misma carpeta que `index.html`). Ver `README-nube.md`, sección «Mundo 3D».

## Google Analytics
`analitica.js` mide las visitas de todas las páginas y qué juegos se abren (evento `select_content`). Para activarlo, pega el ID de medición (`G-…`) en `ANALITICA_ID`, en la primera línea de código del archivo. Con el ID vacío no se envía nada, y en copias locales tampoco.

## Publicar en GitHub Pages
Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
Tu sitio quedará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.
