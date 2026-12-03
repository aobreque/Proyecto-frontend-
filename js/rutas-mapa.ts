import type { Ruta } from "./types.js";
import { normalizarTexto } from "./rutas-utils.js";

export const EVENTO_MOSTRAR_RUTA_EN_MAPA = "ecoruta:mostrar-ruta-en-mapa";

export interface PuntoRutaMapa {
    id: string;
    nombre: string;
    latitud: number;
    longitud: number;
    tipo: "origen" | "parada" | "destino" | "interes";
    descripcion: string;
    fuente?: string;
}

export interface DatosRutaMapa {
    puntosRecorrido: PuntoRutaMapa[];
    puntosInteres: PuntoRutaMapa[];
}

export interface GeometriaRuta {
    coordenadas: [number, number][];
    distanciaMetros: number;
    duracionSegundos: number;
}

interface UbicacionRuta {
    id: string;
    nombre: string;
    latitud: number;
    longitud: number;
    alias: string[];
}

const ubicaciones: UbicacionRuta[] = [
    {
        id: "temuco",
        nombre: "Terminal Rodoviario de Temuco (referencial)",
        latitud: -38.71573,
        longitud: -72.56788,
        alias: ["temuco"]
    },
    {
        id: "villarrica",
        nombre: "Villarrica",
        latitud: -39.2857,
        longitud: -72.2279,
        alias: ["villarrica"]
    },
    {
        id: "pucon",
        nombre: "Pucón",
        latitud: -39.2823,
        longitud: -71.9543,
        alias: ["pucon"]
    },
    {
        id: "lican-ray",
        nombre: "Centro de Licán Ray (referencial)",
        latitud: -39.487415,
        longitud: -72.157865,
        alias: ["lican ray", "licanray", "lican-ray"]
    },
    {
        id: "curacautin",
        nombre: "Curacautín",
        latitud: -38.4333,
        longitud: -71.8893,
        alias: ["curacautin"]
    },
    {
        id: "melipeuco",
        nombre: "Melipeuco",
        latitud: -38.85,
        longitud: -71.69,
        alias: ["melipeuco"]
    },
    {
        id: "angol",
        nombre: "Angol",
        latitud: -37.8006,
        longitud: -72.7088,
        alias: ["angol"]
    },
    {
        id: "victoria",
        nombre: "Victoria",
        latitud: -38.2329,
        longitud: -72.3315,
        alias: ["victoria"]
    },
    {
        id: "saavedra",
        nombre: "Saavedra",
        latitud: -38.7833,
        longitud: -73.4,
        alias: ["saavedra", "puerto saavedra"]
    },
    {
        id: "lautaro",
        nombre: "Lautaro",
        latitud: -38.53,
        longitud: -72.43,
        alias: ["lautaro"]
    },
    {
        id: "conguillio",
        nombre: "Acceso al Parque Nacional Conguillío (referencial)",
        latitud: -38.65,
        longitud: -71.65,
        alias: ["conguillio", "parque nacional conguillio"]
    },
    {
        id: "malalcahuello",
        nombre: "Reserva Nacional Malalcahuello",
        latitud: -38.45,
        longitud: -71.58,
        alias: ["malalcahuello", "reserva nacional malalcahuello"]
    },
    {
        id: "nahuelbuta",
        nombre: "Parque Nacional Nahuelbuta (referencial)",
        latitud: -37.8,
        longitud: -73.0,
        alias: ["nahuelbuta", "parque nacional nahuelbuta"]
    },
    {
        id: "budi",
        nombre: "Lago Budi (referencial)",
        latitud: -38.86,
        longitud: -73.2,
        alias: ["lago budi", "budi"]
    }
];

const puntosInteresPorDestino: Record<string, PuntoRutaMapa[]> = {
    conguillio: [
        {
            id: "volcan-llaima",
            nombre: "Volcán Llaima",
            latitud: -38.692,
            longitud: -71.729,
            tipo: "interes",
            descripcion: "Volcán ubicado en el Parque Nacional Conguillío. El trazado vial llega al acceso referencial del parque.",
            fuente: "https://volcano.si.edu/volcano.cfm?vn=357110"
        }
    ],
    "parque nacional conguillio": [
        {
            id: "volcan-llaima",
            nombre: "Volcán Llaima",
            latitud: -38.692,
            longitud: -71.729,
            tipo: "interes",
            descripcion: "Volcán ubicado en el Parque Nacional Conguillío. El trazado vial llega al acceso referencial del parque.",
            fuente: "https://volcano.si.edu/volcano.cfm?vn=357110"
        }
    ],
    "lican ray": [
        {
            id: "playa-grande-lican-ray",
            nombre: "Playa Grande de Licán Ray",
            latitud: -39.493,
            longitud: -72.158,
            tipo: "interes",
            descripcion: "Balneario ubicado en la ribera norte del lago Calafquén.",
            fuente: "https://www.sernatur.cl/wp-content/uploads/2018/09/IX-REGION-DE-LA-ARAUCANIA.pdf"
        },
        {
            id: "ziwilwe-lican-ray",
            nombre: "Parque Natural Mapuche Ziwilwe",
            latitud: -39.49618,
            longitud: -72.15207,
            tipo: "interes",
            descripcion: "Península y parque natural de Licán Ray.",
            fuente: "https://www.openstreetmap.org/way/83041268"
        }
    ]
};

