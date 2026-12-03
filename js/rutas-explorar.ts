
import { filtrarRutasPublicadas } from "./rutas.js";
import { propuestas, type PropuestaRuta } from "./rutas-catalogo.js";
import {
    crearBotonFavorito,
   esFavorito
} from "./favoritos.js";
import type * as Leaflet from "leaflet";

declare const L: typeof Leaflet;

// Imágenes de los destinos existentes.
const imagenesDestinos: Record<string, string> = {
    villarrica: "../assets/imagenes/fondo villarrica.jpg",
    pucon: "../assets/imagenes/fondo pucon.jpg",
    conguillio: "../assets/imagenes/fondo conguillio.jpg",
    malalcahuello: "../assets/imagenes/fondo malalcahuello.jpg",
    nahuelbuta: "../assets/imagenes/fondo nahuelbuta.jpg",
    budi: "../assets/imagenes/fondo lago budi.jpg",
    "lican-ray": "../assets/imagenes/turismo/lican-ray.jpg"
};

// Tipo utilizado para las ubicaciones geográficas.
interface UbicacionDestino {
    nombre: string;
    latitud: number;
    longitud: number;
}

// Coordenadas referenciales de los destinos.
const ubicacionesDestinos: Record<string, UbicacionDestino> = {
    villarrica: {
        nombre: "Villarrica",
        latitud: -39.2857,
        longitud: -72.2279
    },
    pucon: {
        nombre: "Pucón",
        latitud: -39.2823,
        longitud: -71.9543
    },
    conguillio: {
        nombre: "Parque Nacional Conguillío",
        latitud: -38.65,
        longitud: -71.65
    },
    malalcahuello: {
        nombre: "Reserva Nacional Malalcahuello",
        latitud: -38.45,
        longitud: -71.58
    },
    nahuelbuta: {
        nombre: "Parque Nacional Nahuelbuta",
        latitud: -37.8,
        longitud: -73.0
    },
    budi: {
        nombre: "Lago Budi",
        latitud: -38.86,
        longitud: -73.2
    },
        "lican-ray": {
        nombre: "Lican Ray",
        latitud: -39.493,
        longitud: -72.159
    }
};

// Enlaces a las secciones de Turismo.
const enlacesDestinos: Record<string, string> = {
    villarrica: "turismo.html#titulo-villarrica",
    pucon: "turismo.html#titulo-pucon",
    conguillio: "turismo.html#titulo-conguillio",
    malalcahuello: "turismo.html#titulo-malalcahuello",
    nahuelbuta: "turismo.html#titulo-nahuelbuta",
    budi: "turismo.html#titulo-budi",
    "lican-ray": "turismo.html#titulo-lican-ray"
};

export interface FiltrosRuta {
    destino: string;
    modalidad: string;
    transporte: string;
}

export function filtrarPropuestas(
    rutas: PropuestaRuta[],
    filtros: FiltrosRuta
): PropuestaRuta[] {
    return rutas.filter(ruta =>
        (!filtros.destino || ruta.destino === filtros.destino)
        && (!filtros.modalidad || ruta.modalidad === filtros.modalidad)
        && (!filtros.transporte || ruta.transporte === filtros.transporte)
    );
}

// Elementos de la interfaz.
const formulario = document.querySelector<HTMLFormElement>("#form-ruta");
const listado = document.querySelector<HTMLDivElement>("#lista-destinos");
const estado = document.querySelector<HTMLParagraphElement>("#resultado-ruta");

const preferencias = document.querySelector<HTMLElement>("#preferencias-avanzadas");
const seccionPropuestas = document.querySelector<HTMLElement>("#seccion-propuestas");
const seccionPublicadas = document.querySelector<HTMLElement>("#seccion-publicadas");

const seccionMapa = document.querySelector<HTMLElement>("#seccion-mapa");
const contenedorMapa = document.querySelector<HTMLDivElement>("#mapa-rutas");
const descripcionMapa = document.querySelector<HTMLElement>("#descripcion-mapa");

