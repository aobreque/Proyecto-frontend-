
import { filtrarRutasPublicadas } from "./rutas.js";
import { propuestas, type PropuestaRuta } from "./rutas-catalogo.js";
import {
    crearBotonFavorito,
   esFavorito
} from "./favoritos.js";
import type { Ruta } from "./types.js";
import {
    calcularGeometriaRuta,
    EVENTO_MOSTRAR_RUTA_EN_MAPA,
    obtenerDatosRutaMapa,
    type PuntoRutaMapa
} from "./rutas-mapa.js";
import type * as Leaflet from "leaflet";

declare const L: typeof Leaflet;

// Imágenes de los destinos existentes.
const imagenesDestinos: Record<string, string> = {
    "lican-ray": "../assets/imagenes/lagoLicanray_frontend.jpg",
    villarrica: "../assets/imagenes/fondo villarrica.jpg",
    pucon: "../assets/imagenes/fondo pucon.jpg",
    conguillio: "../assets/imagenes/fondo conguillio.jpg",
    malalcahuello: "../assets/imagenes/fondo malalcahuello.jpg",
    nahuelbuta: "../assets/imagenes/fondo nahuelbuta.jpg",
    budi: "../assets/imagenes/fondo lago budi.jpg"
};

// Tipo utilizado para las ubicaciones geográficas.
interface UbicacionDestino {
    nombre: string;
    latitud: number;
    longitud: number;
}

// Coordenadas referenciales de los destinos.
const ubicacionesDestinos: Record<string, UbicacionDestino> = {
    "lican-ray": {
        nombre: "Licán Ray",
        latitud: -39.487415,
        longitud: -72.157865
    },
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
    }
};

