# Guardar tu cuenta en la nube (Supabase) — 5 minutos

Sin esto, YEFREE guarda tu progreso solo en el navegador de cada computador.
Con esto, inicias sesión en cualquier dispositivo y tienes tus monedas, insignias, compras y amigos.

## 1. Crea el proyecto (gratis)
1. Entra a https://supabase.com y crea una cuenta.
2. **New project** → ponle un nombre (ej. `yefree`), una contraseña de base de datos y una región cercana.

## 2. Crea la tabla de guardados
En el menú **SQL Editor → New query**, pega esto y pulsa **Run**:

```sql
create table if not exists public.yefree_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
-- Desde 2026 Supabase NO da permisos automáticos a las tablas nuevas: hay que concederlos
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.yefree_saves to authenticated;
-- Seguridad: cada persona solo ve y escribe SU fila
alter table public.yefree_saves enable row level security;
drop policy if exists "own select" on public.yefree_saves;
drop policy if exists "own insert" on public.yefree_saves;
drop policy if exists "own update" on public.yefree_saves;
create policy "own select" on public.yefree_saves for select using (auth.uid() = user_id);
create policy "own insert" on public.yefree_saves for insert with check (auth.uid() = user_id);
create policy "own update" on public.yefree_saves for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Se puede ejecutar varias veces sin error. La tabla se llama `yefree_saves`; si prefieres otro nombre, cámbialo en el SQL y en `table:` dentro de `const CLOUD` del juego.

## 3. Desactiva la confirmación por correo
**Authentication → Sign In / Providers → Email** → apaga **Confirm email** y guarda.
(Si no, las cuentas nuevas no podrán entrar, porque los usuarios sin correo usan uno interno.)

## 4. Copia tus dos datos
**Project Settings → API**:
- **Project URL** (algo como `https://abcdefgh.supabase.co`)
- **anon public** key (la clave larga marcada como `anon` `public`)

⚠️ Usa SIEMPRE la `anon`. Nunca pegues la `service_role`: esa es secreta.
La `anon` puede ser pública porque las reglas del paso 2 solo dejan a cada persona leer y escribir SU guardado.

## 5. Pégalos en el juego
Abre `yefree-salas-mejoradas.html`, busca `const CLOUD` y rellena:

```js
const CLOUD = Object.assign({ url: 'https://TU-PROYECTO.supabase.co', key: 'TU_CLAVE_ANON', table: 'yefree_saves' }, window.YEFREE_CLOUD || {});
```

Sube el archivo a GitHub y listo.

## Cómo se usa
- La **primera vez** inicia sesión en el dispositivo donde YA tienes tu progreso: eso crea tu cuenta en la nube y sube tus datos.
- Luego, en cualquier otro dispositivo, escribe **el mismo usuario o correo** y la misma contraseña.
- Si te equivocas de contraseña, el juego te lo dice (antes cualquiera podía entrar con cualquier clave).
- No juegues con la misma cuenta en dos dispositivos a la vez: gana el último que guarda.

## Si no se guarda: usa «🔍 Probar la nube»
Inicia sesión con tu cuenta, abre **Perfil → 🔍 Probar la nube**. Te dice con ✅/❌ cuál paso falla:
- **"Confirm email" ENCENDIDO** → apágalo en Authentication → Providers → Email.
- **No existe la tabla** → ejecuta el SQL de arriba (SQL Editor → Run).
- **Faltan los PERMISOS (GRANT)** → ejecuta el SQL completo: desde 2026 Supabase no da permisos a las tablas nuevas.
- **Las políticas RLS bloquean** → comprueba que las 3 políticas existan y que ejecutaste el SQL en el mismo proyecto que la URL del juego.
- **Supabase rechazó la clave** → revisa que pegaste la clave `anon` y la URL de tu proyecto.

Otros motivos frecuentes:
- **Escribiste distinto el usuario** en cada dispositivo (en Perfil se ve "Cuenta en la nube: …"; debe ser idéntica).
- **El navegador guardó la versión vieja de la página**: recarga con Ctrl+F5 (en el celular, borra la caché del sitio).
- Si ya habías creado la cuenta vacía en otro dispositivo, no pasa nada: el juego se queda con el guardado que tenga **más progreso**.

---

# 🛠️ Panel de administrador — guía paso a paso (Supabase)

> Lo que publiques se guarda en Supabase y **lo comprueba el servidor**: solo tu cuenta de administrador puede escribir; los demás solo leen.

## Antes de empezar
- Ya debes tener funcionando la nube (tabla `yefree_saves`). Si en Perfil → «🔍 Probar la nube» sale todo ✅, estás listo.
- Abre https://supabase.com/dashboard e inicia sesión. Entra a tu proyecto (el de la URL `…pcllhvfmqyeiuonubbqh…`).

## PASO A — Crear las tablas y los permisos (una sola vez)
1. En el menú de la izquierda pulsa **SQL Editor** (icono `</>`).
2. Pulsa **New query** (arriba a la izquierda).
3. Borra lo que haya y **pega TODO** este bloque:

```sql
create table if not exists public.yefree_global (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.yefree_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
grant usage on schema public to anon, authenticated;
grant select on table public.yefree_global to anon, authenticated;
grant insert, update on table public.yefree_global to authenticated;
grant select on table public.yefree_admins to authenticated;
alter table public.yefree_global enable row level security;
alter table public.yefree_admins enable row level security;
drop policy if exists "global read" on public.yefree_global;
drop policy if exists "global admin insert" on public.yefree_global;
drop policy if exists "global admin update" on public.yefree_global;
drop policy if exists "admins read self" on public.yefree_admins;
create policy "global read" on public.yefree_global for select using (true);
create policy "global admin insert" on public.yefree_global for insert
  with check (exists (select 1 from public.yefree_admins a where a.user_id = auth.uid()));
create policy "global admin update" on public.yefree_global for update
  using (exists (select 1 from public.yefree_admins a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.yefree_admins a where a.user_id = auth.uid()));
create policy "admins read self" on public.yefree_admins for select using (user_id = auth.uid());
```

4. Pulsa **Run** (o Ctrl+Enter). Si aparece un aviso por los `drop policy`, confirma con **Run this query**.
5. Debe decir **«Success. No rows returned»**. Eso es lo normal.
6. Compruébalo: menú **Table Editor** → deben aparecer las tablas `yefree_global` y `yefree_admins` (y `yefree_saves`).

## PASO B — Crear tu cuenta de administrador en el juego
1. Abre tu juego y entra como **`Joacoteck X`** con tu código de OWNER.
2. Espera a ver «☁️ Guardado en la nube ✓» en Perfil.
3. En Supabase ve a **Authentication → Users**. Debe aparecer el correo **`joacoteck_x@yefree.users`**. Si no aparece, el juego no tiene la nube activada (revisa Perfil → 🔍 Probar la nube).

