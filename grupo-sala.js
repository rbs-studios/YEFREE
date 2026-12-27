/* YEFREE · la sala de un grupo de amigos. El Mundo 3D abre el juego con ?sala=CÓDIGO&grupo=1, y a quien dirige el grupo además con &crea=1. */
const q = new URLSearchParams(typeof location === 'undefined' ? '' : location.search), SALA = (q.get('sala') || '').toUpperCase(), GRUPO = q.get('grupo') === '1' && /^[A-HJ-NP-Z2-9]{5}$/.test(SALA);
/** ¿Es la sala del grupo? No se anuncia en la lista pública de salas. */
export const deGrupo = sala => GRUPO && sala === SALA;
/** El código de la sala del grupo, o ''. */
export const SALA_GRUPO = GRUPO ? SALA : '';
/** ¿Me toca crearla? */
export const CREA = GRUPO && q.get('crea') === '1';
/** Segundos antes de decir que una sala no existe: a quien dirige el grupo puede tardarle más en cargar. */
export const espera = (sala, normal) => deGrupo(sala) ? 50 : normal;
