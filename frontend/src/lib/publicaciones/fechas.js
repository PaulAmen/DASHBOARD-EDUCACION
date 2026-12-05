// frontend/src/lib/publicaciones/fechas.js
// El backend entrega fechas como "DD/MM/YYYY" (celdas de tipo fecha) o como
// texto ISO "YYYY-MM-DD..." (celdas guardadas como texto). Ambas se reducen
// a un día calendario sin zona horaria.

const RE_DMY = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/;
const RE_ISO = /^(\d{4})-(\d{2})-(\d{2})/;

/** Devuelve { y, m, d } o null si no se reconoce la fecha. */
export function parseFecha(value) {
    const s = String(value || '').trim();
    let m = s.match(RE_DMY);
    if (m) return { y: +m[3], m: +m[2], d: +m[1] };
    m = s.match(RE_ISO);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    return null;
}

/** Clave numérica YYYYMMDD para ordenar; 0 si no hay fecha. */
export function fechaSortKey(value) {
    const f = parseFecha(value);
    return f ? f.y * 10000 + f.m * 100 + f.d : 0;
}

/** Formato uniforme DD/MM/YYYY para mostrar; el valor original si no se reconoce. */
export function formatFecha(value) {
    const f = parseFecha(value);
    if (!f) return String(value || '');
    return `${String(f.d).padStart(2, '0')}/${String(f.m).padStart(2, '0')}/${f.y}`;
}

/**
 * Ordena por fecha: de la más reciente a la más antigua, o al revés con
 * ascendente = true. Las publicaciones sin fecha van siempre al final.
 */
export function ordenarPorFechaDesc(publicaciones, ascendente = false) {
    return [...publicaciones].sort((a, b) => {
        const ka = fechaSortKey(a.fecha);
        const kb = fechaSortKey(b.fecha);
        if (!ka || !kb) return (kb ? 1 : 0) - (ka ? 1 : 0);
        return ascendente ? ka - kb : kb - ka;
    });
}