> ⚠️ Hazlo cuanto antes: quien registre primero ese usuario se queda con él.

## PASO C — Convertir esa cuenta en administradora
1. Vuelve a **SQL Editor → New query**, pega y pulsa **Run**:

```sql
insert into public.yefree_admins (user_id)
select id from auth.users where email = 'joacoteck_x@yefree.users'
on conflict do nothing;
```

2. Para comprobarlo, nueva consulta: `select * from public.yefree_admins;` → debe salir **1 fila**.
   - Si sale **0 filas**: la cuenta aún no existe (repite el Paso B y revisa el correo en Authentication → Users).

## PASO D — Usar el panel
1. Recarga el juego (Ctrl+F5) y entra como Joacoteck X.
2. **Perfil → 🛠️ Panel de administrador** → escribe tu código.
3. Crea lo que quieras y pulsa **📣 Publicar para TODOS**. Debe decir «✅ Publicado».

### Qué puedes hacer
- 🎁 **Regalos** — dinero (con cantidad y botones rápidos 50/100/500/1000/5000/10000), insignias, accesorios, colores y muebles de cabaña (de 1 a 10 unidades).
  - **A TODOS:** lo recibe una vez cada jugador que ya jugaba cuando lo publicaste, aunque entre más tarde (hasta que caduque). Las cuentas y los invitados que llegan después no lo reciben.
  - **Solo a los CONECTADOS ahora:** lo recibe únicamente quien está jugando en ese momento (el panel te muestra cuántos y quiénes son).
- 🏅 **Insignias propias** — creas nombre, emoji, color, «arcoíris» u «oculta hasta recibirla», y la regalas a todos o solo a los conectados.
- 🎉 **Eventos** — fiesta de temporada (la del mes, apagada o una a tu elección, con vista previa solo para ti), Halloween (automático/encendido/apagado), monedas x2/x3/x5/x10 en minijuegos y un anuncio para todos.
- 🎵 **Canciones** — fuerza una canción para todos o añade canciones nuevas a la radio (el archivo debe estar en tu GitHub).

### Si algo falla
| Mensaje | Qué hacer |
|---|---|
| «tu cuenta aún no es administradora» | Repite el Paso C |
| «permission denied» / 403 al publicar | Repite el Paso A completo (incluye los `grant`) |
| «no existe la tabla» | Repite el Paso A |
| El botón 🛠️ no aparece | Debes entrar como `Joacoteck X` con tu código de OWNER |

## Seguridad: importante
Tu contraseña de administrador es la misma de tu cuenta Joacoteck X. Si es corta o se parece a una fecha, se puede adivinar porque el juego es público. Usa una frase **larga y única**.

## Si un regalo no llega
El panel ahora te lo dice. En la pestaña 🎁 Regalos:
1. **Lista de conectados:** si junto a un nombre sale **⚠ versión vieja**, esa persona tiene abierta una versión antigua del juego (sin panel de regalos). Debe **recargar con Ctrl+F5** (o cerrar y abrir la pestaña). Sin eso, NO puede recibir nada.
2. **Después de publicar**, cada regalo muestra «✔ N de M lo recibieron». Si N es menor que M, los que faltan tienen versión vieja o no están conectados a la nube.
3. Recuerda: añadir un regalo solo lo deja en el **borrador**. Hasta que no pulses **📣 Publicar para TODOS** no se envía. Debe decir «✅ Publicado».
4. La lista «solo conectados» se toma **en el momento de publicar**. Quien entre después no lo recibe (usa «A TODOS» si quieres incluirlo).
5. Si el estado dice ❌ con 403, repite el Paso A completo (incluye los `grant`).
6. Si el panel dice «No veo a nadie más conectado», el multijugador no está llegando: comprueba que tú y el otro jugador veáis «En línea · Multijugador Global Activo».

## Actualizar el juego sin quedarte con la versión vieja
- Cada vez que subes un `index.html` nuevo, sube también **`version.json`** (viene en el zip). Con eso, quien tenga el juego abierto ve un aviso verde «🔄 Hay una versión nueva» y se actualiza con un toque.
- GitHub Pages guarda copias hasta 10 minutos. Si alguien sigue con la versión vieja, que abra el juego con **`?v=2`** al final del enlace (ej. `https://tu-usuario.github.io/yefree/?v=2`) o use **Ctrl+Shift+R**.
- **Borra o reemplaza `yefree-salas-mejoradas.html`** en tu repositorio: el del zip es solo un redireccionador. Si quedó el archivo antiguo (el juego completo viejo), quien entre por ese enlace nunca verá el panel ni recibirá regalos por mucho que recargue.
- En el panel de admin, junto a cada conectado ves su versión y el archivo desde el que juega (ej. «⚠ versión vieja · yefree-salas-mejoradas.html»).


---

## 🌐 Mundo 3D (nuevo)

Archivos nuevos (súbelos junto a `index.html`, misma carpeta):
`mundo3d.html`, `m3d-games.js`, `robot.glb`, `yefree-nervious.png`.

**Qué hace**
- En el menú principal de YEFREE hay un botón **🌐 Mundo 3D**. Te lleva a `mundo3d.html`, donde tu sprite 2D (`yefree-nervious.png`) se digitaliza y se convierte en el robot 3D (`robot.glb`).
- Luego aparece un menú estilo Roblox con juegos: **Obby Arcoíris** (999.999 niveles generados por número), **Fábrica de Robots Tycoon**, **Isla Cristal** (aventura) y **Lluvia de Meteoritos** (supervivencia). Con buscador, favoritos y «continúa jugando».
- Las monedas que ganas en el Mundo 3D se suman a tu cuenta (límite: 500 🪙 al día para que no se pueda «granjear»). Si entraste con cuenta, se suben a la nube.
- Controles: WASD/flechas + Espacio, ratón para la cámara; en el móvil, joystick y botón de salto.

**Panel de administrador → pestaña 🌐 Mundo 3D**
1. **Enviar a todos a un juego**: elige el juego (y el nivel si es Obby) y pulsa *Enviar a todos ahora*. Los jugadores conectados ven un aviso de 5 s (pueden cancelar) y entran solos. Funciona desde YEFREE y desde dentro del propio Mundo 3D. No usa tablas nuevas: viaja en la misma configuración global (`yefree_global`).
2. **Añadir juegos a «Comunidad»**: nombre, emoji y un enlace `https://…` (o un `.html` de tu sitio). Se abre dentro del Mundo 3D. Así puedes meter tantos juegos web como quieras.

**Importante**
- No hay que ejecutar SQL nuevo.
- `index.html` y `mundo3d.html` tienen que ser de la misma versión (`2026.12.26-a`): sube también `version.json`.
- El modelo 3D (`robot.glb`) es una versión optimizada (1,4 MB) del archivo original de 12 MB.
- Los 4 juegos clásicos (Obby, Tycoon, Isla, Meteoritos) son para una persona: no ves a otros jugadores dentro de ellos. El **Modo Caos** es la excepción — ahí sí te ves con los demás (ver abajo).

