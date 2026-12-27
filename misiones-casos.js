// Misiones secretas de Infonito: la historia. Aquí están los lugares, los personajes, los casos y los dibujos de las pruebas.
// El funcionamiento (pistas, acertijos, persecuciones, guardado) está en misiones.js.
//
// Un caso es una lista de pasos. Cada paso puede tener:
//   go: la pista que lee el jugador         donde: el lugar que hay que investigar
//   pide: { hat } o { emote }                di: lo que se dice al llegar      prueba: el acertijo (ver PRUEBAS en misiones.js)
//   tras: lo que se dice al resolverlo       item: [dibujo, nombre, qué es]    ayuda: [pista suave, pista directa]
//   tipo: 'acusa' (rueda de sospechosos), 'caza' (persecución) o nada
// Los pasos ya hechos se guardan por número de caso y de paso: no cambies el orden de un caso publicado, agrega casos al final.
const MisionesCasos = (() => {
    // ===================== LUGARES =====================
    // pos(w, h, FT) → [x, y] donde se para el jugador. Siguen los mismos cálculos que las salas (SCENES en index.html).
    const tienda = w => Math.min(w * .38, 280), disco = w => Math.min(w * .42, 340);
    const LUGARES = {
        // Plaza
        fuente: { s: 'plaza', n: 'la fuente', pos: (w, h) => [w / 2, h * .6 + 44], g: 'Donde el agua baila todo el día y nunca se cansa.', d: 'Agua fría, tres monedas y un deseo que dice «vacaciones». Aquí no hay nada más.' },
        farol_i: { s: 'plaza', n: 'el farol de la izquierda', pos: (w, h) => [w * .09 + 26, h * .62], g: 'No duerme de noche, vive en la plaza y está del lado del corazón.', d: 'El farol está encendido y no quiere hablar sin su abogado.' },
        farol_d: { s: 'plaza', n: 'el farol de la derecha', pos: (w, h) => [w * .91 - 16, h * .67], g: 'Tiene un gemelo al otro lado de la plaza. Búscalo a la derecha.', d: 'Un farol muy derecho. Demasiado derecho. Pero hoy no esconde nada.' },
        pinos: { s: 'plaza', n: 'los pinos', pos: (w, h) => [w * .5, h * .37], g: 'Una fila de amigos verdes que cuida la plaza por detrás.', d: 'Un pino te suelta nieve en la cabeza. No es una pista, es personal.' },
        // Discoteca
        cabina: { s: 'discoteca', n: 'la cabina del DJ', pos: (w, h) => [w / 2, h * .37], g: 'Dos platos que giran y nadie come de ellos.', d: 'Dos tornamesas y un sándwich del martes. Mejor no tocar.' },
        parlante_i: { s: 'discoteca', n: 'el parlante de la izquierda', pos: (w, h) => [w / 2 - disco(w) / 2 - 30, h * .37], g: 'Grita toda la noche debajo de la palabra NIGHT.', d: 'El parlante vibra tanto que te acomodó un tornillo. Gracias, supongo.' },
        parlante_d: { s: 'discoteca', n: 'el parlante de la derecha', pos: (w, h) => [w / 2 + disco(w) / 2 + 30, h * .37], g: 'Grita toda la noche debajo de la palabra CLUB.', d: 'Suena fuerte y no dice nada. Igual que las juntas del jefe.' },
        pista: { s: 'discoteca', n: 'la pista de baile', pos: (w, h) => [w * .5, h * .72], g: 'Un piso que cambia de color cuando lo pisas.', d: 'Brillantina, brillantina y más brillantina. Vas a encontrarla en tu ropa por años.' },
        // Cafetería
        cafetera: { s: 'cafeteria', n: 'la cafetera', pos: w => [w * .26 + 21, 0], g: 'Echa humo, no fuma y despierta a toda la isla.', d: 'La cafetera hace «pshhh». Traducción: no sabe nada.' },
        pastel: { s: 'cafeteria', n: 'el pastel', pos: w => [w * .452, 0], g: 'Vive bajo una cúpula de vidrio y todos quieren un pedazo.', d: 'Un pastel de fresa. Investigarlo con la boca está prohibido.' },
        tazas: { s: 'cafeteria', n: 'las tazas', pos: w => [w * .644, 0], g: 'Tres hermanas blancas en fila, siempre llenas.', d: 'Tres tazas. Una dice «El mejor jefe». Las otras dos se ríen.' },
        ventana: { s: 'cafeteria', n: 'la ventana', pos: w => [Math.max(70, w * .04 + Math.min(100, w * .2) / 2), 0], g: 'Por aquí se mira la nieve sin pasar frío.', d: 'Nieve afuera, calor adentro. Alguien dibujó una carita en el vidrio.' },
        estante: { s: 'cafeteria', n: 'el estante', pos: w => [w * .84 + Math.min(64, w * .13) / 2, 0], g: 'Ocho libros viven aquí y nadie los ha leído.', d: '«Cómo descansar sin que te descubran», tomo 4. Falta el tomo 5.' },
        mesa_i: { s: 'cafeteria', n: 'la mesa cerca de la ventana', pos: (w, h) => [w * .1 + 34, h * .68], g: 'Redonda, de madera y con la mejor vista de la cafetería.', d: 'Hay migas en la mesa. Son migas inocentes.' },
        mesa_d: { s: 'cafeteria', n: 'la mesa lejos de la ventana', pos: (w, h) => [w * .9 - 34, h * .68], g: 'Redonda, de madera y en el rincón donde no llega el sol.', d: 'Un chicle debajo de la mesa. Ya tiene edad para votar.' },
        // Centro
        maniqui: { s: 'centro', n: 'el maniquí', pos: w => [w * .03 + 10 + tienda(w) * .25, 0], g: 'Siempre a la moda, nunca se mueve y nunca paga.', d: 'El maniquí te sostiene la mirada. Ganó.' },
        puerta_ropa: { s: 'centro', n: 'la puerta de la tienda de ropa', pos: w => [w * .03 + tienda(w) * .8, 0], g: 'Por aquí entras feo y sales elegante.', d: '«Cerrado por inventario.» Lleva así desde que abrieron.' },
        luna: { s: 'centro', n: 'la calle bajo la luna', pos: (w, h) => [w * .5, h * .38], g: 'En el Centro, justo debajo de la que brilla con luz prestada.', d: 'La luna está muy alta. No llega ni la escalera de la bodega.' },
        horno: { s: 'centro', n: 'la vitrina de la pizzería', pos: w => [w - w * .03 - tienda(w) * .75 + 10, 0], g: 'Redonda, con queso y detrás de un vidrio.', d: 'La pizza de la vitrina es de plástico. La de adentro, también un poco.' },
        puerta_pizza: { s: 'centro', n: 'la puerta de la pizzería', pos: w => [w - w * .03 - tienda(w) * .2, 0], g: 'La puerta que huele a orégano.', d: 'Huele a orégano y a horas extra.' }
    };
    const SALAS = { plaza: 'la Plaza Nevada', discoteca: 'la Discoteca', cafeteria: 'la Cafetería', centro: 'el Centro' };

    // ===================== PERSONAJES =====================
    const GENTE = {
        inf: { n: 'Infonito' },
        carlos: { n: 'Carlos', hat: 'cap', col: '#3b82f6', s: 'plaza', pos: (w, h) => [w * .32, h * .7], r: 'Trabaja en la bodega. O eso dice.', charla: ['¿Quién soy? ¿Dónde estoy? ¿Ya es hora de salida?', 'Yo no sé nada. Ni de esto ni de nada. Nunca.', '¿Cajas? ¿Qué son las cajas?'] },
        rulo: { n: 'DJ Rulo', hat: 'headphones', col: '#ff4fa8', s: 'discoteca', pos: (w, h) => [w * .3, h * .53], r: 'Pone la música en la Discoteca.', charla: ['¿QUÉ? ¡HABLA MÁS FUERTE!', 'Yo no duermo, yo hago pausas entre canciones.', 'Pide la canción que quieras. Voy a poner otra.'] },
        mocha: { n: 'Doña Mocha', hat: 'bow', col: '#d9822b', s: 'cafeteria', pos: (w, h) => [w * .76, h * .53], r: 'Sirve el café y se entera de todo.', charla: ['¿Lo quieres con azúcar o con chisme?', 'Yo no escucho conversaciones ajenas. Las recuerdo, que es distinto.', 'El jefe pide café helado. En la nieve. Yo no juzgo.'] },
        percha: { n: 'Señorita Percha', hat: 'glasses', col: '#a34fe0', s: 'centro', pos: (w, h) => [w * .3, h * .55], r: 'Dueña de la tienda de ropa.', charla: ['Ese color te queda… valiente.', 'La moda es sufrir. Y pagar.', 'Mi maniquí es el empleado del mes. Otra vez.'] },
        pepperoni: { n: 'Don Pepperoni', hat: 'chef', col: '#e0432f', s: 'centro', pos: (w, h) => [w * .7, h * .55], r: 'Amasa, hornea y grita en la pizzería.', charla: ['¡La piña es un tema personal, no me preguntes!', 'Una pizza no se investiga, ¡se come!', 'Si ves harina en el piso, fui yo. Si ves otra cosa, no.'] },
        jefe: { n: 'Don Zacarías, el jefe', hat: 'tophat', col: '#6b7280', r: 'Dueño de la bodega. Siempre con su café helado.' },
        sombra: { n: 'La Sombra', hat: 'none', col: '#0b0b18' },
        nota: { n: 'Tu investigación' }
    };

    // ===================== CASOS =====================
    const CASOS = [
        {
            t: 'El café helado del jefe', r: 40, sub: 'Desapareció un café. Y se lo quieren cobrar a Infonito.',
            ini: [['inf', 'Primer caso, agente. Alguien se robó el café helado del jefe y adivina a quién se lo quieren descontar.'], ['inf', 'Cada pista te lleva a un lugar del mapa. Léela en tu cuaderno, piensa dónde es, ve y busca. Si te atoras, pídeme ayuda: es gratis, como mi trabajo.']],
            p: [
                { go: 'Empieza por donde nació ese café. Echa humo, no fuma y despierta a toda la isla.', donde: 'cafetera', ayuda: ['El café se prepara en la Cafetería.', 'Ve a la Cafetería y busca en la máquina que está a la izquierda del mostrador.'], di: [['nota', 'Detrás de la cafetera hay una servilleta mojada con un mensaje.'], ['nota', '«Tengo sed de aventura. Me voy a donde el agua baila todo el día.»']], item: ['servilleta', 'Servilleta mojada', '«Me voy a donde el agua baila todo el día.»'] },
                { go: '«Me voy a donde el agua baila todo el día.» ¿En qué lugar de la isla baila el agua?', donde: 'fuente', ayuda: ['Está al aire libre y salpica.', 'Es la fuente que está en medio de la Plaza Nevada.'], di: [['nota', 'Flotando en la fuente hay un popote con un papelito enrollado. Las letras no tienen sentido…'], ['inf', '¡Es un mensaje cifrado! Alguien corrió las letras del abecedario. Gira la rueda hasta que se pueda leer.']], prueba: { t: 'cifra', txt: 'EL VASO ESTA BAJO LA BOLA QUE BRILLA', s: 3 }, item: ['popote', 'Popote con mensaje', '«El vaso está bajo la bola que brilla.»'] },
                { go: '«El vaso está bajo la bola que brilla.» Brilla, gira y cuelga del techo.', donde: 'pista', ayuda: ['No es la luna. Aquí se baila.', 'Ve a la Discoteca y busca en la pista de baile, debajo de la bola de espejos.'], di: [['nota', '¡El vaso! Está vacío. Tiene brillantina pegada y la marca de unos audífonos.'], ['inf', 'Brillantina y audífonos. Con eso ya podemos señalar a alguien. Con respeto, eso sí.']], item: ['vaso', 'Vaso vacío', 'Tiene brillantina y la marca de unos audífonos.'] },
                { tipo: 'acusa', go: 'Ya tienes las pruebas. ¿Quién se tomó el café?', quien: 'rulo', lista: ['carlos', 'mocha', 'rulo', 'pepperoni'], pistas: ['Pasa mucho tiempo entre brillantina', 'Lleva audífonos', 'Estuvo de noche en la pista de baile'], no: { carlos: 'Yo estaba fingiendo dem… digo, durmiendo.', mocha: 'Mi amor, yo hago el café, no lo robo.', pepperoni: '¿Audífonos? ¡Con esta gorra de chef no me entran!' }, ayuda: ['¿Quién de ellos usa audífonos?', 'Es DJ Rulo.'], tras: [['rulo', '¡Me lo tomé, sí! Pero no lo robé: me lo dejaron en la cabina con una nota que decía «Para ti».'], ['rulo', 'Mira, todavía la tengo. Está firmada con una sola letra: Z.'], ['inf', 'Alguien robó el café y le echó la culpa a otro. Agente… esto es más grande que un café.']], item: ['nota', 'Nota firmada «Z»', 'Alguien le regaló el café robado a DJ Rulo.'] }
            ],
            fin: 'Encontraste el café, pero ¿quién es Z?'
        },
        {
            t: 'La melodía fantasma', r: 60, sub: 'La Discoteca suena sola a las tres de la mañana.',
            ini: [['inf', 'La Discoteca suena sola a las tres de la mañana. Los vecinos dicen que es un fantasma. Yo digo que es alguien que quiere el lugar vacío.'], ['inf', 'Habla primero con quien pone la música.']],
            p: [
                { go: 'Habla con el que pone la música.', donde: '@rulo', ayuda: ['Lleva audífonos y no te va a oír a la primera.', 'DJ Rulo está en la Discoteca, a la izquierda de la pista.'], di: [['rulo', '¿EL FANTASMA? ¡Sí, lo oí! No toqué nada y empezó a sonar.'], ['rulo', 'Venía de un solo lado. Del que está debajo del letrero rosa.']], item: ['oreja', 'Testimonio de DJ Rulo', 'La música salía debajo del letrero rosa.'] },
                { go: 'La música fantasma sale del parlante que está bajo el letrero rosa.', donde: 'parlante_i', ayuda: ['Hay dos letreros de neón. Uno es azul.', 'Es el parlante de la izquierda en la Discoteca, bajo la palabra NIGHT.'], di: [['nota', 'Dentro del parlante hay un reproductor viejo con cuatro botones de colores.'], ['inf', 'Escucha la melodía y repítela igual. Si no oyes bien, mira las luces.']], prueba: { t: 'melodia', n: 4 }, tras: [['nota', '¡Clic! Sale una cinta. En la etiqueta dice: «Para abrir la compuerta, vístete como el DJ y baila donde el piso cambia de color».']], item: ['cinta', 'Cinta grabada', '«Vístete como el DJ y baila donde el piso cambia de color.»'] },
                { go: '«Vístete como el DJ y baila donde el piso cambia de color.»', donde: 'pista', pide: { hat: 'headphones', emote: 'bailar' }, ayuda: ['El DJ lleva algo en la cabeza. Y para bailar hay un botón de emotes 😄.', 'Ponte los Audífonos en Personalizar Avatar. Luego ve al centro de la pista de la Discoteca y usa el emote Bailar.'], di: [['nota', 'Bailas. El piso tiembla. Una baldosa se levanta y aparece una llave diminuta.'], ['inf', 'Bailaste horrible, pero funcionó. Orgullo de la agencia.']], item: ['llave', 'Llave diminuta', 'Trae una etiqueta: «Entre los libros que nadie lee».'] },
                { go: 'La llave trae una etiqueta: «Entre los libros que nadie lee».', donde: 'estante', ayuda: ['No es una biblioteca. Huele a café.', 'Es el estante de la derecha en la Cafetería.'], di: [['nota', 'Uno de los libros es falso. La llave entra perfecto.'], ['nota', 'Adentro hay un recibo: «1 cinta de miedo. 1 candado. Pagado a las 3:00 a. m. por Z.»'], ['inf', 'Asusta a la gente para tener la noche libre. ¿Para mover qué? Mis rodillas ya saben la respuesta: cajas.']], item: ['recibo', 'Recibo de las 3:00', 'Z pagó por la cinta del fantasma.'] }
            ],
            fin: 'No había fantasma: Z quería la noche libre.'
        },
        {
            t: 'La caja fuerte de Percha', r: 80, sub: 'Tres números escondidos por toda la isla.',
            ini: [['inf', 'La Señorita Percha tiene una caja fuerte y no recuerda la clave. Dice que anoche alguien metió algo adentro. Metió, no sacó. Rarísimo.'], ['inf', 'Escondió los números para no olvidarlos. Y olvidó dónde los escondió.']],
            p: [
                { go: 'Pregúntale a la dueña de la tienda de ropa.', donde: '@percha', ayuda: ['Su tienda está en el Centro.', 'La Señorita Percha está en el Centro, frente a la tienda de ropa.'], di: [['percha', 'Son tres números. El primero lo escribí con tinta invisible, por elegancia.'], ['percha', 'Lo dejé donde se mira la nieve sin pasar frío. ¿O era donde se pasa frío sin mirar? No, lo primero.']], item: ['oreja', 'Testimonio de Percha', 'El primer número: «donde se mira la nieve sin pasar frío».'] },
                { go: 'Primer número: «donde se mira la nieve sin pasar frío».', donde: 'ventana', ayuda: ['Hace calor adentro y hay un vidrio.', 'Es la ventana de la Cafetería, a la izquierda.'], di: [['inf', 'Tinta invisible. Toma mi linterna, pero cuídala: me la descuentan.']], prueba: { t: 'luz', cifra: 0 }, item: ['cifra0', 'Primer número', 'Estaba escrito con tinta invisible en la ventana.'], tras: [['nota', 'Debajo del número dice: «El segundo te lo guiña el gemelo de la derecha, que nunca duerme».']] },
                { go: 'Segundo número: «te lo guiña el gemelo de la derecha, que nunca duerme».', donde: 'farol_d', ayuda: ['En la plaza hay dos iguales y los dos están encendidos.', 'Es el farol de la derecha de la Plaza Nevada.'], di: [['nota', 'El farol parpadea. No está fallando: está contando.']], prueba: { t: 'destellos', cifra: 1 }, item: ['cifra1', 'Segundo número', 'Lo guiñó el farol de la plaza.'], tras: [['nota', 'En el poste hay una flecha hacia los árboles: «El tercero son los que miran desde el bosque».']] },
                { go: 'Tercer número: «los que miran desde el bosque».', donde: 'pinos', ayuda: ['Hay árboles en la misma plaza.', 'Son los pinos del fondo de la Plaza Nevada, en el medio.'], di: [['nota', 'Entre los pinos hay ojos que te miran. Son búhos. ¿Cuántos?']], prueba: { t: 'cuenta', cifra: 2 }, item: ['cifra2', 'Tercer número', 'Los búhos que miraban desde el bosque.'], tras: [['inf', 'Ya están los tres. Percha dice que la caja está detrás de su empleado del mes.']] },
                { go: 'La caja fuerte está detrás del «empleado del mes» de Percha: nunca se mueve y nunca paga.', donde: 'maniqui', ayuda: ['Usa los tres números, pero lee bien la nota de la caja.', 'Es el maniquí de la tienda de ropa, en el Centro. La clave son tus tres números al revés.'], di: [['nota', 'Detrás del maniquí está la caja. Tiene pegada una nota de Percha.']], prueba: { t: 'caja', clave: 'reves', nota: '«Del último que encontraste al primero. Con cariño, yo.»' }, tras: [['nota', 'Adentro no hay joyas. Hay un papel roto en pedazos.'], ['inf', 'Alguien quiso esconderlo donde nadie recordara la clave. ¡Júntalo!']], item: ['pedazos', 'Papel roto', 'Estaba escondido en la caja de Percha.'], prueba2: { t: 'rompe', dib: 'contrato' }, tras2: [['nota', '«Contrato de la bodega. Aguinaldo: 0 monedas. No enseñar a los empleados. Firma: Z.»'], ['inf', '¿CERO? Con razón llevo tres años recibiendo «gracias» y un calendario.']] }
            ],
            fin: 'Z escondió el contrato de la bodega.'
        },
        {
            t: 'La Sombra', r: 100, sub: 'Alguien te sigue desde el primer caso.',
            ini: [['inf', 'Malas noticias, agente. Desde que abriste esa caja, alguien te sigue. Ropa negra, pasos callados, cero modales.'], ['inf', 'Un testigo lo vio de frente. Bueno, vio cómo le robaban una pizza.']],
            p: [
                { go: 'Habla con el testigo. Le robaron una pizza.', donde: '@pepperoni', ayuda: ['Trabaja con masa y queso.', 'Don Pepperoni está en el Centro, frente a la pizzería.'], di: [['pepperoni', '¡Una sombra! ¡Se llevó una familiar de champiñones y salió corriendo por MI harina!'], ['pepperoni', 'Dejó huellas hasta la tienda de al lado. No hasta la vitrina, no. Hasta donde se entra.']], item: ['huella', 'Huella de harina', 'Va hacia la tienda de al lado, por donde se entra.'] },
                { go: 'Las huellas de harina terminan «donde se entra» a la tienda de al lado.', donde: 'puerta_ropa', ayuda: ['La tienda de al lado vende ropa. No es la vitrina.', 'Es la puerta de la tienda de ropa, en el Centro.'], di: [['nota', 'Atorado en la puerta hay un pedazo de capa negra. En el bolsillo, una moneda mojada y unos lentes oscuros.'], ['inf', 'Moneda mojada… ¡Pide deseos! Va a volver al agua. Espérala ahí, con lentes para que no te reconozca. Es ciencia.']], item: ['capa', 'Pedazo de capa', 'Con una moneda mojada en el bolsillo.'] },
                { go: 'La Sombra vuelve siempre a pedir un deseo. Espérala ahí con lentes oscuros.', donde: 'fuente', pide: { hat: 'glasses' }, ayuda: ['Los deseos se piden con una moneda y agua.', 'Ponte los Lentes en Personalizar Avatar y ve a la fuente de la Plaza Nevada.'], di: [['nota', 'Esperas. Una figura oscura se acerca, lanza una moneda y susurra: «vacaciones».'], ['inf', '¡ES ELLA! ¡CORRE, AGENTE! ¡Yo te apoyo desde la caja!']], item: ['moneda', 'Deseo de la Sombra', 'Pidió vacaciones. Qué raro para una villana.'] },
                { tipo: 'caza', go: '¡Atrapa a la Sombra! Tócala tres veces. Si se escapa, sigue la pista.', quien: 'sombra', v: 3.1, ruta: ['plaza', 'discoteca', 'cafeteria'], ayuda: ['Acorrálala contra un borde o una esquina.', 'Cuando desaparece, cambia de sala. La pista de arriba dice a cuál.'], tras: [['sombra', '¡Ya, ya! Me rindo. Mis rodillas no están para esto.'], ['carlos', 'Soy yo. Carlos. Agente 00 de la Inspección del Trabajo.'], ['inf', '¿¡CARLOS!? ¿Y la demencia?'], ['carlos', 'Era mi coartada. Llevo dos años encubierto en la bodega. Te seguía para saber si trabajabas para Z.'], ['inf', 'Dos años cargando solo las cajas, Carlos. DOS.']], item: ['credencial', 'Credencial de Carlos', 'Agente 00, Inspección del Trabajo.'] }
            ],
            fin: 'La Sombra era Carlos, y está de tu lado.'
        },
        {
            t: 'La reunión secreta', r: 120, sub: 'Carlos interceptó un mensaje de Z.',
            ini: [['carlos', 'Agente, intercepté un mensaje de Z. Ven a verme a la plaza y finge que no me conoces.'], ['inf', 'Eso le sale natural.']],
            p: [
                { go: 'Reúnete con Carlos. Está fingiendo que no sabe quién es.', donde: '@carlos', ayuda: ['Lleva gorra y está al aire libre.', 'Carlos está en la Plaza Nevada, a la izquierda de la fuente.'], di: [['carlos', '¿Quién soy? ¿Dónde est… ah, eres tú. Toma, rápido.'], ['carlos', 'Este es más difícil: además de correr las letras, lo escribieron al revés.']], prueba: { t: 'cifra', txt: 'NOS VEMOS EN LA CALLE BAJO LA LUNA', s: 11, espejo: true }, item: ['mensaje', 'Mensaje de Z', '«Nos vemos en la calle bajo la luna.»'] },
                { go: '«Nos vemos en la calle bajo la luna.»', donde: 'luna', ayuda: ['Solo una sala tiene la luna en el cielo.', 'Ve al Centro y busca en medio de la calle, entre los dos faroles.'], di: [['nota', 'No hay nadie. Pero en el piso hay un papel en blanco… demasiado en blanco.']], prueba: { t: 'luz', txt: 'MESA SIN SOL', op: ['La mesa junto a la ventana', 'La mesa del rincón oscuro', 'El mostrador'], ok: 1 }, tras: [['nota', '«Cambio de planes: mesa sin sol. Solo se atiende a gente elegante, con sombrero de copa.»']], item: ['boleto', 'Invitación invisible', '«Mesa sin sol. Solo con sombrero de copa.»'] },
                { go: '«Mesa sin sol. Solo se atiende a gente con sombrero de copa.»', donde: 'mesa_d', pide: { hat: 'tophat' }, ayuda: ['En la Cafetería hay dos mesas. Una está lejos de la ventana.', 'Ponte la Copa en Personalizar Avatar y ve a la mesa de la derecha en la Cafetería.'], di: [['mocha', 'Buenas noches, caballero misterioso. Su socio dejó esto y salió corriendo.'], ['nota', 'Es una agenda. La rompieron antes de irse.']], prueba: { t: 'rompe', dib: 'agenda' }, tras: [['nota', '«Viernes: guardar el sobre en el parlante AZUL. Se abre con el ritmo de siempre.»']], item: ['agenda', 'Agenda de Z', '«El sobre está en el parlante azul.»'] },
                { go: '«El sobre está en el parlante azul. Se abre con el ritmo de siempre.»', donde: 'parlante_d', ayuda: ['El otro letrero de neón es azul.', 'Es el parlante de la derecha en la Discoteca, bajo la palabra CLUB.'], di: [['nota', 'Otro reproductor. La melodía es más larga esta vez.']], prueba: { t: 'melodia', n: 6 }, tras: [['nota', 'El parlante se abre. Hay un sobre con sello de la bodega: «Plan para no pagar el aguinaldo. Robar cosas, culpar a los empleados y descontárselas.»'], ['inf', 'Entonces el café… la cinta… todo. Agente, ya sé en quién estás pensando. Yo también.']], item: ['sobre', 'Sobre de la bodega', 'El plan: robar, culpar y descontar.'] }
            ],
            fin: 'Tienes el plan de Z. Falta el nombre.'
        },
        {
            t: 'Operación Aguinaldo', r: 200, sub: 'El caso final. Hora de decir quién es Z.',
            ini: [['inf', 'Llegó la hora, agente. Tenemos la nota, el recibo, el contrato, la agenda y el sobre.'], ['inf', 'Revisa lo que sabemos y dilo en voz alta: ¿quién es Z?']],
            p: [
                { tipo: 'acusa', go: 'Junta todo lo que sabes de Z y señala a una persona.', quien: 'jefe', lista: ['rulo', 'mocha', 'jefe', 'percha', 'pepperoni', 'carlos'], pistas: ['Se reúne con sombrero de copa', 'Tiene las llaves y los contratos de la bodega', 'Gana dinero si a los empleados les descuentan', 'Su nombre empieza con Z'], no: { rulo: '¡A mí me usaron! ¡Y ni siquiera me gusta el café!', mocha: 'Cariño, si yo fuera Z, ya lo sabría toda la isla.', percha: '¿Yo, con ESE sombrero? Jamás.', pepperoni: '¡Yo pago aguinaldo! ¡En pizza, pero pago!', carlos: 'Soy el agente encubierto. Lo hablamos hace un rato.' }, ayuda: ['Los nombres completos están en las fichas.', 'Es Don Zacarías, el jefe.'], tras: [['jefe', '¿Yo? ¡Qué disparate! Tengo una junta. Muy lejos. Ahora mismo.'], ['inf', '¡Lo sabía! Se robó su PROPIO café. Vamos por el dinero antes de que él llegue.']], item: ['copa', 'Z es Don Zacarías', 'El jefe se robaba a sí mismo para descontarlo.'] },
                { go: 'El jefe presume que sus ahorros «duermen calentitos, detrás de un vidrio y al lado del queso».', donde: 'horno', ayuda: ['Queso, calor y vidrio. Para la clave hay que ir a contar a dos salas.', 'Es la vitrina de la pizzería, en el Centro. La clave: 3 tazas, 2 parlantes, 8 libros y 2 mesas.'], di: [['nota', 'La pizza de plástico tiene una caja fuerte adentro. El jefe dejó una nota para no olvidar la clave.']], prueba: { t: 'caja', clave: '3282', nota: '«Tazas en el mostrador · Parlantes de la Discoteca · Libros del estante · Mesas redondas de la Cafetería»' }, tras: [['nota', '¡El aguinaldo de tres años! Y un libro de cuentas con el nombre de todos.'], ['jefe', '¡ESO ES MÍO! Digo… ¡esto no es lo que parece! ¡Adiós!']], item: ['libro', 'Libro de cuentas', 'Tres años de aguinaldos sin pagar.'] },
                { tipo: 'caza', go: '¡El jefe se escapa! Tócalo cuatro veces antes de que se suba a su junta.', quien: 'jefe', v: 3.45, ruta: ['centro', 'cafeteria', 'discoteca', 'plaza'], ayuda: ['Corre menos que tú. Ciérrale el paso contra un borde.', 'Cuando desaparece, cambia de sala. La pista de arriba dice a cuál.'], tras: [['jefe', 'Está bien… *uf*… está bien. Nunca había corrido. Siempre mandaba a alguien.'], ['carlos', 'Don Zacarías, queda usted oficialmente regañado por la Inspección del Trabajo.']], item: ['esposas', 'Jefe atrapado', 'Sin aliento y sin café.'] },
                { go: 'Lleva al jefe ante Infonito y decide qué hacer con él.', donde: '@caja', ayuda: ['¿Dónde te reclutaron?', 'Ve a la caja de Infonito, en la Plaza Nevada.'], di: [['inf', 'Aquí está el jefe. Tú resolviste el caso, agente. Tú decides.']], prueba: { t: 'elige', q: '¿Qué hacemos con el jefe?', op: ['Que pague los tres aguinaldos, con intereses', 'Que cargue cajas una semana, sin aire acondicionado'], res: [[['jefe', 'Tres… aguinaldos… *se desmaya*'], ['inf', '¡Me alcanza para unas rodillas nuevas! Bueno, para una. Pero nueva.']], [['jefe', '¿Dónde está el botón de renunciar?'], ['inf', 'No hay, jefe. Ya lo busqué. Agarre de ese lado y doble las rodillas.']]] }, item: ['placa', 'Placa dorada', 'Leyenda Secreta de la agencia.'], tras: [['inf', 'Te ganaste la placa dorada, agente. Y el sombrero, que era del jefe pero le cambié la etiqueta.'], ['inf', 'La isla sigue llena de misterios. Pasa cada día por la caja: siempre hay un caso exprés. Yo aquí estoy. No me dejan salir.']] }
            ],
            fin: 'Z atrapado. La bodega vuelve a cobrar aguinaldo.'
        }
    ];

    // ===================== CASO EXPRÉS =====================
    const ROBOS = ['las llaves del trineo', 'la escoba de la bodega', 'el letrero de «Abierto»', 'una caja que decía «No robar»', 'la siesta de Carlos', 'el micrófono de DJ Rulo', 'la receta del pastel', 'el sombrero del maniquí', 'medio sándwich de la cabina', 'la grapadora de la agencia'];
    const NOMBRES = ['Tuerca', 'Pixel', 'Tornillo', 'Chispa', 'Bujía', 'Resorte', 'Antena', 'Cablín', 'Rueda', 'Pistón', 'Bit', 'Engrane'];
    const RASGO = {
        hat: [['cap', 'una gorra'], ['tophat', 'un sombrero de copa'], ['headphones', 'audífonos'], ['bow', 'un moño'], ['chef', 'un gorro de chef']],
        col: [['#3b82f6', 'azul'], ['#e0432f', 'rojo'], ['#22a65a', 'verde'], ['#a34fe0', 'morado'], ['#f2a71b', 'amarillo']],
        lleva: [['donas', 'una bolsa de donas'], ['paraguas', 'un paraguas'], ['pelota', 'una pelota'], ['flor', 'una flor'], ['libreta', 'una libreta']]
    };

    // ===================== DIBUJOS =====================
    // Cada prueba se dibuja en un cuadro de 64 × 64. c = lienzo, n = número (para las cifras)
    const L = '#3a2416';
    const papel = (c, col, a) => { c.save(); c.translate(32, 32); c.rotate(a || 0); box(c, -19, -24, 38, 48, col || '#fff8e6', L, 3); c.restore(); };
    const raya = (c, p, col, g) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.strokeStyle = col || L; c.lineWidth = g || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
    const letra = (c, t, x, y, s, col) => { c.font = `800 ${s}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col || L; c.fillText(t, x, y + 1); c.textBaseline = 'alphabetic'; };
    const figura = (c, p, f, g) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = L; c.lineWidth = g || 3; c.lineJoin = 'round'; c.stroke(); };
    const D = {
        servilleta(c) { figura(c, [8, 18, 42, 8, 56, 40, 22, 54], '#fdfdf6'); ell(c, 30, 32, 13, 9, 'rgba(120,70,30,.45)', 'rgba(120,70,30,.7)', 2); raya(c, [36, 18, 44, 34], 'rgba(120,70,30,.35)', 2); },
        popote(c) { raya(c, [18, 56, 36, 20, 52, 12], L, 11); raya(c, [18, 56, 36, 20, 52, 12], '#ff5a6e', 6); [[24, 44], [30, 32]].forEach(([x, y]) => raya(c, [x - 2, y - 2, x + 3, y + 1], '#fff', 3)); c.save(); c.translate(-2, 6); box(c, 30, 26, 24, 15, '#fff8e6', L, 2.5); c.restore(); },
        vaso(c) { figura(c, [16, 18, 48, 18, 43, 56, 21, 56], '#d9f1ff'); figura(c, [18, 34, 46, 34, 44, 46, 20, 46], '#b98352', 2); box(c, 12, 12, 40, 8, '#fff', L, 3); [['#ff4fa8', 24, 26], ['#ffcc00', 38, 24], ['#29c7ff', 31, 52]].forEach(([k, x, y]) => dot(c, x, y, 2.4, k, k, 1)); },
        nota(c) { papel(c, '#ffe58a', -.12); letra(c, 'Z', 32, 32, 34, '#b3261e'); },
        oreja(c) { box(c, 7, 10, 50, 34, '#ffffff', L, 3); figura(c, [18, 43, 30, 43, 16, 56], '#ffffff'); [20, 32, 44].forEach(x => dot(c, x, 27, 3.4, L, L, 1)); },
        cinta(c) { box(c, 6, 14, 52, 36, '#4a5876', L, 3); box(c, 13, 19, 38, 11, '#fff8e6', L, 2); [22, 42].forEach(x => { dot(c, x, 39, 6, '#fff', L, 2.5); dot(c, x, 39, 1.8, L, L, 1); }); },
        llave(c) { raya(c, [30, 32, 56, 32], L, 9); raya(c, [50, 32, 50, 42], L, 8); raya(c, [30, 32, 56, 32], '#ffcc00', 4); raya(c, [50, 32, 50, 41], '#ffcc00', 3.5); dot(c, 20, 32, 13, '#ffcc00', L, 3); dot(c, 20, 32, 5, '#fff', L, 3); },
        recibo(c) { figura(c, [16, 6, 48, 6, 48, 56, 42, 51, 37, 56, 32, 51, 27, 56, 22, 51, 16, 56], '#fff'); [15, 22, 29].forEach((y, i) => raya(c, [21, y, 43 - i * 4, y], '#9aa5b8', 2.5)); letra(c, 'Z', 40, 41, 16, '#b3261e'); },
        cifra(c, n) { box(c, 10, 8, 44, 48, '#2b2145', L, 3); c.save(); c.shadowColor = '#b18cff'; c.shadowBlur = 10; letra(c, n, 32, 33, 38, '#d9c6ff'); c.restore(); },
        pedazos(c) { figura(c, [8, 14, 28, 8, 30, 28, 12, 32], '#fff8e6'); figura(c, [36, 10, 56, 16, 52, 34, 38, 28], '#fff8e6'); figura(c, [16, 38, 34, 34, 46, 54, 20, 57], '#fff8e6'); raya(c, [14, 20, 24, 17], '#9aa5b8', 2); raya(c, [42, 18, 50, 20], '#9aa5b8', 2); raya(c, [24, 46, 34, 44], '#b3261e', 2.5); },
        huella(c) { box(c, 4, 4, 56, 56, '#c78f56', L, 3); c.save(); c.translate(32, 34); c.rotate(.3); ell(c, 0, -8, 10, 14, '#fff', '#fff', 1); ell(c, 0, 15, 8, 7, '#fff', '#fff', 1); c.restore(); [[14, 14], [50, 18], [16, 50], [49, 48]].forEach(([x, y]) => dot(c, x, y, 1.8, '#fff', '#fff', 1)); },
        capa(c) { figura(c, [14, 10, 50, 10, 56, 48, 46, 42, 40, 54, 32, 44, 22, 56, 18, 44, 8, 50], '#23233a'); dot(c, 40, 26, 6, '#ffcc00', L, 2.5); raya(c, [24, 14, 21, 36], '#4a4a70', 2.5); },
        moneda(c) { ell(c, 32, 50, 24, 7, '#76cdfb', L, 3); dot(c, 32, 28, 19, '#ffcc00', '#7a4a00', 3); letra(c, 'Y', 32, 28, 22, '#7a4a00'); },
        credencial(c) { raya(c, [24, 4, 32, 16, 40, 4], '#e0432f', 4); box(c, 8, 15, 48, 42, '#fff', L, 3); box(c, 8, 15, 48, 10, '#3b82f6', L, 3); dot(c, 22, 38, 7, '#3b82f6', L, 2.5); letra(c, '00', 42, 38, 18); raya(c, [15, 50, 49, 50], '#9aa5b8', 2.5); },
        mensaje(c) { papel(c, '#fff8e6', .1); [[24, 20], [23, 28], [22, 36], [21, 44]].forEach(([x, y], i) => raya(c, [x, y, x + 20 - i * 3, y + 2], i % 2 ? '#b3261e' : L, 3)); },
        boleto(c) { box(c, 5, 18, 54, 30, '#2b2145', L, 3); c.setLineDash([3, 4]); raya(c, [44, 20, 44, 46], '#b18cff', 2); c.setLineDash([]); letra(c, '?', 25, 33, 22, '#d9c6ff'); },
        agenda(c) { box(c, 12, 7, 42, 50, '#b3261e', L, 3); box(c, 20, 13, 28, 38, '#fff8e6', L, 2); [16, 26, 36, 46].forEach(y => raya(c, [8, y, 16, y], '#9aa5b8', 4)); letra(c, 'Z', 34, 32, 22, '#b3261e'); },
        sobre(c) { box(c, 5, 14, 54, 38, '#e8cfa0', L, 3); raya(c, [6, 16, 32, 36, 58, 16], L, 3); dot(c, 32, 36, 8, '#b3261e', L, 2.5); letra(c, 'Z', 32, 36, 11, '#fff'); },
        copa(c) { box(c, 18, 10, 28, 34, '#23233a', L, 3); box(c, 18, 34, 28, 7, '#b3261e', L, 2); box(c, 6, 43, 52, 9, '#23233a', L, 3); },
        libro(c) { box(c, 9, 9, 46, 46, '#2f7a4d', L, 3); box(c, 9, 9, 9, 46, '#1f5a37', L, 3); dot(c, 37, 29, 11, '#ffcc00', '#7a4a00', 2.5); letra(c, 'Y', 37, 29, 13, '#7a4a00'); raya(c, [27, 47, 47, 47], '#d9f1e2', 2.5); },
        esposas(c) { [[19, 38], [45, 38]].forEach(([x, y]) => { dot(c, x, y, 12, null, L, 8); dot(c, x, y, 12, null, '#c9d4e2', 4); }); raya(c, [24, 24, 32, 17, 40, 24], L, 7); raya(c, [24, 24, 32, 17, 40, 24], '#c9d4e2', 3); },
        placa(c) { const p = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2, r = i % 2 ? 19 : 28; p.push(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } figura(c, p, '#ffcc00'); dot(c, 32, 32, 14, '#fff3b8', '#7a4a00', 2.5); letra(c, 'Y', 32, 32, 20, '#7a4a00'); },
        lupa(c) { raya(c, [40, 40, 55, 55], L, 11); raya(c, [40, 40, 55, 55], '#c98a50', 5); dot(c, 27, 27, 18, '#cdefff', L, 4); raya(c, [17, 24, 24, 16], '#fff', 4); },
        donas(c) { figura(c, [14, 22, 50, 22, 47, 57, 17, 57], '#e8cfa0'); dot(c, 32, 18, 12, '#ff8fb8', L, 3); dot(c, 32, 18, 4, '#fff', L, 2.5); },
        paraguas(c) { raya(c, [32, 28, 32, 52, 25, 55, 22, 50], L, 4); c.beginPath(); c.arc(32, 30, 24, Math.PI, 0); c.closePath(); c.fillStyle = '#29a7e0'; c.fill(); c.strokeStyle = L; c.lineWidth = 3; c.stroke(); raya(c, [32, 6, 32, 30], L, 2.5); raya(c, [20, 30, 25, 9], L, 2); raya(c, [44, 30, 39, 9], L, 2); },
        pelota(c) { dot(c, 32, 32, 23, '#ff8c2b', L, 3); raya(c, [9, 32, 55, 32], L, 2.5); raya(c, [32, 9, 32, 55], L, 2.5); c.beginPath(); c.arc(6, 32, 18, -.9, .9); c.moveTo(47, 18); c.arc(58, 32, 18, Math.PI + .9, Math.PI - .9, true); c.stroke(); },
        flor(c) { raya(c, [32, 30, 32, 58], '#2f7a4d', 5); figura(c, [32, 48, 46, 40, 44, 50], '#43b581', 2.5); for (let i = 0; i < 6; i++) dot(c, 32 + Math.cos(i * 1.047) * 11, 24 + Math.sin(i * 1.047) * 11, 7.5, '#ff6f91', L, 2.5); dot(c, 32, 24, 7, '#ffd23e', L, 2.5); },
        libreta(c) { box(c, 13, 9, 38, 47, '#2f7fd6', L, 3); box(c, 20, 17, 24, 13, '#fff8e6', L, 2); [18, 26, 38, 46].forEach(x => raya(c, [x, 5, x, 13], '#c9d4e2', 4)); }
    };
    // Papeles que hay que armar (300 × 300)
    const PAPELES = {
        contrato(c) {
            box(c, 0, 0, 300, 300, '#fff6dc', '#c9a868', 6); letra(c, 'CONTRATO', 150, 38, 34); raya(c, [30, 62, 270, 62], L, 3);
            [84, 100, 116].forEach((y, i) => raya(c, [34, y, 266 - i * 34, y], '#b9a98a', 5)); letra(c, 'AGUINALDO:', 104, 150, 25); box(c, 186, 126, 82, 48, '#ffd9d2', '#b3261e', 3); letra(c, '0', 212, 150, 32, '#b3261e'); dot(c, 246, 150, 12, '#ffcc00', '#7a4a00', 2.5); letra(c, 'Y', 246, 150, 14, '#7a4a00');
            letra(c, 'NO ENSEÑAR', 100, 206, 23, '#b3261e'); [232, 250, 268].forEach((y, i) => raya(c, [34, y, 150 - i * 22, y], '#b9a98a', 5)); raya(c, [186, 264, 270, 264], L, 3); letra(c, 'Z', 228, 238, 46, '#23408e');
        },
        agenda(c) {
            box(c, 0, 0, 300, 300, '#fff6dc', '#c9a868', 6); box(c, 0, 0, 300, 56, '#b3261e', '#7a1a14', 4); letra(c, 'VIERNES', 150, 30, 36, '#fff'); [[86, '9:00  Café helado'], [122, '12:00  Regañar'], [158, '3:00  Mover cajas']].forEach(([y, t]) => { letra(c, t, 150, y, 23); raya(c, [28, y + 18, 272, y + 18], '#d9c49a', 3); });
            box(c, 40, 190, 52, 90, '#15151f', '#00b7d6', 4); dot(c, 66, 214, 13, '#2a2a3a', '#00d9ff', 4); dot(c, 66, 252, 16, '#2a2a3a', '#00d9ff', 4); figura(c, [114, 228, 146, 228, 146, 214, 170, 237, 146, 260, 146, 246, 114, 246], '#ffcc00'); box(c, 186, 208, 88, 58, '#e8cfa0', L, 3); raya(c, [188, 210, 230, 242, 272, 210], L, 3); dot(c, 230, 242, 11, '#b3261e', L, 2);
        }
    };
    return { LUGARES, SALAS, GENTE, CASOS, ROBOS, NOMBRES, RASGO, D, PAPELES, letra, raya };
})();
