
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
    villarrica: "../assets/imagenes/fondo villarrica.jpg",
    pucon: "../assets/imagenes/fondo pucon.jpg",
    conguillio: "../assets/imagenes/fondo conguillio.jpg",
    malalcahuello: "../assets/imagenes/fondo malalcahuello.jpg",
    nahuelbuta: "../assets/imagenes/fondo nahuelbuta.jpg",
    budi: "../assets/imagenes/fondo lago budi.jpg",
    "lican-ray": "../assets/imagenes/turismo/lican-ray.jpg"
};

const nombresDestinoMapa: Record<string, string> = {
    villarrica: "Villarrica",
    pucon: "Pucón",
    "lican-ray": "Licán Ray",
    conguillio: "Parque Nacional Conguillío",
    malalcahuello: "Reserva Nacional Malalcahuello",
    nahuelbuta: "Parque Nacional Nahuelbuta",
    budi: "Lago Budi"
};

const paradasDesdeTemuco: Record<string, string> = {
    pucon: "Villarrica",
    "lican-ray": "Villarrica",
    conguillio: "Melipeuco",
    malalcahuello: "Curacautín",
    nahuelbuta: "Angol",
    budi: "Saavedra"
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
const tituloMapa = document.querySelector<HTMLHeadingElement>("#titulo-mapa");
const listaPuntosMapa = document.querySelector<HTMLOListElement>("#lista-puntos-mapa");
const botonPersonas = document.querySelector<HTMLButtonElement>("#boton-personas");
const panelPersonas = document.querySelector<HTMLElement>("#panel-personas");
const salidaPersonas = document.querySelector<HTMLOutputElement>("#cantidad-personas");
const resumenPersonas = document.querySelector<HTMLElement>("#personas-resumen");
const campoPersonas = document.querySelector<HTMLInputElement>("#personas");
const restarPersonas = document.querySelector<HTMLButtonElement>("#restar-personas");
const sumarPersonas = document.querySelector<HTMLButtonElement>("#sumar-personas");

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
    form.querySelector<HTMLInputElement>("#solo-favoritos-propuestas");
    const resumenPersonasUI = resumenPersonas;
    const salidaPersonasUI = salidaPersonas;
    const campoPersonasUI = campoPersonas;
    const panelPersonasUI = panelPersonas;
    const botonPersonasUI = botonPersonas;
    let numeroPersonas = Number(campoPersonasUI?.value) || 1;

    function actualizarPersonas(cantidad: number): void {
        numeroPersonas = Math.max(1, Math.min(20, cantidad));
        const etiqueta = numeroPersonas === 1
            ? "1 persona"
            : `${numeroPersonas} personas`;
        if (resumenPersonasUI) resumenPersonasUI.textContent = etiqueta;
        if (salidaPersonasUI) salidaPersonasUI.textContent = etiqueta;
        if (campoPersonasUI) campoPersonasUI.value = String(numeroPersonas);
        if (restarPersonas) restarPersonas.disabled = numeroPersonas <= 1;
        if (sumarPersonas) sumarPersonas.disabled = numeroPersonas >= 20;
    }

    botonPersonasUI?.addEventListener("click", () => {
        if (!panelPersonasUI) return;
        panelPersonasUI.hidden = !panelPersonasUI.hidden;
        botonPersonasUI.setAttribute("aria-expanded", String(!panelPersonasUI.hidden));
    });
    restarPersonas?.addEventListener("click", () => actualizarPersonas(numeroPersonas - 1));
    sumarPersonas?.addEventListener("click", () => actualizarPersonas(numeroPersonas + 1));
    actualizarPersonas(numeroPersonas);

    if (!(origen instanceof HTMLSelectElement)) {
        throw new Error("El campo origen debe ser una lista desplegable.");
    }

    let mapa: Leaflet.Map | null = null;
    let capaMarcadoresRuta: Leaflet.LayerGroup | null = null;
    let trazoRuta: Leaflet.Polyline | null = null;
    let solicitudRuta: AbortController | null = null;

    function crearMapa(centro: Leaflet.LatLngTuple): Leaflet.Map | null {
        if (typeof L === "undefined") {
            textoMapa.textContent = "El mapa no está disponible en este momento.";
            return null;
        }

        if (!mapa) {
            mapa = L.map(elementoMapa, {
                dragging: false,
                touchZoom: false,
                scrollWheelZoom: false,
                doubleClickZoom: false,
                boxZoom: false,
                keyboard: false,
                zoomControl: false
            }).setView(centro, 11);
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
            }).addTo(mapa);
        }

        return mapa;
    }

    function limpiarLineaRuta(): void {
        if (trazoRuta) trazoRuta.remove();
        trazoRuta = null;
    }

    function limpiarRutaDelMapa(): void {
        limpiarLineaRuta();
        capaMarcadoresRuta?.clearLayers();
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
                    weight: 2,
                    interactive: false
                }
            );
            marcador.addTo(capa);
        });
    }

    function dibujarLineaRuta(
        coordenadas: Leaflet.LatLngTuple[],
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
            interactive: false
        }).addTo(mapa);

        const limites = [...coordenadas];
        puntosVisibles.forEach((punto) => {
            limites.push([punto.latitud, punto.longitud]);
        });
        mapa.fitBounds(limites, { padding: [24, 24], maxZoom: 12 });
    }

    async function mostrarRutaSeleccionada(ruta: Ruta): Promise<void> {
        const datosMapa = obtenerDatosRutaMapa(ruta);
        if (!datosMapa) {
            textoMapa.textContent = "No es posible conseguir esos datos para mostrar esta ruta en el mapa.";
            return;
        }

        const puntosVisibles = [...datosMapa.puntosRecorrido, ...datosMapa.puntosInteres];
        const puntoInicio = datosMapa.puntosRecorrido[0];
        panelMapa.hidden = false;
        const mapaActual = crearMapa([
            puntoInicio.latitud,
            puntoInicio.longitud
        ]);
        if (!mapaActual) return;

        solicitudRuta?.abort();
        const solicitudActual = new AbortController();
        solicitudRuta = solicitudActual;
        trazoRuta?.remove();
        trazoRuta = null;
        capaMarcadoresRuta ??= L.layerGroup().addTo(mapaActual);
        capaMarcadoresRuta.clearLayers();
        encabezadoMapa.textContent = `Ruta: ${ruta.origen} → ${ruta.destino}`;
        textoMapa.textContent = "Cargando información del trazado y sus puntos de interés.";
        renderizarPuntosMapa(puntosVisibles);
        agregarMarcadoresRuta(puntosVisibles);

        requestAnimationFrame(() => mapaActual.invalidateSize());

        const reduceMovimiento = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        panelMapa.scrollIntoView({
            behavior: reduceMovimiento ? "auto" : "smooth",
            block: "start"
        });

        if (ruta.transporte.trim().toLocaleLowerCase("es").includes("pie")) {
            const limites: Leaflet.LatLngTuple[] = puntosVisibles.map(p => [p.latitud, p.longitud]);
            mapaActual.fitBounds(limites, { padding: [24, 24], maxZoom: 12 });
            textoMapa.textContent = "Se muestran puntos de referencia. No disponemos de un trazado peatonal verificado; consulta senderos habilitados y condiciones locales antes de caminar.";
            return;
        }

        try {
            const geometria = await calcularGeometriaRuta(
                datosMapa.puntosRecorrido,
                solicitudActual.signal
            );
            if (solicitudRuta !== solicitudActual) return;

            dibujarLineaRuta(geometria.coordenadas, puntosVisibles);
            const kilometros = (geometria.distanciaMetros / 1000).toFixed(1);
            const minutos = Math.round(geometria.duracionSegundos / 60);
            const duracion = minutos >= 60
                ? `${Math.floor(minutos / 60)} h ${minutos % 60} min`
                : `${minutos} min`;
            textoMapa.textContent =
                `Recorrido vial estimado: ${kilometros} km, ${duracion}. `
                + "El tiempo se estima en vehículo; es referencial y no confirma buses, horarios, paradas ni accesibilidad peatonal.";
        } catch (error) {
            if (solicitudRuta !== solicitudActual || solicitudActual.signal.aborted) return;

            limpiarLineaRuta();
            textoMapa.textContent =
                "No es posible conseguir esos datos para mostrar el trazado ahora. Los puntos de inicio, destino e interés siguen visibles.";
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

            const destinoMapa = nombresDestinoMapa[ruta.destino] ?? ruta.localidad;
            const paradaIntermedia = origen.value === "Temuco"
                ? paradasDesdeTemuco[ruta.destino]
                : undefined;
            const rutaMapa: Ruta = {
                id: ruta.id,
                createdAt: "",
                nombre: ruta.nombre,
                origen: origen.value,
                destino: destinoMapa,
                duracion: "",
                transporte: ruta.transporte === "pie" ? "A pie" : "Transporte vehicular",
                itinerario: [
                    `Salida desde ${origen.value}`,
                    ...(paradaIntermedia ? [`Parada referencial en ${paradaIntermedia}`] : []),
                    `Llegada a ${destinoMapa}`
                ].join("; ")
            };
            const botonMapa = origen.value && obtenerDatosRutaMapa(rutaMapa)
                ? document.createElement("button")
                : null;
            if (botonMapa) {
                botonMapa.type = "button";
                botonMapa.className = "btn btn-outline-success mt-2";
                botonMapa.textContent = "Ver recorrido en el mapa";
                botonMapa.addEventListener("click", () => {
                    window.dispatchEvent(
                        new CustomEvent(EVENTO_MOSTRAR_RUTA_EN_MAPA, { detail: rutaMapa })
                    );
                });
            }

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

            if (botonMapa) tarjeta.appendChild(botonMapa);

            lista.append(tarjeta);
        });
    }

    // Ejecuta la búsqueda de rutas.
        function buscar(): void {
        solicitudRuta?.abort();
        solicitudRuta = null;
        limpiarRutaDelMapa();
        listaPuntos.replaceChildren();
        panelMapa.hidden = true;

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

        filtrarRutasPublicadas(
            origen.value,
            localidad,
            soloFavoritos?.checked ?? false
        );

        panelPreferencias.hidden = false;
        panelPropuestas.hidden = false;
        panelPublicadas.hidden = false;

        mensaje.textContent =
            `${resultados.length} propuestas para ${numeroPersonas === 1 ? "1 persona" : `${numeroPersonas} personas`}. Origen: ${origen.value}. Fecha: ${fecha.value}. No confirma cupos ni servicios.`;

        mensaje.focus();
        const reducirMovimiento = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        const resultadosVisibles = resultados.length > 0
            ? panelPropuestas
            : panelPublicadas;
        resultadosVisibles.scrollIntoView({
            behavior: reducirMovimiento ? "auto" : "smooth",
            block: "start"
        });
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

    const fechaPrecargada = parametros.get("fecha-viaje");
    if (
        fechaPrecargada
        && /^\d{4}-\d{2}-\d{2}$/.test(fechaPrecargada)
        && !Number.isNaN(Date.parse(`${fechaPrecargada}T00:00:00`))
    ) {
        fecha.value = fechaPrecargada;
    }

    const modalidadPrecargada = parametros.get("modalidad");
    if (modalidadPrecargada && ["guiada", "autoguiada"].includes(modalidadPrecargada)) {
        modalidad.value = modalidadPrecargada;
    }

    const transportePrecargado = parametros.get("transporte");
    if (transportePrecargado && ["vehicular", "pie"].includes(transportePrecargado)) {
        transporte.value = transportePrecargado;
    }

    const personasPrecargadas = Number.parseInt(parametros.get("personas") ?? "", 10);
    if (Number.isInteger(personasPrecargadas)) {
        actualizarPersonas(personasPrecargadas);
    }

    // Conserva disponibles las rutas mientras el usuario decide sus filtros.
    renderizar(propuestas);
    panelPreferencias.hidden = false;
    panelPropuestas.hidden = false;
    panelPublicadas.hidden = false;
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
            solicitudRuta?.abort();
            solicitudRuta = null;
            limpiarRutaDelMapa();
            listaPuntos.replaceChildren();
            panelPreferencias.hidden = false;
            panelPropuestas.hidden = false;
            panelPublicadas.hidden = false;
            panelMapa.hidden = true;
            renderizar(propuestas);
            filtrarRutasPublicadas("", "");
            actualizarPersonas(1);
            if (panelPersonasUI) panelPersonasUI.hidden = true;
            botonPersonasUI?.setAttribute("aria-expanded", "false");

            mensaje.textContent =
                "Filtros limpiados. Las rutas disponibles siguen visibles debajo del formulario.";
        });
    });

    // Si el navegador llegó aquí tras un envío GET normal, recupera los valores
    // y muestra resultados en vez de dejar el formulario aparentemente inactivo.
    if (origen.value && destino.value && fecha.value && form.checkValidity()) {
        buscar();
    }
}
