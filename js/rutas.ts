import type { Ruta } from "./types.js";
import { API_RUTAS_BASE_URL, obtener } from "./api.js";
import { duracionEnMinutos, formatearDuracion } from "./duracion.js";
import { filtrarRutas } from "./rutas-utils.js";
import { crearBotonFavorito } from "./favoritos.js";
import { guardarRegistros, obtenerRegistros } from "./almacenamiento.js";
import {
    EVENTO_MOSTRAR_RUTA_EN_MAPA,
    obtenerDatosRutaMapa
} from "./rutas-mapa.js";

const listaRutas = document.querySelector<HTMLUListElement>("#lista-rutas-publicadas");
const panelItinerario = document.querySelector<HTMLElement>("#panel-itinerario");
const detalleItinerario = document.querySelector<HTMLElement>("#detalle-itinerario");
const cerrarItinerario = document.querySelector<HTMLButtonElement>("#cerrar-itinerario");
const anunciosRuta = document.querySelector<HTMLElement>("#anuncios");

let rutasDisponibles: Ruta[] = [];
let cargandoPublicadas = true;
let errorPublicadas = "";
let filtrosPublicados = { origen: "", destino: "" };

function esRuta(dato: unknown): dato is Ruta {
    if (typeof dato !== "object" || dato === null) return false;

    const ruta = dato as Record<string, unknown>;
    return [
        "id",
        "createdAt",
        "nombre",
        "origen",
        "destino",
        "duracion",
        "transporte",
        "itinerario"
    ].every((campo) => typeof ruta[campo] === "string");
}

function mostrarEstado(mensaje: string): void {
    if (!listaRutas) return;

    const elemento = document.createElement("li");
    elemento.className = "col-12 ecoruta-estado-rutas";
    elemento.textContent = mensaje;
    elemento.setAttribute("role", mensaje.startsWith("No es posible") ? "alert" : "status");
    listaRutas.replaceChildren(elemento);
}

function agregarTexto(contenedor: HTMLElement, etiqueta: string, texto: string): void {
    const parrafo = document.createElement("p");
    parrafo.textContent = `${etiqueta}: ${texto}`;
    contenedor.appendChild(parrafo);
}

function textoDuracion(ruta: Ruta): string {
    const minutos = duracionEnMinutos(ruta);

    if (!Number.isFinite(minutos)) {
        return ruta.duracion || "Duración no indicada";
    }

    const aproximada = ruta.duracion.toLocaleLowerCase("es-CL").includes("aprox");
    return `${formatearDuracion(minutos)}${aproximada ? " aprox." : ""}`;
}

function mostrarItinerario(ruta: Ruta): void {
    if (!panelItinerario || !detalleItinerario) return;

    detalleItinerario.replaceChildren();
    const titulo = document.createElement("h3");
    titulo.textContent = ruta.nombre;
    detalleItinerario.appendChild(titulo);

    agregarTexto(detalleItinerario, "Origen", ruta.origen);
    agregarTexto(detalleItinerario, "Destino", ruta.destino);
    agregarTexto(detalleItinerario, "Duración", textoDuracion(ruta));
    agregarTexto(detalleItinerario, "Transporte", ruta.transporte);

    const pasos = document.createElement("ol");
    ruta.itinerario.split(";").map((paso) => paso.trim()).filter(Boolean).forEach((paso) => {
        const elemento = document.createElement("li");
        elemento.textContent = paso;
        pasos.appendChild(elemento);
    });
    detalleItinerario.appendChild(pasos);
    panelItinerario.hidden = false;
}

function mostrarRutas(rutas: readonly Ruta[]): void {
    if (!listaRutas) return;

    if (rutas.length === 0) {
        mostrarEstado("No se encontraba tal ruta. Prueba con otro origen o destino.");
        return;
    }

    const tarjetas = rutas.map((ruta) => {
        const tarjeta = document.createElement("li");
        tarjeta.className = "col";

        const contenido = document.createElement("article");
        contenido.className = "card h-100 ecoruta-ruta-card";

        const cuerpo = document.createElement("div");
        cuerpo.className = "card-body d-flex flex-column";

        const titulo = document.createElement("h3");
        titulo.textContent = ruta.nombre;
        titulo.className = "card-title h5";

        const resumen = document.createElement("p");
        resumen.textContent =
            `${ruta.origen} → ${ruta.destino} · ${textoDuracion(ruta)} · ${ruta.transporte}`;
        resumen.className = "card-text";

        const botonDetalle = document.createElement("button");
        botonDetalle.type = "button";
        botonDetalle.className = "btn btn-outline-success mt-auto align-self-start";
        botonDetalle.textContent = "Ver itinerario";
        botonDetalle.addEventListener("click", () => mostrarItinerario(ruta));

        const botonMapa = obtenerDatosRutaMapa(ruta)
            ? document.createElement("button")
            : null;
        if (botonMapa) {
            botonMapa.type = "button";
            botonMapa.className = "btn btn-success mt-2 align-self-start";
            botonMapa.textContent = "Ver recorrido en el mapa";
            botonMapa.addEventListener("click", () => {
                window.dispatchEvent(
                    new CustomEvent(EVENTO_MOSTRAR_RUTA_EN_MAPA, { detail: ruta })
                );
            });
        }

        const botonFavorito = crearBotonFavorito(
            "ruta",
            ruta.id
        );

        cuerpo.append(titulo, resumen, botonDetalle);
        if (botonMapa) cuerpo.appendChild(botonMapa);
        cuerpo.appendChild(botonFavorito);
        contenido.appendChild(cuerpo);
        tarjeta.appendChild(contenido);
        return tarjeta;
    });

    listaRutas.replaceChildren(...tarjetas);
}