---

## 🎉 Modo Caos — la fiesta en vivo del administrador (nuevo)

Es un quinto espacio del Mundo 3D, pero **oculto**: no aparece en el buscador ni en ninguna lista. Solo se puede entrar de dos formas: tú lo activas, o ya estás dentro cuando otro jugador llega.

**Cómo activarlo**
1. Entra al panel de administrador → pestaña **🌐 Mundo 3D**.
2. En «Enviar a todos a un juego», elige **🎉 Fiesta del Admin (Modo Caos)** y pulsa **Enviar a todos ahora**.
3. Todos los conectados ven el aviso y entran solos a la arena. A ti (el administrador) NO te manda automáticamente — entra tú mismo al Mundo 3D normalmente; vas a ver la tarjeta «Recomendado por el administrador» con tu Modo Caos, o puedes simplemente seguir ahí si ya estabas dentro probándolo.
4. Dentro de la arena, como eres el administrador, aparece abajo a la derecha tu **panel de DJ** 🎛️ con música y una botonera de eventos en vivo: lluvia de monedas, suelo de lava que se va cerrando, **vuelo** (mantener presionado saltar para volar), gigante/diminuto, congelar, rayos, cámara lenta, disfraz al azar, teletransporte, el «Ojo del Admin» (arrastra para perseguir), mascota dorada, Simón Dice, votación en vivo, **gravedad cero**, **piso resbaladizo**, **invertir controles**, **lluvia de meteoritos** y un botón para hacer explotar a todos de golpe. Arriba de la botonera se ve qué eventos están activos ahora mismo, con un botón ✕ para apagar cada uno por separado.
5. Todo lo que actives se ve al instante en la pantalla de cada jugador — música y eventos son globales, llegan a todos sin importar en qué sala estén. Si un jugador se une tarde o reinicia a mitad de la fiesta, en unos segundos se pone solo al día con lo que esté activo en ese momento (ver "Sincronización" más abajo).

**Qué pasa cuando algo "malo" te agarra**: tu personaje sale volando, explota en pedazos en el aire y cae dando vueltas, de forma exagerada y cómica (nadie pierde monedas ni nada permanente — es solo el show). Vuelve a armarse solo al aterrizar — **ya no se queda congelado girando en el aire para siempre** (ese bug ya está arreglado: ahora recuperas control de tu personaje y de la cámara en cuanto tocas el suelo, incluso si te atacó un cangrejo). Con los cangrejos de Crab Rave, el "ataque" te deja flotando unos 3 segundos en el aire antes de caer de cabeza, como el chiste de Peter de Family Guy.

**🛡️ Zonas seguras**: hay dos círculos verdes marcados en el mapa (con un cartel "Zona segura"). Ahí dentro no te afecta la lava, el Ojo del Admin, los rayos ni los meteoritos — es un refugio para descansar de los efectos "destructivos" del caos. El botón de explotar a todos y los rayos dirigidos sí respetan esas zonas; los eventos que no son de ataque directo (vuelo, gigante, disfraz, etc.) siguen aplicándose igual en todos lados, porque no hacen daño.

**🎖️ Admin por 60 segundos**: si sobrevives lo suficiente dentro del Modo Caos (sin que el administrador oficial te explote), te ganas tú mismo un mini-panel de admin temporal por 60 segundos, con un puñado de travesuras (monedas, gigante/diminuto, disfraz, teletransporte) para usar con los demás jugadores. Se nota porque aparece arriba de la pantalla un cartelito dorado con la cuenta regresiva. No reemplaza al panel completo del administrador real — es solo para divertirse un rato.

**Vuelo** (antes era "gravedad invertida"): al activarlo, los jugadores pueden volar de verdad — mantén presionado el botón de saltar (o la barra espaciadora) para subir, y suelta para bajar suavemente. Ya no sale nadie disparado sin control.

**3 canciones exclusivas que transforman el mapa** (solo las puede poner el administrador, igual que el resto del panel de DJ): en el selector de música aparecen separadas como "Exclusivas del Admin". Hace falta subir estos 3 archivos de audio junto a los otros 4 que ya tenías (mismo lugar, mismo nombre exacto):
   - `CrabRave.mp3` → el mapa se llena de islas con cangrejos bailando que de vez en cuando atacan y mandan a volar a quien tengan cerca.
   - `CandyLand.mp3` → aparece un escenario de DJ rodeado de dulces gigantes (paletas, gomitas, bastones de caramelo).
   - `RelaxedScene.mp3` → el mapa se transforma en una cabaña de madera acogedora, con fogón, sofá y mesa.
   Si no subes esos 3 archivos, esas opciones del menú simplemente no sonarán (pero el cambio de mapa sí ocurre igual, porque es independiente del audio).

**Salas (máximo 12, ideal 6)**: para que no se amontonen 50 personas en una sola pantalla, al entrar al Modo Caos cada jugador se reparte automáticamente en una sala de hasta 12 (lo ideal son 6). La música y los eventos del admin siempre llegan a TODAS las salas por igual — lo único que cambia por sala es a quién ves moviéndose y el chat de texto. Al entrar aparece una ventana breve donde puedes escribir el nombre de un amigo para intentar entrar a su misma sala (si esa sala ya tiene 12, no se puede forzar más).
- **Mientras escribes el nombre, la ventana ya no se cierra sola** — antes se reiniciaba a los 1.3 segundos y no daba tiempo de escribir nada; ahora espera a que presiones Enter o el botón "Entrar ahora".
- **Si ya hay gente en la fiesta, te conecta casi al instante** (apenas una fracción de segundo) en vez de hacerte esperar siempre el tiempo completo. Solo espera un poco más (unos 2-3 segundos) cuando no hay absolutamente nadie más, para darte tiempo de crear una sala nueva.
- Esto sigue siendo "mejor esfuerzo" sin servidor propio: con mucha gente entrando exactamente al mismo segundo, podría fallar el emparejamiento alguna vez — por eso existe la opción de buscar a tu amigo por nombre.

**Chat de texto**: abajo a la izquierda hay un chat (ícono 💬) para escribirle a los demás jugadores de tu misma sala.

**Sincronización al reiniciar o unirse tarde**: antes, si reiniciabas el Modo Caos (botón "Reiniciar" del menú de pausa), los efectos que el admin tenía activos en ese momento (vuelo, tema, gigante, etc.) desaparecían de tu pantalla aunque siguieran activos para los demás. Ya está arreglado: mientras hay un administrador conectado, cada pocos segundos se manda un "resumen" de lo que está activo ahora mismo, y cualquiera que se una tarde o reinicie se pone al día solo en unos segundos. Es "mejor esfuerzo" igual que las salas: si por mala suerte un evento termina justo antes de que te pongas al día, puede que no te llegue a mostrar — pero nunca se queda pegado para siempre, porque todos los efectos se apagan solos pasado un rato.