// Enlaces a las secciones de Turismo.
const enlacesDestinos: Record<string, string> = {
    villarrica: "turismo.html#titulo-villarrica",
    pucon: "turismo.html#titulo-pucon",
    conguillio: "turismo.html#titulo-conguillio",
    malalcahuello: "turismo.html#titulo-malalcahuello",
    nahuelbuta: "turismo.html#titulo-nahuelbuta",
    budi: "turismo.html#titulo-budi"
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
const tituloMapa = document.querySelector<HTMLHeadingElement>("#titulo-mapa");
const listaPuntosMapa = document.querySelector<HTMLOListElement>("#lista-puntos-mapa");

if (
    formulario &&
    listado &&
    estado &&
    preferencias &&
    seccionPropuestas &&
    seccionPublicadas &&
    seccionMapa &&
    contenedorMapa &&
    descripcionMapa &&
    tituloMapa &&
    listaPuntosMapa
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
    const encabezadoMapa = tituloMapa;
    const listaPuntos = listaPuntosMapa;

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

    if (!(origen instanceof HTMLSelectElement)) {
        throw new Error("El campo origen debe ser una lista desplegable.");
    }

    let mapa: Leaflet.Map | null = null;
    let marcadorDestino: Leaflet.Marker | null = null;
    let capaMarcadoresRuta: Leaflet.LayerGroup | null = null;
    let trazoRuta: Leaflet.Polyline | null = null;
    let solicitudRuta: AbortController | null = null;

    function crearMapa(centro: Leaflet.LatLngTuple): Leaflet.Map | null {
        if (typeof L === "undefined") {
            textoMapa.textContent = "El mapa no está disponible en este momento.";
            return null;
        }

        if (!mapa) {
            mapa = L.map(elementoMapa).setView(centro, 11);
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
            }).addTo(mapa);
        }

        return mapa;
    }

    function limpiarRutaDelMapa(): void {
        trazoRuta?.remove();
        trazoRuta = null;
        capaMarcadoresRuta?.clearLayers();
        marcadorDestino?.remove();
        marcadorDestino = null;
    }

    function etiquetaTipoPunto(tipo: PuntoRutaMapa["tipo"]): string {
        const etiquetas: Record<PuntoRutaMapa["tipo"], string> = {
            origen: "Inicio",
            parada: "Parada",
            destino: "Destino",
            interes: "Punto de interés"
        };
        return etiquetas[tipo];
    }

    function renderizarPuntosMapa(puntos: PuntoRutaMapa[]): void {
        listaPuntos.replaceChildren();

        puntos.forEach((punto) => {
            const elemento = document.createElement("li");
            const titulo = document.createElement("strong");
            const tipo = document.createElement("span");
            const descripcion = document.createElement("p");

            titulo.textContent = punto.nombre;
            tipo.className = "ruta-punto-mapa__tipo";
            tipo.textContent = etiquetaTipoPunto(punto.tipo);
            descripcion.textContent = punto.descripcion;
            elemento.append(titulo, tipo, descripcion);

            if (punto.fuente) {
                const fuente = document.createElement("a");
                fuente.href = punto.fuente;
                fuente.target = "_blank";
                fuente.rel = "noopener noreferrer";
                fuente.textContent = "Fuente del punto";
                elemento.appendChild(fuente);
            }

            listaPuntos.appendChild(elemento);
        });
    }

    function agregarMarcadoresRuta(puntos: PuntoRutaMapa[]): void {
        if (!mapa) return;

        const capa = capaMarcadoresRuta ?? L.layerGroup().addTo(mapa);
        capaMarcadoresRuta = capa;
        capa.clearLayers();

        puntos.forEach((punto) => {
            const color = punto.tipo === "origen"
                ? "#167a39"
                : punto.tipo === "destino"
                    ? "#14532d"
                    : punto.tipo === "interes"
                        ? "#df7b12"
                        : "#2775b6";
            const marcador = L.circleMarker(
                [punto.latitud, punto.longitud],
                {
                    radius: punto.tipo === "interes" ? 8 : 7,
                    color,
                    fillColor: color,
                    fillOpacity: 0.9,
                    weight: 2
                }
            );

            const popup = document.createElement("div");
            const nombre = document.createElement("strong");
            const descripcion = document.createElement("p");
            nombre.textContent = punto.nombre;
            descripcion.textContent = punto.descripcion;
            popup.append(nombre, descripcion);
            marcador.bindPopup(popup);
            marcador.addTo(capa);
        });
    }

    function dibujarLineaRuta(
        coordenadas: Leaflet.LatLngTuple[],
        esquematica: boolean,
        puntosVisibles: PuntoRutaMapa[]
    ): void {
        if (!mapa) return;

        trazoRuta?.remove();
        const color = getComputedStyle(document.body)
            .getPropertyValue("--color-primary-dark")
            .trim() || "#176b36";
        trazoRuta = L.polyline(coordenadas, {
            color,
            weight: 5,
            opacity: 0.9,
            dashArray: esquematica ? "8 10" : undefined
        }).addTo(mapa);

        const limites = [...coordenadas];
        puntosVisibles.forEach((punto) => {
            limites.push([punto.latitud, punto.longitud]);
        });
        mapa.fitBounds(limites, { padding: [24, 24], maxZoom: 12 });
    }

    // Visualiza la ubicación referencial del destino.
    function mostrarMapa(destinoSeleccionado: string): void {
        const ubicacion = ubicacionesDestinos[destinoSeleccionado];

        if (!ubicacion) {
            panelMapa.hidden = true;
            return;
        }

        panelMapa.hidden = false;
        solicitudRuta?.abort();
        solicitudRuta = null;
        limpiarRutaDelMapa();
        encabezadoMapa.textContent = "Ubicación del destino";
        textoMapa.textContent =
            `Ubicación referencial de ${ubicacion.nombre}.`;
        listaPuntos.replaceChildren();

        const coordenadas: Leaflet.LatLngTuple = [
            ubicacion.latitud,
            ubicacion.longitud
        ];
        const mapaActual = crearMapa(coordenadas);
        if (!mapaActual) return;

        mapaActual.setView(coordenadas, 11);
        marcadorDestino = L.marker(coordenadas).addTo(mapaActual);
        marcadorDestino.bindPopup(`${ubicacion.nombre} · ubicación referencial`);

        requestAnimationFrame(() => {
            mapaActual.invalidateSize();
        });
    }

    async function mostrarRutaSeleccionada(ruta: Ruta): Promise<void> {
        const datosMapa = obtenerDatosRutaMapa(ruta);
        if (!datosMapa) {
            textoMapa.textContent = "No es posible conseguir esos datos para mostrar esta ruta en el mapa.";
            return;
        }

        const puntosVisibles = [...datosMapa.puntosRecorrido, ...datosMapa.puntosInteres];
        const puntoInicio = datosMapa.puntosRecorrido[0];
        const coordenadasReferenciales = datosMapa.puntosRecorrido.map(
            (punto) => [punto.latitud, punto.longitud] as Leaflet.LatLngTuple
        );
        const mapaActual = crearMapa([
            puntoInicio.latitud,
            puntoInicio.longitud
        ]);
        if (!mapaActual) return;

        solicitudRuta?.abort();
        const solicitudActual = new AbortController();
        solicitudRuta = solicitudActual;
        panelMapa.hidden = false;
        marcadorDestino?.remove();
        marcadorDestino = null;
        trazoRuta?.remove();
        trazoRuta = null;
        capaMarcadoresRuta ??= L.layerGroup().addTo(mapaActual);
        capaMarcadoresRuta.clearLayers();
        encabezadoMapa.textContent = `Ruta: ${ruta.origen} → ${ruta.destino}`;
        textoMapa.textContent = "Cargando información del trazado y sus puntos de interés.";
        renderizarPuntosMapa(puntosVisibles);
        agregarMarcadoresRuta(puntosVisibles);

        dibujarLineaRuta(coordenadasReferenciales, true, puntosVisibles);
        requestAnimationFrame(() => mapaActual.invalidateSize());

        const reduceMovimiento = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        panelMapa.scrollIntoView({
            behavior: reduceMovimiento ? "auto" : "smooth",
            block: "start"
        });

        try {
            const geometria = await calcularGeometriaRuta(
                datosMapa.puntosRecorrido,
                solicitudActual.signal
            );
            if (solicitudRuta !== solicitudActual) return;

            dibujarLineaRuta(geometria.coordenadas, false, puntosVisibles);
            const kilometros = (geometria.distanciaMetros / 1000).toFixed(1);
            const minutos = Math.round(geometria.duracionSegundos / 60);
            const duracion = minutos >= 60
                ? `${Math.floor(minutos / 60)} h ${minutos % 60} min`
                : `${minutos} min`;
            textoMapa.textContent =
                `Trazado vial estimado: ${kilometros} km, ${duracion}. `
                + "La ruta es referencial y no confirma el recorrido real de buses, horarios ni paradas.";
        } catch (error) {
            if (solicitudRuta !== solicitudActual || solicitudActual.signal.aborted) return;

            dibujarLineaRuta(coordenadasReferenciales, true, puntosVisibles);
            textoMapa.textContent =
                "No es posible conseguir el trazado vial ahora. Se muestra una conexión esquemática entre puntos; no representa el camino exacto.";
            console.warn("No se pudo calcular la geometría de la ruta.", error);
        }
    }

    window.addEventListener(EVENTO_MOSTRAR_RUTA_EN_MAPA, (evento: Event) => {
        const ruta = (evento as CustomEvent<Ruta>).detail;
        if (ruta) void mostrarRutaSeleccionada(ruta);
    });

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
                    "No hay propuestas para esa combinación. Prueba otro destino, modalidad o medio de desplazamiento. No se ha realizado ninguna reserva."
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
            "lican-ray": "Licán Ray",
            conguillio: "Conguillío",
            malalcahuello: "Malalcahuello",
            nahuelbuta: "Nahuelbuta",
            budi: "Lago Budi"
        };

        const localidad =
            destinosPublicados[destino.value]
            ?? propuestas.find(ruta => ruta.destino === destino.value)?.localidad
            ?? "";

        filtrarRutasPublicadas(origen.value, localidad);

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
    const origenPrecargado = parametroOrigen !== null &&
        Array.from(origen.options).some(opcion => opcion.value === parametroOrigen);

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
            solicitudRuta?.abort();
            solicitudRuta = null;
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
