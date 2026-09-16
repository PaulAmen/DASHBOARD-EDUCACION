// frontend/src/lib/ranking.js
import { getCuartil } from './caces/index.js';
import { claveDocente, construirMapaNombreId, esTitular, esPhD, normalizarNombre, esIdentificacionValida } from './caces/docente.js';

export function calcularRanking(todasLasPubs) {
    const docentes = {};
    const mapaNombreId = construirMapaNombreId(todasLasPubs);

    (todasLasPubs || []).forEach(pub => {
        const autor = pub.autor;
        if (!autor) return;

        const clave = claveDocente(pub, mapaNombreId);
        const nombre = autor.trim();
        const rawId = (pub.identificacion || '').toString().trim();
        const idResuelto = (esIdentificacionValida(rawId) ? rawId : '') || (mapaNombreId ? mapaNombreId.get(normalizarNombre(autor)) : '') || (clave.startsWith('ID:') ? clave.slice(3) : '');

        if (!docentes[clave]) {
            docentes[clave] = {
                clave,
                nombre,
                identificacion: idResuelto,
                articulos: 0,
                libros: 0,
                capitulos: 0,
                total: 0,
                puntos: 0,
                Q1: 0, Q2: 0, Q3: 0, Q4: 0,
                isTitular: false,
                isPhD: false,
                _titulos: new Set()
            };
        } else if (!docentes[clave].identificacion && idResuelto) {
            docentes[clave].identificacion = idResuelto;
        }

        if (esTitular(pub)) docentes[clave].isTitular = true;
        if (esPhD(pub)) docentes[clave].isPhD = true;

        const tituloNorm = (pub.titulo || '').toLowerCase().trim();
        if (tituloNorm && docentes[clave]._titulos.has(tituloNorm)) {
            return;
        }
        if (tituloNorm) docentes[clave]._titulos.add(tituloNorm);

        docentes[clave].puntos += (pub._peso || 0);
        if (pub.tipo === 'articulo') docentes[clave].articulos++;
        else if (pub.tipo === 'libro') docentes[clave].libros++;
        else if (pub.tipo === 'capitulo') docentes[clave].capitulos++;
        docentes[clave].total = docentes[clave].articulos + docentes[clave].libros + docentes[clave].capitulos;

        const q = getCuartil(pub);
        if (q) docentes[clave][q]++;
    });

    return asignarRanks(
        Object.values(docentes).map(d => {
            const { _titulos, ...rest } = d;
            return { ...rest, puntos: Math.round(rest.puntos * 100) / 100 };
        })
    );
}

// Criterios de mérito, en orden de prioridad. Todos se comparan de mayor a menor.
// Solo estos deciden el puesto: si dos docentes coinciden en los ocho, el empate es real.
const CRITERIOS_MERITO = ['puntos', 'Q1', 'Q2', 'Q3', 'Q4', 'articulos', 'libros', 'capitulos'];

export function mismoMerito(a, b) {
    return CRITERIOS_MERITO.every(c => (a[c] || 0) === (b[c] || 0));
}

export function compararDocentes(a, b) {
    for (const criterio of CRITERIOS_MERITO) {
        const diff = (b[criterio] || 0) - (a[criterio] || 0);
        if (diff !== 0) return diff;
    }
    // Empate real: alfabético por nombre. No decide el puesto (ambos comparten rank),
    // solo fija un orden de presentación estable y auditable en lugar del orden del JSON.
    return normalizarNombre(a.nombre).localeCompare(normalizarNombre(b.nombre), 'es');
}

/**
 * Ranking de competición (1, 2, 2, 4): los empatados comparten puesto y el
 * siguiente salta los puestos consumidos. Renumera desde 1 sobre el conjunto
 * recibido, así que también sirve para re-rankear una lista ya filtrada.
 */
export function asignarRanks(docentes) {
    const ordenados = [...(docentes || [])].sort(compararDocentes);
    let rankActual = 0;
    return ordenados.map((d, i) => {
        if (i === 0 || !mismoMerito(d, ordenados[i - 1])) rankActual = i + 1;
        return { ...d, rank: rankActual };
    });
}