**Detalles técnicos**
- No usa tablas nuevas ni Supabase: los eventos viajan en vivo por el mismo sistema de mensajería (MQTT) que ya usa el chat y la presencia del Mundo 3D.
- No hay que subir ningún archivo nuevo para que funcione lo básico — solo los 3 mp3 nuevos si quieres las canciones exclusivas con cambio de mapa.
- El reparto en salas usa las mismas señales de posición que ya viajan por la red (no agrega tráfico extra): cada jugador escucha brevemente al entrar para contar cuánta gente hay en cada sala antes de elegir.
- **Lo que decidí NO incluir por ahora, para no arriesgar un efecto roto**: un modo "solo cabeza gigante" (el robot 3D no tiene sus partes separadas de forma confiable para escalar solo la cabeza sin verse mal) y la posibilidad de invocar un obstáculo gigante físico en el mapa (necesitaría un sistema de colisiones dinámico más complejo). Si más adelante quieres que lo intente de todos modos, dímelo y lo armamos con cuidado.

---

## 🔫 Rivals: Caos Total — el Admin Abuse en versión shooter 3D (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Acción**). El Modo Caos de la fiesta sigue igual que antes: esto es aparte y más grande.

**Archivos que hay que subir (todos en la misma carpeta que `mundo3d.html`)**
- `arena-caos.html`, `arena-caos.js`, `arena-armas.js`, `arena-mundo.js`, `arena-modelos.js`, `arena-robot.js` y `arena-lote.js` (este último es nuevo en la versión `2026.12.25-e`; sin él Rivals no abre)
- `robot.glb` (ya lo tienes del Mundo 3D) y **`robot-lite.glb`** (nuevo: una copia del mismo robot con menos detalle para los personajes que están lejos)
- la carpeta **`fx/`** completa, con los 57 sonidos que me pasaste (tal cual, con los mismos nombres). Sin esa carpeta el juego funciona, pero sin los sonidos meme (los disparos sí suenan, porque se generan solos).
- y como siempre `index.html`, `mundo3d.html`, `m3d-games.js` y `version.json` (versión `2026.12.26-a`).

**Cómo se entra**
- Desde el Mundo 3D: tarjeta **Rivals: Caos Total**.
- Como administrador: panel → 🌐 Mundo 3D → «Enviar a todos a un juego» → **🔫 Rivals: Caos Total**. A todos se les abre la pantalla de inicio y solo tienen que pulsar **JUGAR** (el navegador exige ese clic para el sonido y para capturar el ratón).

**Cómo se juega**
- Primera persona, todos contra todos, rondas de 3 minutos (12 s de calentamiento antes y 14 s de resultados después).
- Movimiento rápido: correr, deslizarse (C corriendo), impulso lateral (F), bunny hop (saltar justo al caer).
- Estilo Fortnite: cofres dorados, armas en el suelo con rayo del color de su rareza, vida y escudo (vendas, hamburguesa, pociones, Jarra Gloglo), **construir** paredes/rampas/pisos con madera (B), tormenta que se cierra desde el minuto 1, reaparecer cayendo del cielo con planeador y plataformas verdes que te lanzan.
- **167 armas**: 17 tipos (pistola, revólver, subfusil, rifles, escopetas, francotirador, ametralladora, minigun, lanzacohetes, lanzagranadas, ballesta, cañón de riel, lanzallamas, cuerpo a cuerpo…) en 6 rarezas, más 65 armas especiales con nombre propio y su propio efecto (Escopeta Chancla, Lanza-Pollos, Sartén Legendaria, Bumerán, Congelador 3000, Encogedor, Martillo del Ban…). Las mecánicas siguen siendo esas 17, pero **cada arma tiene su propio modelo 3D**: se genera por código (cañón, cargador, mira, culata, accesorios y pintura según su rareza), así que no hay dos iguales y las especiales tienen forma propia (chancla, pollo, sartén, plátano, guitarra…). Se pueden ver todas, con su imagen, en el botón **Arsenal**.
- Bots: rellenan la sala hasta 6 combatientes (si entran más personas, se van yendo). Salas de hasta 12; al pulsar JUGAR te mete en la sala con más gente que tenga lugar, o en la de tu amigo si escribes su nombre.

**Admin Abuse (34 eventos)**
- Tecla **P** abre el panel. Lo pueden usar: el administrador (cuando quiera, y puede mandar el evento a TODAS las salas), quien **ganó la ronda anterior** (durante el primer minuto de la siguiente, con 5 s entre evento y evento) y cualquiera que esté solo con bots (modo práctica).
- Si nadie tiene el panel, el **Director Caótico** lanza un evento al azar cada 25 segundos. Si la ronda la ganó un bot, ese bot se vuelve el admin y trolea solo.
- Algunos eventos: ¡Armas de agua! (0 daño, empujan, con el trombón triste en bucle), Balas boomerang, Cabezones + gravedad lunar, Solo cuchillos gigantes, Controles borrachos, Mundo al revés, Empuje nuclear, **To Be Continued** (cada eliminación pone cámara lenta, congela todo en sepia y aparece el cartel con la canción), Omae wa mou shindeiru, Hay un impostor, Reunión de emergencia, Apagón (con susto al final), Baile obligatorio, Pedo-propulsión, Caja misteriosa, Lluvia de legendarias, Error 404, Balas de pollo, Muerte súbita y más.
- Si alguien entra o recarga a mitad de un evento, se le sincroniza solo en un par de segundos.

**Gráficos (versión 2026.12.20-f)**
- Los personajes (tú, tus amigos y los bots) son el **robot de YEFREE**, con el color de cada jugador en las piezas doradas y los ojos encendidos (naranjos los jugadores, rojos los bots). En primera persona se ven sus brazos sujetando el arma.
- Mapa rehecho con texturas, cielo con nubes, sol con sombras, pasto que se mueve con el viento, árboles, rocas, faroles, cercas, banderas e islas flotantes a lo lejos. Tormenta y lava animadas.
- El inventario, la lista de bajas y el Arsenal muestran la imagen real de cada arma.
- **Ajuste de gráficos** (en la pantalla de inicio y en la pausa): *Alta* (sombras nítidas + brillo), *Media* (la que viene por defecto en celular) y *Baja* (sin sombras, para equipos lentos). Se guarda en el navegador.
- **Sonidos de muerte**: el que suena en una muerte no puede volver a sonar en las 4 muertes siguientes (hay 8 en la lista, así que siempre hay variedad).