if (
    formulario &&
    listado &&
    estado &&
    preferencias &&
    seccionPropuestas &&
    seccionPublicadas &&
    seccionMapa &&
    contenedorMapa &&
    descripcionMapa
) {
    const form = formulario;
    const lista = listado;
    const mensaje = estado;

    const panelPreferencias = preferencias;
    const panelPropuestas = seccionPropuestas;
    const panelPublicadas = seccionPublicadas;
    const panelMapa = seccionMapa;
    const elementoMapa = contenedorMapa;
    const textoMapa = descripcionMapa;

    function campo(id: string): HTMLInputElement | HTMLSelectElement {
        const elemento = form.querySelector(`#${id}`);

        if (
            !(elemento instanceof HTMLInputElement ||
            elemento instanceof HTMLSelectElement)
        ) {
            throw new Error(`Falta el campo ${id}`);
        }

        return elemento;
    }

    const origen = campo("origen");
    const destino = campo("destino");
    const fecha = campo("fecha-viaje");
    const modalidad = campo("modalidad");
    const transporte = campo("transporte");
    const soloFavoritos =
    form.querySelector<HTMLInputElement>("#solo-favoritos");

    let mapa: Leaflet.Map | null = null;
    let marcadorDestino: Leaflet.Marker | null = null;

    // Visualiza la ubicación referencial del destino.
    function mostrarMapa(destinoSeleccionado: string): void {
        const ubicacion = ubicacionesDestinos[destinoSeleccionado];

        if (!ubicacion) {
            panelMapa.hidden = true;
            return;
        }

        panelMapa.hidden = false;

        if (typeof L === "undefined") {
            textoMapa.textContent = "El mapa no está disponible en este momento.";
            return;
        }

        textoMapa.textContent =
            `Ubicación referencial de ${ubicacion.nombre}.`;

        const coordenadas: Leaflet.LatLngTuple = [
            ubicacion.latitud,
            ubicacion.longitud
        ];

        if (!mapa) {
            mapa = L.map(elementoMapa).setView(coordenadas, 11);

            L.tileLayer(
                "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
                {
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                }
            ).addTo(mapa);

            marcadorDestino = L.marker(coordenadas).addTo(mapa);
        } else {
            mapa.setView(coordenadas, 11);
            marcadorDestino?.setLatLng(coordenadas);
        }

        marcadorDestino?.bindPopup(
            `<strong>${ubicacion.nombre}</strong><br>Ubicación referencial`
        );

        requestAnimationFrame(() => {
            mapa?.invalidateSize();
        });
    }

    // Impide seleccionar fechas anteriores a hoy.
    const hoy = new Date();

    fecha.setAttribute(
        "min",
        `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
    );

    function parrafo(texto: string): HTMLParagraphElement {
        const p = document.createElement("p");
        p.textContent = texto;
        return p;
    }

    // Genera las tarjetas conservando su diseño original.
    function renderizar(rutas: PropuestaRuta[]): void {
        lista.replaceChildren();

        if (!rutas.length) {
            lista.append(
                parrafo(
                    soloFavoritos?.checked
                        ? "No tienes propuestas favoritas que coincidan con los filtros."
                        : "No hay propuestas para esa combinación. Prueba otro destino, modalidad o medio de desplazamiento. No se ha realizado ninguna reserva."
                )
            );

            return;
        }

        rutas.forEach(ruta => {
            const tarjeta = document.createElement("article");
            tarjeta.className = "ec-propuesta card h-100";

            const imagen = document.createElement("img");
            imagen.src = imagenesDestinos[ruta.destino];
            imagen.alt = `Paisaje de ${ruta.localidad}`;
            imagen.className = "ec-propuesta-imagen";
            imagen.loading = "lazy";

            const titulo = document.createElement("h3");
            titulo.textContent = ruta.nombre;

            const localidad = document.createElement("p");
            localidad.className = "ec-localidad";
            localidad.textContent = `📍 ${ruta.localidad}`;

            const caracteristicas = document.createElement("div");
            caracteristicas.className = "ec-caracteristicas";

            const modalidadEtiqueta = document.createElement("span");
            modalidadEtiqueta.className = "ec-caracteristica ec-modalidad";
            modalidadEtiqueta.textContent =
                ruta.modalidad === "guiada" ? "Con guía" : "Autoguiada";

            const transporteEtiqueta = document.createElement("span");
            transporteEtiqueta.className = "ec-caracteristica ec-transporte";
            transporteEtiqueta.textContent =
                ruta.transporte === "pie" ? "A pie" : "En vehículo";

            caracteristicas.append(
                modalidadEtiqueta,
                transporteEtiqueta
            );

            const etiqueta = parrafo("Recorrido sugerido");
            etiqueta.className = "ec-etiqueta";

            const detalle = document.createElement("details");
            const resumen = document.createElement("summary");

            resumen.textContent = "Ver propuesta de recorrido";

            detalle.append(
                resumen,
                parrafo(
                    `Punto de referencia: ${ruta.localidad}. Explora el entorno del destino y confirma los accesos antes de viajar.`
                ),
                parrafo(
                    "La modalidad y el medio de desplazamiento son opciones para planificar; no confirman guías ni transporte disponibles."
                )
            );

            const fuente = document.createElement("a");
            fuente.href = ruta.fuente;
            fuente.textContent = "Consultar información oficial";

            detalle.append(fuente);

            const botonDestino = document.createElement("a");
            botonDestino.href = enlacesDestinos[ruta.destino];
            botonDestino.className = "ec-boton-destino";
            botonDestino.textContent = "Ver destino";

            // Nueva funcionalidad de favoritos.
            const botonFavorito = crearBotonFavorito(
                "propuesta",
                ruta.id
            );

            tarjeta.append(
                imagen,
                etiqueta,
                titulo,
                localidad,
                parrafo(ruta.descripcion),
                caracteristicas,
                detalle,
                botonDestino,
                botonFavorito
            );

            lista.append(tarjeta);
        });
    }

    // Ejecuta la búsqueda de rutas.
        function buscar(): void {
        let resultados = filtrarPropuestas(propuestas, {
            destino: destino.value,
            modalidad: modalidad.value,
            transporte: transporte.value
        });

        if (soloFavoritos?.checked) {
            resultados = resultados.filter(ruta =>
                esFavorito("propuesta", ruta.id)
            );
        }

        renderizar(resultados);
        mostrarMapa(destino.value);

        const destinosPublicados: Record<string, string> = {
            conguillio: "Conguillío",
            malalcahuello: "Malalcahuello",
            nahuelbuta: "Nahuelbuta",
            budi: "Lago Budi"
        };

        const localidad =
            destinosPublicados[destino.value]
            ?? propuestas.find(ruta => ruta.destino === destino.value)?.localidad
            ?? "";

        filtrarRutasPublicadas(
            origen.value,
            localidad,
            soloFavoritos?.checked ?? false
        );

        panelPreferencias.hidden = false;
        panelPropuestas.hidden = false;
        panelPublicadas.hidden = false;

        mensaje.textContent =
            `${resultados.length} propuestas. Origen de planificación: ${origen.value}. Fecha deseada: ${fecha.value}. No confirma cupos ni servicios.`;

        mensaje.focus();
    }

    // Precarga el origen y el destino elegidos en una recomendación de búsqueda.
    const parametros = new URLSearchParams(window.location.search);
    const parametroOrigen = parametros.get("origen");
    const parametroDestino = parametros.get("destino");
    const origenPrecargado =
        parametroOrigen !== null &&
        origen instanceof HTMLSelectElement &&
        Array.from(origen.options).some(
            opcion => opcion.value === parametroOrigen
        );

    if (origenPrecargado && parametroOrigen) {
        origen.value = parametroOrigen;
    }

    if (parametroDestino && propuestas.some(ruta => ruta.destino === parametroDestino)) {
        destino.value = parametroDestino;
        mensaje.textContent = origen.value
            ? "Ruta sugerida seleccionada. Completa la fecha para revisar propuestas."
            : "Destino seleccionado desde Turismo. Completa origen y fecha para buscar rutas.";
    }

    // Oculta los resultados hasta realizar una búsqueda.
    panelPreferencias.hidden = true;
    panelPropuestas.hidden = true;
    panelPublicadas.hidden = true;
    panelMapa.hidden = true;
     window.addEventListener("favoritos-actualizados", () => {
        if (soloFavoritos?.checked && !panelPropuestas.hidden) {
            const resultados = filtrarPropuestas(propuestas, {
                destino: destino.value,
                modalidad: modalidad.value,
                transporte: transporte.value
            }).filter(ruta =>
                esFavorito("propuesta", ruta.id)
            );

            renderizar(resultados);

            mensaje.textContent =
                `${resultados.length} propuestas favoritas coinciden con los filtros actuales.`;
        }
    });
    soloFavoritos?.addEventListener("change", () => {
        if (form.reportValidity()) {
            buscar();
        }
    });

    form.addEventListener("submit", evento => {
        evento.preventDefault();

        if (form.reportValidity()) {
            buscar();
        }
    });

    form.addEventListener("reset", () => {
        queueMicrotask(() => {
            panelPreferencias.hidden = true;
            panelPropuestas.hidden = true;
            panelPublicadas.hidden = true;
            panelMapa.hidden = true;

            lista.replaceChildren();

            filtrarRutasPublicadas("", "");

            mensaje.textContent =
                "Búsqueda limpiada. Completa los campos para buscar nuevas rutas.";
        });
    });
}
