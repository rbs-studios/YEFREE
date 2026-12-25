// Google Analytics 4 para todas las páginas de YEFREE.
// Pega aquí el ID de medición (Analytics → Administrar → Flujos de datos → Web). Es público: puede estar en el código.
// Si se deja vacío, no se carga ni se envía nada.
const ANALITICA_ID = 'G-3GX7XMM3FS';

(() => {
  // Solo mide el sitio publicado, así las pruebas en local no ensucian los datos.
  const activa = /^G-[A-Z0-9]+$/.test(ANALITICA_ID) && location.hostname === 'rbs-studios.github.io';

  // Los juegos llaman a esta función siempre; si la medición está apagada, no hace nada.
  // tipo: 'juego_2d' o 'juego_3d'. id: el nombre corto del juego. Nunca enviar nombres de jugadores ni textos del chat.
  window.medirJuego = (tipo, id) => { if (activa) gtag('event', 'select_content', { content_type: tipo, content_id: String(id) }); };
  if (!activa) return;

  // Las direcciones llevan datos internos (salas, amigos, semillas): se envían sin ellos, salvo las etiquetas de campaña utm_.
  const limpia = dir => {
    if (!dir) return '';
    const u = new URL(dir), q = new URLSearchParams();
    u.searchParams.forEach((v, k) => { if (k.startsWith('utm_')) q.set(k, v); });
    return u.origin + u.pathname + (q.size ? '?' + q : '');
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date());
  // Sin funciones de publicidad: hay jugadores que pueden ser menores.
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('config', ANALITICA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: limpia(location.href),
    page_referrer: limpia(document.referrer)
  });

  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANALITICA_ID;
  document.head.appendChild(s);
})();