**Monedas**: 3 por eliminación + 15 si ganas la ronda + 3 por jugarla, hasta 60 por ronda, siempre dentro del límite diario del Mundo 3D. Solo se cobran si entras desde el Mundo 3D (abierto suelto, el juego funciona pero no da monedas).

**Limitaciones honestas**
- Igual que el resto del Mundo 3D, no hay un servidor que vigile las partidas: cada jugador decide sus propios impactos. Para jugar entre amigos va bien; alguien que sepa programar podría hacer trampa.
- El emparejamiento de salas y la sincronización (cofres, botín, construcciones) son "mejor esfuerzo": si se pierde algún mensaje en la red, puede pasar que alguien vea un cofre cerrado que otro ya abrió.
- 4 sonidos del ZIP no tenían un nombre claro (`akh.mp3`, `echo3b.mp3`, `cave11_0QWMESM.mp3`, `tmp_7901-951678082.mp3`) y no los puedo escuchar, así que suenan al azar como "sonido misterioso" cuando un admin trolea. Si me dices qué son, los pongo donde mejor encajen.
- En celular funciona con controles táctiles, pero se juega mejor en computador. El robot es un modelo detallado: en equipos lentos o celulares viejos conviene poner los gráficos en *Baja*.
- Los modelos de las armas están hechos por código a partir de piezas (cajas, cilindros, perfiles), no esculpidos a mano en un programa 3D: se ven limpios y distintos entre sí, pero de cerca se nota que son formas geométricas.

---

## ⚽ Golazo: Fútbol Ragdoll — partidos con relator en vivo (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Deportes**). Los jugadores tienen cuerpo humano y físico: chocan, tropiezan y caen de verdad. Un relator con voz cuenta en español lo que va pasando.

**Archivos (todos en la misma carpeta que `mundo3d.html`)**
- `golazo.html`, `golazo.js`, los 16 archivos que empiezan con `golazo-` y terminan en `.js`, y `golazo-mini.jpg` (la imagen de la tarjeta).
- la carpeta **`golazo/`** completa: cuerpos, animaciones, sonidos y voces (unos 11 MB; el juego baja solo lo que necesita).
- `index.html`, `mundo3d.html` y `m3d-games.js`, que ahora incluyen la tarjeta del juego, y `version.json` (versión `2026.12.24-a`). Los navegadores guardan la lista de juegos unos 10 minutos: el número de versión nuevo es lo que hace que la tarjeta aparezca enseguida.
- No hay que ejecutar SQL nuevo.

**Cómo se entra**
- Desde el Mundo 3D: tarjeta **Golazo: Fútbol Ragdoll**.
- Como administrador: panel → 🌐 Mundo 3D → «Enviar a todos a un juego» → **⚽ Golazo: Fútbol Ragdoll**.

**Qué se puede jugar**
- **Partido** contra bots: 3, 5 o 7 por equipo, cuatro dificultades, ocho equipos inventados, de día, de tarde o de noche. Si termina empatado hay gol de oro y después penales.
- **En línea**: creas una sala y compartes el código o el enlace. También hay *Partida rápida*. Los puestos libres los ocupan bots y se puede entrar con el partido empezado. Si se va quien creó la sala, el partido sigue.
- **Penales**: pateas y atajas, a cinco tiros.
- **Entrenar**: una lista te va enseñando cada movimiento.

**Controles**

| Acción | Teclado y ratón |
|---|---|
| Correr / a toda velocidad / caminar | WASD o flechas / Shift / C |
| Pegarle a la pelota (mantener = más fuerza) | J o clic izquierdo |
| Tiro colocado con efecto | X + J |
| Pase / globo o centro | K o clic derecho / L |
| Quitar la pelota / barrida | E / F |
| Saltar y cabecear | Espacio |
| Volea, palomita o chilena | J con la pelota en el aire (de espaldas al arco sale la chilena) |
| Atajar | G toma al arquero; dirección + Espacio |
| Regate / pedir la pelota | R / Z |
| Deslizarse por el pasto / dejarse caer | Shift + C / T |
| Celebrar | teclas 1 a 0 |
| Cambiar de jugador / cámara / pausa | Q / V / P |

En el celular aparecen palanca y botones. También funciona con mando.

**El relator**
- Escucha lo mismo que mueve el marcador: pases, quites, tiros, atajadas, caídas, goles. Antes de decir cada frase comprueba que siga siendo verdad, y una jugada importante interrumpe a otra menor. Una segunda voz analiza las jugadas y las repeticiones.
- Dice los nombres: hay 306 grabados. Si el nombre de alguien no está, usa el más parecido, y en *Mi jugador* cada persona puede elegir cómo la llaman. En el texto siempre aparece el nombre verdadero.
- En *Ajustes* se cambia el volumen, se elige la voz del aparato o se deja solo el texto.
- Las voces están hechas con inteligencia artificial. El juego lo avisa en *Ajustes*: ese aviso tiene que quedarse.

**Monedas**: por ganar 24, por empatar 16, por perder 11, más 5 por gol, 4 por asistencia, 2 por atajada y 1 por quite, hasta 60 por partido. Con tiempos de 1 minuto se paga el 60 %. Los penales pagan 16 si ganas y 8 si pierdes. El entrenamiento no paga. Todo cuenta para el límite diario del Mundo 3D, y solo se cobra si entras desde el Mundo 3D.

**Limitaciones honestas**
- Igual que Rivals, usa una red pública sin contraseña y no hay un servidor que vigile: alguien que sepa programar podría hacer trampa o molestar en una sala. Lo que llega de otras personas se revisa y nunca se ejecuta como código.
- El partido en línea lo calcula el equipo de quien creó la sala. Si su conexión es mala, todos lo notan.
- No hay fuera de juego ni cambios de jugadores.
- En equipos lentos el juego baja solo la calidad. También se puede poner *Gráficos: Baja* en *Ajustes*.

De dónde salen los cuerpos, las animaciones y las voces, y con qué licencia: `golazo/CREDITOS.md`.

---

## 🚀 Perihelio: Simulador Espacial — cohetes y todo el sistema solar (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Simulación**). Armas un cohete pieza por pieza, despegas de una base en el Caribe, entras en órbita y aterrizas en otros mundos. Los tamaños, las distancias, la gravedad y las órbitas son los de verdad.

**Archivos (todos en la misma carpeta que `mundo3d.html`)**
- `perihelio.html` y `perihelio-mini.jpg` (la imagen de la tarjeta).
- la carpeta **`perihelio/`** completa: código, mapas, relieve, música y voces. Pesa unos 100 MB, pero cada persona baja solo lo que usa: cerca de 8 MB para empezar y el resto cuando viaja a cada mundo.
- `index.html`, `mundo3d.html` y `m3d-games.js`, que ahora incluyen la tarjeta del juego, y `version.json` (versión `2026.12.25-a`).
- No hay que ejecutar SQL nuevo.