async function cargarRutas(): Promise<void> {
    if (!listaRutas) return;

    mostrarEstado("Cargando información");
    try {
        const datos = await obtener<unknown>(`${API_RUTAS_BASE_URL}/rutas`);
        if (!Array.isArray(datos) || !datos.every(esRuta)) {
            throw new Error("La respuesta no contiene una lista válida de rutas.");
        }

        try {
            await guardarRegistros("rutas", datos);
        } catch (errorAlmacenamiento) {
            console.warn("No se pudieron guardar las rutas localmente.", errorAlmacenamiento);
        }

        rutasDisponibles = datos;
        cargandoPublicadas = false;
        errorPublicadas = "";
        mostrarRutas(filtrarRutas(rutasDisponibles, filtrosPublicados.origen, filtrosPublicados.destino));
    } catch (errorApi: unknown) {
        console.warn("No está disponible el servicio de rutas. Intentando recuperar datos locales.", errorApi);

        try {
            const rutasLocales = await obtenerRegistros("rutas");
            if (rutasLocales.length > 0 && rutasLocales.every(esRuta)) {
                rutasDisponibles = rutasLocales;
                cargandoPublicadas = false;
                errorPublicadas = "";
                mostrarRutas(filtrarRutas(rutasDisponibles, filtrosPublicados.origen, filtrosPublicados.destino));
                if (anunciosRuta) {
                    anunciosRuta.textContent = "Estamos mostrando rutas guardadas localmente porque el servicio principal no está disponible.";
                }
                return;
            }
        } catch (errorLocal) {
            console.warn("No se pudieron recuperar las rutas locales.", errorLocal);
        }

        try {
            const respuestaRespaldo = await fetch(new URL("../datos/rutas-respaldo.json", import.meta.url));
            if (!respuestaRespaldo.ok) {
                throw new Error(`Error HTTP ${respuestaRespaldo.status} al cargar el respaldo.`);
            }
            const datosRespaldo: unknown = await respuestaRespaldo.json();
            if (!Array.isArray(datosRespaldo) || !datosRespaldo.every(esRuta)) {
                throw new Error("El respaldo local contiene datos inválidos.");
            }

            rutasDisponibles = datosRespaldo;
            cargandoPublicadas = false;
            errorPublicadas = "";
            mostrarRutas(filtrarRutas(rutasDisponibles, filtrosPublicados.origen, filtrosPublicados.destino));
            if (anunciosRuta) {
                anunciosRuta.textContent = "Estamos mostrando rutas de respaldo porque el servicio principal no está disponible.";
            }
        } catch (errorRespaldo: unknown) {
            const detalle = errorRespaldo instanceof Error ? errorRespaldo.message : "Error inesperado.";
            cargandoPublicadas = false;
            errorPublicadas = `No es posible conseguir esos datos. No se pudieron cargar las rutas desde el servidor, el almacenamiento local ni el respaldo. ${detalle}`;
            mostrarEstado(errorPublicadas);
        }
    }
}

// Reutiliza el filtro de origen/destino de integración desde el formulario ampliado.
export function filtrarRutasPublicadas(origen: string, destino: string): void {
    filtrosPublicados = { origen, destino };
    if (panelItinerario) panelItinerario.hidden = true;
    if (cargandoPublicadas) mostrarEstado("Cargando información");
    else if (errorPublicadas) mostrarEstado(errorPublicadas);
    else mostrarRutas(filtrarRutas(rutasDisponibles, origen, destino));
    if (anunciosRuta) anunciosRuta.textContent = "Se actualizaron las propuestas y las rutas publicadas.";
}

cerrarItinerario?.addEventListener("click", () => {
    if (panelItinerario) panelItinerario.hidden = true;
});

void cargarRutas();
