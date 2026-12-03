import type { Ruta } from "./types.js";

// Quita tildes y pasa el texto a minúsculas para comparar ciudades.
export function normalizarTexto(texto: string): string {
    return texto
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .trim()
        .toLocaleLowerCase("es-CL");
}

// Filtra las rutas por origen y destino sin distinguir tildes o mayúsculas.
export function filtrarRutas(
    rutas: readonly Ruta[],
    origen: string,
    destino: string
): Ruta[] {
    const origenBuscado = normalizarTexto(origen);
    const destinoBuscado = normalizarTexto(destino);

    return rutas.filter((ruta) => {
        const coincideOrigen =
            origenBuscado === "" || normalizarTexto(ruta.origen) === origenBuscado;
        const coincideDestino =
            destinoBuscado === "" || normalizarTexto(ruta.destino) === destinoBuscado;

        return coincideOrigen && coincideDestino;
    });
}

// Los valores de los filtros proceden de los registros; no se mezclan propuestas.
export function filtrarCatalogoRegistrado(rutas: readonly Ruta[], origen: string, destino: string, transporte: string): Ruta[] {
    return filtrarRutas(rutas, origen, destino).filter(ruta =>
        transporte === "" || normalizarTexto(ruta.transporte) === normalizarTexto(transporte));
}