**Cómo se entra**
- Desde el Mundo 3D: tarjeta **Perihelio: Simulador Espacial**.
- Como administrador: panel → 🌐 Mundo 3D → «Enviar a todos a un juego» → **🚀 Perihelio: Simulador Espacial**.

**Qué se puede hacer**
- **Misiones**: 16, desde el primer salto hasta pasar rozando el Sol. Hay que volver a casa desde la órbita, acoplarse a una estación, pisar la Luna, llegar a Marte, romper un meteorito que va hacia la Tierra, cruzar los anillos de Saturno y alcanzar la cola de un cometa.
- **Taller**: 50 piezas y 7 cohetes listos para volar o modificar. Muestra si el cohete alcanza para llegar.
- **Exploración libre**: eliges una nave y un mundo, y apareces ahí, en órbita o en el suelo. Están los 8 planetas, Plutón, 21 lunas, los asteroides Ceres, Vesta, Eros y Bennu, y 3 cometas.
- **Mapa** en 3D con tu órbita, para planear maniobras. El **copiloto** puede hacer el viaje solo.
- **Astronauta**: sale de la nave, camina, salta y planta la bandera de YEFREE.
- Tres dificultades: Fácil, Normal y Realista. La partida guarda todas las naves que dejaste en el espacio.

**Controles**

| Acción | Teclado y ratón |
|---|---|
| Inclinar la nave / girar sobre sí misma | WASD o flechas / Q y E |
| Más y menos potencia / máxima y apagar | R y F / Z y X |
| Siguiente etapa (también lanza) | Espacio |
| Estabilizador / hacia dónde apunta | T / teclas 1 a 7 |
| Patas / paracaídas / paneles / luces | G / P / B / N |
| Propulsores de giro / moverse de lado | C / I J K L U O |
| Mapa / copiloto / cámara | M / Y / V |
| Tiempo más lento y más rápido | , y . |
| Ocultar la interfaz / pausa | H / Esc |
| Mirar alrededor / acercar | arrastrar / rueda |

En el celular aparecen palanca, barra de potencia y botones; al tocar la esfera se elige hacia dónde apunta la nave. También funciona con mando. Si los instrumentos se ven muy grandes o muy chicos, su tamaño se cambia en *Ajustes*.

**Monedas**: cada misión paga entre 15 y 60 la primera vez. La misión del día vuelve a pagar aunque ya la hayas cumplido. La exploración libre no paga. Todo cuenta para el límite diario del Mundo 3D, y solo se cobra si entras desde el Mundo 3D.

**Música**
- Suenan cuatro canciones de Joacoteck X y cinco compuestas para el juego.
- Con el botón **Mi música** cada persona puede poner sus propios mp3. Se quedan en su navegador y nadie más los escucha.
- Para quitar una canción: borra su línea en la lista `PISTAS` de `perihelio/js/sonido.js` y su mp3 de `perihelio/musica/`.
- La voz de control de misión está hecha con inteligencia artificial. El juego lo avisa en *Controles y créditos*: ese aviso tiene que quedarse.

**Limitaciones honestas**
- Es para una persona: no se ve a otros jugadores.
- La partida se guarda en el navegador de cada persona, no en la nube. Si alguien borra los datos del navegador, la pierde.
- Necesita un equipo con gráficos 3D modernos (WebGL 2). En equipos lentos baja sola la calidad; también se puede poner *Baja* en *Ajustes*.
- Los mapas de los mundos son reales, pero de cerca las rocas, los cráteres chicos y la textura del suelo los inventa el juego.

De dónde salen los mapas, la música y las voces, y con qué licencia: `perihelio/CREDITOS.md`.

---

## 🏎️ YEFREE Kart — carreras de robots (nuevo)

Carreras de hasta 8 karts dentro del Mundo 3D. Súbelo junto con el resto: `kart.html`, `kart-mini.jpg` y la carpeta `kart/`. No hay nada que crear en Supabase.

**Modos**
- **Carrera rápida**: una pista contra 7 bots, de 1 a 5 vueltas.
- **Copa YEFREE**: las cuatro pistas seguidas, con puntos.
- **Contrarreloj**: sin rivales, contra el fantasma de tu mejor marca. Hay medallas de bronce, plata y oro.
- **En línea**: salas de hasta 8 personas con código. Los lugares que falten los ocupan bots, y si se va quien creó la sala, otra persona sigue dirigiendo.

**Pistas**: Plaza Nevada, Fábrica de Robots, Isla Cristal y Anillos de Saturno.

**Garaje**: 7 karts, 6 juegos de ruedas y 12 colores. Todos los karts suman los mismos puntos: comprar cambia el estilo de manejo, no da ventaja. Las compras se guardan en la cuenta, así que viajan a otros dispositivos. Los invitados las guardan en su navegador.

**Monedas**: cada carrera paga de 12 a 60, dentro del límite diario del Mundo 3D. La copa y las medallas pagan un extra. Solo se cobra entrando desde el Mundo 3D.

**Cambiar precios**: están en dos lugares que tienen que coincidir: `kart/js/garaje.js` (lo que se muestra) y `PRECIOS_MARCO` en `mundo3d.html` (lo que se cobra).

**Al cambiar algo del juego**: sube el número `KV` de `kart.html` y el `?v=` de su tarjeta en `m3d-games.js`.

**Música**: canciones de Joacoteck X que ya estaban en YEFREE. Motores, golpes y chispas suenan con código, sin archivos.

**Limitaciones honestas**
- Las carreras en línea usan el mismo servicio público y gratuito que la isla: no tiene contraseña, y alguien con conocimientos podría falsear su posición.
- Quien entra a una sala con la carrera empezada espera a la siguiente.
- Las marcas de contrarreloj se guardan en el navegador, no en la nube.
- Los precios se cobran en el navegador, igual que las demás tiendas de YEFREE.

---

## 🗼 Torre de Robots — el último en pie (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Supervivencia**). Hasta 12 robots suben juntos por una torre hecha de cabezas de robot que se derrumba desde abajo. Gana el último en pie.

**Archivos (todos en la misma carpeta que `mundo3d.html`)**
- `torre.html`, `torre.js`, los 6 archivos que empiezan con `torre-` y terminan en `.js`, y `torre-mini.jpg` (la imagen de la tarjeta).
- Usa archivos que ya estaban: `robot-lite.glb`, `arena-robot.js`, `arena-lote.js`, `PhsychoDumb.mp3` y `PixelatedMorning.mp3`.
- No hay que ejecutar SQL nuevo.

**Cómo se entra**
- Desde el Mundo 3D: tarjeta **Torre de Robots**.
- Como administrador: panel → 🌐 Mundo 3D → «Enviar a todos a un juego» → **🗼 Torre de Robots**.

