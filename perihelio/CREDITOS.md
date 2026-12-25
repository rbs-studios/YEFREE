# Perihelio: de dónde sale cada cosa

Todo el material se puede usar en un juego publicado. Si algún día copias esta carpeta a otro lado, deja este archivo dentro.

El juego, su código, las piezas, los cohetes, la base de lanzamiento, la estación, las misiones, los textos y los iconos se hicieron para YEFREE. El motor 3D también es propio: no usa Three.js ni otra librería. Los cohetes son inventados y no copian modelos ni marcas reales.

## Mapas y relieve

Todas las imágenes se recortaron, se igualaron de color y se comprimieron para el juego.

| Mundo | Fuente |
|---|---|
| Tierra | Color: NASA Blue Marble. Luces de noche: NASA Black Marble. Nubes: NOAA GMGSI, 10 de septiembre de 2024. |
| Relieve de la Tierra | Terrain Tiles (Mapzen / Tilezen, alojados por AWS). 3DEP, SRTM y GMTED2010: cortesía del U.S. Geological Survey. ETOPO1: DOC/NOAA/NESDIS/NCEI. México: *Source: INEGI, Continental relief, 2016*. |
| Alrededores de la base | Satélites Sentinel-2, escenas S2A_16QDF_20240205, S2A_16QDG_20240205, S2B_16QCF_20240213 y S2B_16QCG_20240104. *Contains modified Copernicus Sentinel data 2024.* |
| Luna | NASA / GSFC / Arizona State University (LRO: LOLA y WAC) y Clementine, publicados por USGS Astrogeology |
| Mercurio | NASA / JHUAPL / Carnegie Institution (MESSENGER), USGS |
| Venus | NASA / JPL (Magellan), USGS |
| Marte | NASA / JPL (Viking) y NASA / GSFC (MOLA), USGS |
| Fobos | Foto: Viking, NASA / JPL / USGS. Relieve: Mars Express HRSC, ESA / DLR / FU Berlin, publicado por USGS |
| Deimos | USGS Astrogeology y P. Stooke, con imágenes Viking de NASA / JPL |
| Júpiter | [Solar System Scope](https://www.solarsystemscope.com/textures/), licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es), basado en imágenes de la NASA |
| Ío, Europa, Ganimedes y Calisto | NASA / JPL (Voyager y Galileo), USGS |
| Mimas, Encélado, Tetis, Dione, Rea, Titán y Jápeto | NASA / JPL-Caltech / Space Science Institute (Cassini y Voyager), USGS |
| Miranda, Ariel, Umbriel, Titania y Oberón | NASA / JPL / USGS (Voyager 2, mosaico de Tammy Becker) |
| Tritón | NASA / JPL / USGS (Voyager 2) |
| Plutón y Caronte | NASA / JHUAPL / SwRI (New Horizons), USGS |
| Ceres y Vesta | NASA / JPL-Caltech / UCLA / MPS / DLR / IDA (Dawn), USGS |
| Forma de Eros y de Bennu | NASA 3D Resources (NASA Visualization Technology Applications and Development) |

Deimos, las lunas de Urano y las formas de Eros y Bennu llegaron a través del paquete [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (licencia MIT). Júpiter, Plutón y Mimas llegaron a través del paquete `astraeus` (licencia MIT).

**Qué no es una foto.** Saturno, Urano, Neptuno, los anillos y los cometas se dibujan por programa con sus tamaños y colores medidos. En las lunas que no tienen un mapa de alturas público, el relieve se dedujo de las sombras de las fotos. Las zonas que ninguna nave fotografió están completadas. De cerca, los cráteres chicos, las rocas y la textura del suelo los inventa el juego: ninguna sonda ha fotografiado así todos esos mundos.

## Cielo

- **Vía Láctea**: [Milky Way 360 equirectangular rendering with foreground stars removed](https://commons.wikimedia.org/wiki/File:Milky_Way_360_equirectangular_rendering_with_foreground_stars_removed.png), de Kevin M. Loch, con datos de ESA/Gaia/DPAC (Gaia EDR3). Licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.es). Se achicó y se comprimió. La imagen `mapas/via.webp` se comparte con esa misma licencia.
- **Estrellas**: catálogo de [d3-celestial](https://github.com/ofrohn/d3-celestial), de Olaf Frohn (licencia BSD de 3 cláusulas, copiada al final de este archivo).
- **Órbitas de planetas, lunas, asteroides y cometas**: elementos publicados por NASA / JPL. Los asteroides que se ven como puntos en el mapa son un dibujo del cinturón con su forma real, no objetos con nombre.

## Música

- «Órbita Infinita», «Ángeles Entre Estrellas», «Interstellar Drift» y «Weightless Gravity»: **Joacoteck X**.
- «Perihelio», «Banco de trabajo», «Cuenta regresiva», «Rompe el azul» y «Otros suelos»: compuestas para este juego. Suenan con los instrumentos de *Fluid (R3) General MIDI SoundFont*, de Frank Wen (licencia MIT).
- La música que alguien agrega con «Mi música» se queda en su navegador. No se sube a ningún lado.

## Voz y sonidos

- **Control de misión**: la voz la creó una inteligencia artificial (Supertonic 3, licencia OpenRAIL-M). No imita a ninguna persona real. El juego lo dice en *Controles y créditos*, y ese aviso tiene que quedarse.
- **Motores, viento, explosiones, pasos y botones**: el juego los genera en el momento, no son grabaciones.

## Letras

B612 y B612 Mono (Airbus, ENAC, Intactile Design) y Michroma (Vernon Adams), con licencia SIL Open Font.

## Licencia de d3-celestial

Copyright (c) 2015, Olaf Frohn. All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