function buscarUbicacion(texto: string): UbicacionRuta | undefined {
    const normalizado = normalizarTexto(texto);
    return ubicaciones.find((ubicacion) =>
        ubicacion.alias.some((alias) => normalizado === normalizarTexto(alias))
    );
}

function crearPunto(
    ubicacion: UbicacionRuta,
    tipo: PuntoRutaMapa["tipo"],
    descripcion: string
): PuntoRutaMapa {
    return {
        id: ubicacion.id,
        nombre: ubicacion.nombre,
        latitud: ubicacion.latitud,
        longitud: ubicacion.longitud,
        tipo,
        descripcion
    };
}

// Obtiene origen, destino y paradas que estén mencionadas en el itinerario.
export function obtenerDatosRutaMapa(ruta: Ruta): DatosRutaMapa | null {
    const origen = buscarUbicacion(ruta.origen);
    const destino = buscarUbicacion(ruta.destino);

    if (!origen || !destino) return null;

    const normalizarParadas = ruta.itinerario
        .split(";")
        .map((paso) => normalizarTexto(paso));
    const paradas: PuntoRutaMapa[] = [];
    const idsUsados = new Set([origen.id, destino.id]);

    normalizarParadas.forEach((paso) => {
        const ubicacion = ubicaciones.find((candidata) =>
            candidata.alias.some((alias) =>
                paso.includes(normalizarTexto(alias))
            )
        );

        if (!ubicacion || idsUsados.has(ubicacion.id)) return;

        idsUsados.add(ubicacion.id);
        paradas.push(
            crearPunto(
                ubicacion,
                "parada",
                `Parada mencionada en el itinerario: ${ubicacion.nombre}.`
            )
        );
    });

    const puntosRecorrido = [
        crearPunto(origen, "origen", `Origen de la ruta: ${origen.nombre}.`),
        ...paradas,
        crearPunto(destino, "destino", `Destino de la ruta: ${destino.nombre}.`)
    ];

    const puntosInteres = puntosInteresPorDestino[normalizarTexto(ruta.destino)] ?? [];

    return { puntosRecorrido, puntosInteres };
}

let colaSolicitudes = Promise.resolve();
let proximaSolicitudPermitida = 0;
const geometriaEnCache = new Map<string, GeometriaRuta>();

async function respetarLimiteOSRM(signal: AbortSignal): Promise<void> {
    const turno = colaSolicitudes.then(async () => {
        const espera = Math.max(0, proximaSolicitudPermitida - Date.now());
        if (espera > 0) {
            await new Promise<void>((resolver) => setTimeout(resolver, espera));
        }

        if (signal.aborted) {
            throw new DOMException("La consulta fue cancelada.", "AbortError");
        }

        proximaSolicitudPermitida = Date.now() + 1000;
    });

    colaSolicitudes = turno.catch(() => undefined);
    await turno;
}

// OSRM devuelve una geometría GeoJSON con coordenadas en orden longitud, latitud.
export async function calcularGeometriaRuta(
    puntos: readonly PuntoRutaMapa[],
    signal: AbortSignal
): Promise<GeometriaRuta> {
    const claveCache = puntos
        .map((punto) => `${punto.longitud},${punto.latitud}`)
        .join(";");
    const guardada = geometriaEnCache.get(claveCache);
    if (guardada) return guardada;

    await respetarLimiteOSRM(signal);

    const coordenadas = puntos
        .map((punto) => `${punto.longitud},${punto.latitud}`)
        .join(";");
    const parametros = new URLSearchParams({
        overview: "full",
        geometries: "geojson",
        steps: "false"
    });
    const respuesta = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${coordenadas}?${parametros}`,
        { signal }
    );

    if (!respuesta.ok) {
        throw new Error(`El servicio de rutas respondió HTTP ${respuesta.status}.`);
    }

    const resultado: unknown = await respuesta.json();
    if (typeof resultado !== "object" || resultado === null) {
        throw new Error("El servicio de rutas devolvió una respuesta inválida.");
    }

    const datos = resultado as {
        code?: unknown;
        routes?: unknown;
    };
    if (datos.code !== "Ok" || !Array.isArray(datos.routes) || datos.routes.length === 0) {
        throw new Error("No se encontró un trazado para estos puntos.");
    }

    const primeraRuta = datos.routes[0] as {
        distance?: unknown;
        duration?: unknown;
        geometry?: { coordinates?: unknown };
    };
    const coordenadasGeoJson = primeraRuta.geometry?.coordinates;

    if (
        !Array.isArray(coordenadasGeoJson)
        || coordenadasGeoJson.length < 2
        || !coordenadasGeoJson.every((par) =>
            Array.isArray(par)
            && par.length >= 2
            && typeof par[0] === "number"
            && typeof par[1] === "number"
        )
        || typeof primeraRuta.distance !== "number"
        || typeof primeraRuta.duration !== "number"
    ) {
        throw new Error("El servicio de rutas no entregó una geometría válida.");
    }

    const geometria: GeometriaRuta = {
        coordenadas: coordenadasGeoJson.map(
            (par) => [par[1], par[0]] as [number, number]
        ),
        distanciaMetros: primeraRuta.distance,
        duracionSegundos: primeraRuta.duration
    };
    geometriaEnCache.set(claveCache, geometria);
    return geometria;
}