**Cómo es una torre**
- Tiene 10 pisos y una corona. Cada torre es distinta: escalones, baldosas que se rompen, plataformas móviles, hielo, cintas, resortes, postes, martillos y ventiladores.
- Lo que tiembla en rojo está por caer. Quien toca el polvo queda fuera, pero un dron rescata a cada robot una vez por torre.
- En la corona las baldosas se rompen al pisarlas, hasta que queda uno.
- Objetos: 🚀 cohete, 🛡️ escudo, 💥 onda que empuja a todos y 🎈 globo para caer despacio.
- Se juega contra bots o en línea, con código, enlace o *Partida rápida*. Los bots ocupan los lugares libres. Si se va quien creó la sala, la torre sigue.

**Controles**: WASD o flechas para moverse, Espacio salta, E o clic empuja, Q o clic derecho usa el objeto, arrastrar mueve la cámara. En el celular aparecen palanca y botones. También funciona con mando.

**Monedas**: 30 por ganar, 20 por quedar segundo, 14 por quedar tercero y 6 por los demás puestos, más 1,5 por piso y 3 por cada rival que tires (hasta 4). Con menos de 4 robots se paga el 60 %. Sin rivales paga hasta 12. El tope es 60 por torre y cuenta para el límite diario del Mundo 3D.

**Limitaciones honestas**
- Igual que Rivals y Golazo, usa una red pública sin contraseña y no hay un servidor que vigile: alguien que sepa programar podría hacer trampa. Lo que llega de otras personas se revisa y nunca se ejecuta como código.
- Con mala conexión, un empujón puede llegar un instante tarde.

---

## 🫥 Escondite Caótico — conviértete en un mueble (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Acción**). Unos se convierten en objetos del mapa y otros los buscan con un lanzador de confeti. A quien encuentran pasa a buscar.

**Archivos (todos en la misma carpeta que `mundo3d.html`)**
- `escondite.html`, `escondite.js`, los ocho archivos que empiezan con `escondite-` y terminan en `.js`, y `escondite-mini.jpg` (la imagen de la tarjeta).
- También usa archivos que ya estaban: `arena-robot.js`, `arena-lote.js`, `robot.glb`, `robot-lite.glb`, `FancyDay.mp3`, `PhsychoDumb.mp3`, dos sonidos de `fx/` y la carpeta `marca/`.
- No hay que ejecutar SQL nuevo.

**Cómo se entra**
- Desde el Mundo 3D: tarjeta **Escondite Caótico**.
- Como administrador: panel → 🌐 Mundo 3D → «Enviar a todos a un juego» → **🫥 Escondite Caótico**.

**Qué se puede jugar**
- **Jugar ya**: contra bots, en fácil, normal o difícil. Puedes elegir si la primera ronda la pasas escondido o buscando.
- **En línea**: creas una sala y compartes el código o el enlace, o usas *Partida rápida*. Caben 12 personas y los bots completan. Se puede entrar con la partida empezada. Si se va quien creó la sala, otra persona sigue dirigiendo.
- **Tres mapas**: Pizzería YEFREE, Plaza Nevada y Fábrica de Robots. En cada ronda faltan unas cosas y aparecen otras, para que nadie se los aprenda de memoria.
- **12 eventos caóticos**, uno cada medio minuto más o menos: baile obligatorio, muebles embrujados, apagón, cambio de disfraz, disfraces gigantes, encogidos, gravedad lunar, estornudo, cambio de lugar, piso enjabonado, el chismoso y buscadores congelados. En una sala se pueden apagar.

**Controles**

| Acción | Teclado y ratón |
|---|---|
| Mover / saltar | WASD o flechas / Espacio |
| Convertirte en lo que miras | E o clic |
| Girar / chiflar / dejar una copia | R / C / Q |
| Disparar confeti / radar (si buscas) | clic / Q o clic derecho |
| Frases rápidas / pausa | 1 a 8 o T / P |

En el celular te mueves con el dedo izquierdo, miras con el derecho y los botones están a la derecha.

**Monedas** (por ronda, hasta 20): escondido, 1 cada 12 segundos sin que te encuentren, 6 si te salvas y 1 por cada chiflido (hasta 4); buscando, 3 por jugar y 4 por cada persona encontrada. Todo cuenta para el límite diario del Mundo 3D y solo se cobra si entras desde ahí.

**Limitaciones honestas**
- Igual que Rivals y Golazo, usa una red pública sin contraseña y no hay un servidor que vigile: alguien que sepa programar podría ver dónde están los escondidos o molestar en una sala. Lo que llega de otras personas se revisa y nunca se ejecuta como código.
- Solo se puede hablar con frases ya escritas, no hay chat libre.
- En equipos lentos el juego baja solo la calidad. También se puede poner *Gráficos: Baja* en *Ajustes*.

---

## 🕵️ El Impostor de la Pizzería (nuevo)

Juego 3D de 4 a 8 cocineros, dentro del Mundo 3D. Todos preparan pizzas y uno las sabotea. Se juega en línea o contra bots. La Pizzería YEFREE de siempre no cambia.

**Archivos que hay que subir** (no hace falta crear nada en Supabase)
- `impostor.html`, `impostor.css`, `impostor.js` y los que empiezan con `impostor-` (`mapa`, `logica`, `bots`, `escena`, `red`, `sonido`), más `impostor-mini.jpg`, la imagen de la tarjeta.
- Usa además archivos que ya estaban: el robot de Rivals y tres canciones de Joacoteck X.

**Cómo se gana**
- Los cocineros ganan si entregan todos los pedidos o si expulsan al impostor.
- El impostor gana si la pizzería pierde sus cinco estrellas, si se acaba el turno o si quedan muy pocos cocineros.

**Para ajustarlo**: la cantidad de pizzas, los tiempos y los sabotajes están al comienzo de `impostor-logica.js`.

**Limitaciones honestas**
- Las salas en línea usan el mismo servidor público que el resto del Mundo 3D, sin contraseña. Alguien con conocimientos técnicos podría espiar quién es el impostor o falsear una partida.
- El chat tapa insultos, enlaces y números largos, pero ningún filtro es perfecto.
- Si se va quien creó la sala, otra persona sigue la partida sola. Puede haber unos segundos de pausa.

---

## 👥 Amigos y grupos (nuevo)

Botón 👥 en la isla y en el Mundo 3D. No hay que crear tablas ni cambiar nada en Supabase.

