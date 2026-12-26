/**
 * Foundry 13 y 14 con el mismo código: lo que cambia de una a otra, en un solo sitio (AFTI.core.compat).
 * Cuando se deje de dar soporte a la 13, se borran las ramas de `V14 ? … : …` y ya está.
 */
const ops = foundry.data?.operators;

/** ¿Es la 14 o posterior? */
export const V14 = !!ops?.ForcedDeletion;

/** Pone una marca delante de la última clave de una ruta: «flags.x.y» → «flags.x.-=y». */
const mark = (path, sign) => path.replace(/[^.]+$/, key => sign + key);

/** Quita algo guardado: `doc.update({ ...remove("flags.mod.clave") })`. */
export const remove = path => (V14 ? { [path]: new ops.ForcedDeletion() } : { [mark(path, "-=")]: null });

/** Lo sustituye entero, sin mezclarlo con lo que hubiera: `doc.update({ ...replace("flags.mod.clave", valor) })`. */
export const replace = (path, value) => (V14 ? { [path]: ops.ForcedReplacement.create(value) } : { [mark(path, "==")]: value });

/** En los avisos de cambios («updateX»): ¿se ha tocado esa ruta? En la 13, lo borrado y lo sustituido llegan con su marca en la clave. */
export function touched(changes, path) {
  const keys = path.split("."), last = keys.pop();
  const at = keys.length ? foundry.utils.getProperty(changes, keys.join(".")) : changes;
  return !!at && typeof at === "object" && [last, `-=${last}`, `==${last}`].some(k => k in at);
}

/** Duración de un efecto, en segundos de juego. */
export const lasting = seconds => (V14 ? { value: seconds, units: "seconds" } : { seconds });

/** Cuánto dura un efecto: segundos, `null` si solo se sabe que va por asaltos o turnos, o `undefined` si no tiene duración. */
export function secondsOf(effect) {
  if (V14) {
    const d = effect.duration ?? {};
    if (!effect.isTemporary) return undefined;
    return Number.isFinite(d.value) ? Number(d.seconds) : null;
  }
  const d = effect._source?.duration ?? {};        // en la 13, «isTemporary» también vale para los estados sin duración
  if (d.seconds > 0) return Number(d.seconds);
  return d.rounds > 0 || d.turns > 0 ? null : undefined;
}

/** Entrada de un menú contextual. `run` y `visible` reciben el elemento de la lista. */
export function menuEntry({ label, icon, visible = () => true, run }) {
  if (V14) return { label, icon, visible, onClick: (ev, li) => run(li) };
  const el = li => (li instanceof HTMLElement ? li : li?.[0]);
  return { name: label, icon: `<i class="${icon}"></i>`, condition: li => visible(el(li)), callback: li => run(el(li)) };
}

/** Opciones para que una tirada de tabla solo la vea el GM. */
export const gmOnly = () => (V14 ? { messageMode: "gm" } : { rollMode: CONST.DICE_ROLL_MODES?.PRIVATE ?? "gmroll" });

/** Espera a una animación. En la 14, sin quedarse colgado si la ventana está escondida. */
export const animated = promise => (game.raceWithWindowHidden ? game.raceWithWindowHidden(promise) : promise);

/** Varias operaciones con documentos de una vez. La 13 no sabe hacerlo: van una detrás de otra. */
export async function batch(list) {
  if (!list.length) return;
  if (foundry.documents.modifyBatch) return foundry.documents.modifyBatch(list);
  for (const { action, documentName, parent, data, ids, ...options } of list) {
    if (action === "create") await parent.createEmbeddedDocuments(documentName, data, options);
    else if (action === "update") await parent.updateEmbeddedDocuments(documentName, data, options);
    else await parent.deleteEmbeddedDocuments(documentName, ids, options);
  }
}

export const compat = { V14, remove, replace, touched, lasting, secondsOf, menuEntry, gmOnly, animated, batch };