- **Código de amigo**: cada cuenta crea el suyo (`ABCD-EFGH-JK23`). Se comparte tal cual o con un enlace. También se puede agregar a quien esté conectado; cada persona decide si aparece ahí.
- **Quién está en línea**: solo tus amigos y tu grupo ven dónde estás. Las solicitudes llegan cuando ambas personas están conectadas.
- **Grupos de hasta 8**: quien dirige elige un juego y los demás reciben un aviso de 5 segundos, con opción de decir que no.
- **Misma sala**: YEFREE Kart, Torre, Escondite, Impostor, Golazo y Rivals. Los demás juegos se abren a la vez, pero cada quien juega su partida. La sala del grupo no sale en la lista pública.
- **Seguridad**: la red de juego es pública y cualquiera puede ponerse un nombre ajeno. Por eso la amistad va atada al código, no al nombre, y los mensajes entre amigos viajan cifrados. La llave de cada cuenta se guarda con su progreso (campo `am`): quien tenga tu contraseña o una copia exportada de tu cuenta también tiene esa llave. Las salas de los juegos siguen siendo públicas para quien conozca el código.
- **Límites**: 5 segundos sin conexión de quien creó la sala bastan para que otra persona pase a dirigirla dentro de algunos juegos. Las cuentas de invitado pierden sus amigos al salir.

Archivos: `amigos-red.js` (cifrado, solicitudes y grupos), `amigos.js` y `amigos.css` (pantalla), `amigos-isla.js` (unión con la isla) y `grupo-sala.js` (los juegos la usan para abrir la sala del grupo con `?sala=CÓDIGO&grupo=1`, más `&crea=1` para quien dirige). Un juego nuevo con salas se añade en `CON_SALA` de `amigos-red.js`.

---

## 🎲 YEFREE Party — tablero, dados y minijuegos (nuevo)

Es un juego nuevo del Mundo 3D (categoría **Fiesta**). Cuatro robots recorren una isla con dados, juntan tuercas y compran coronas. Al final de cada ronda juegan un minijuego. Gana quien tenga más coronas; si hay empate, deciden las tuercas.

**Archivos**
- `party.html` y `party-mini.jpg`, en la misma carpeta que `mundo3d.html`.
- La carpeta `party/`, con sus archivos dentro de `party/js/`.
- También usa archivos que ya estaban: `arena-robot.js`, `robot-lite.glb` y la música `FancyDay.mp3`, `PixelatedMorning.mp3` y `PhsychoDumb.mp3`.
- No hay que ejecutar SQL nuevo.

**Cómo se entra**
- Desde el Mundo 3D, con la tarjeta *YEFREE Party*. En línea se entra con código, con enlace o con *Partida rápida*.
- Son 4 lugares y los bots ocupan los libres. Si alguien se va, un bot toma su lugar. Quien llega tarde toma el lugar de un bot. Si se va quien creó la sala, la fiesta sigue.

**Reglas**
- Se juegan 4, 6 o 10 rondas: unos 6, 9 o 14 minutos.
- La corona cuesta 20 tuercas. Cuando alguien la compra, aparece en otro lugar.
- Casillas: tuercas (+3), roja (−3), suerte, objeto, falla y portal. En las dos últimas rondas las de tuercas y las rojas valen el doble.
- Objetos (caben dos): dado doble, elegir el número, imán, trampa y cohete.
- Minijuegos: Barra Loca, Color Traidor, Hielo Sumo, Lluvia de Tuercas, Bomba Caliente, Pintura Fresca, Infonito Te Ve, ¿Cuántos Eran?, Baile Robot, e Infla y Revienta. Dan 10, 6, 3 y 1 tuercas según el puesto.
- Al final hay dos coronas sorpresa.

**Controles**: barra espaciadora o clic para tirar el dado. En los minijuegos, WASD o flechas y barra espaciadora. En el celular, palanca y botón en pantalla. También funciona con mando.

**Monedas**: 60, 45, 32 o 22 por fiesta según tu puesto; en las de 4 rondas, el 65 %. Cuentan para el límite diario del Mundo 3D. Practicar un minijuego no da monedas.

**Al cambiar algo del juego**: sube el número `PV` de `party.html` y el `?v=` de su tarjeta en `m3d-games.js`.

**Limitaciones honestas**
- En línea usa la misma red pública y sin contraseña que los demás juegos: alguien que sepa programar podría hacer trampa. Lo que llega de otras personas se revisa y nunca se ejecuta como código.
- En línea no hay pausa.

---

## 🏆 Logros, Racha diaria, Ajustes y Pizzería (nuevo)

Todo esto ya viene en `index.html`, no hay archivos nuevos ni tablas nuevas que crear (salvo subir `version.json`).

- 🍕 **Pizzería YEFREE**: un sexto minijuego (botón 🎮 Juegos). Arma los pedidos tocando los ingredientes en el orden que pide cada cliente antes de que se le acabe la paciencia.
- 🏆 **Logros**: panel nuevo (botón 🏆 en el menú o en el juego) con el progreso real de cada insignia — cuánto te falta, no solo si la tienes o no.
- 🔥 **Racha diaria**: al entrar cada día ganas más monedas si vienes seguido (hasta 60 🪙 al 7º día). Se guarda en tu cuenta, así que viaja entre dispositivos igual que tus monedas.
- ⚙️ **Ajustes**: volumen de los efectos de sonido y un modo "reducir efectos" para equipos lentos (quita la nieve, los focos de la disco, los brillos, las animaciones y el confeti; Rivals usa gráficos *Baja* si no elegiste otros).
- 🔑 **Recargar sin volver a entrar**: la sesión se recuerda solo en esa pestaña. Se borra al cerrarla o al tocar *Salir*, y la contraseña nunca se guarda.

---

## 🌌 Pase de temporada gratis (nuevo)

Archivos: `pase-datos.js` (niveles, puntos y lista de premios), `pase-premios.js` (dibujos de los premios), `pase.js` (ventana y cobro) y `pase.css`. No hay tablas nuevas: el progreso va en el campo `pase` de tu guardado.

- **30 niveles.** Se abre con el círculo que muestra tu nivel, junto a las monedas, o desde el menú de inicio. Los premios se cobran en el mundo 2D.
- **Puntos:** minijuegos 2D 20 a 50 (5 si terminas en cero), partidas del Mundo 3D 20 a 80, 5 por minuto jugando en 3D, 50 por misión del día, 40 por entrar cada día y 30 extra por cada juego distinto, hasta 5 al día. El tope es de 900 al día.
- **Temporadas:** duran un trimestre y cambian solas (la primera, *Aurora*, termina el 31 de marzo de 2027). Lo que alguien no haya cobrado le llega al entrar.
- **Premios de la temporada siguiente:** si no agregas nada, el pase da monedas y muebles sorpresa. Para darle premios propios, añade su número a `TEMAS` en `pase-datos.js`.
- **Juegos nuevos:** los minijuegos que terminan con `mgEnd` y los juegos del marco 3D que envían `m3d_reward` suman solos. Otro juego 2D puede llamar a `window.Pase?.suma(puntos, 'id')`.
- Como las monedas, los puntos se guardan en el navegador: alguien con conocimientos técnicos podría falsearlos hasta que el servidor los controle.
