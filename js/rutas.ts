import type { Ruta } from "./types.js";
import { guardarRegistros, obtenerRegistros } from "./almacenamiento.js";
import { API_RUTAS_BASE_URL, obtener } from "./api.js";
import { duracionEnMinutos, formatearDuracion } from "./duracion.js";
import { ordenarRutas, filtrarCatalogoRegistrado, normalizarTexto } from "./rutas-utils.js";
import { crearBotonFavorito, esFavorito } from "./favoritos.js";
import { EVENTO_MOSTRAR_RUTA_EN_MAPA, obtenerDatosRutaMapa } from "./rutas-mapa.js";

const listaRutas = document.querySelector<HTMLUListElement>("#lista-rutas-publicadas");
const panelItinerario = document.querySelector<HTMLElement>("#panel-itinerario");
const detalleItinerario = document.querySelector<HTMLElement>("#detalle-itinerario");
const cerrarItinerario = document.querySelector<HTMLButtonElement>("#cerrar-itinerario");
const anunciosRuta = document.querySelector<HTMLElement>("#anuncios");

const filtroOrigen = document.querySelector<HTMLSelectElement>("#filtro-origen");
const filtroDestino = document.querySelector<HTMLSelectElement>("#filtro-destino");
const filtroTransporte = document.querySelector<HTMLSelectElement>("#filtro-transporte");
const ordenRutas = document.querySelector<HTMLSelectElement>("#orden-rutas");
const soloFavoritos = document.querySelector<HTMLInputElement>("#solo-favoritos-publicadas");
const estadoResultados = document.querySelector<HTMLElement>("#resultado-rutas-publicadas");
const estadoDatos = document.querySelector<HTMLElement>("#origen-datos-rutas");
const parametros = new URLSearchParams(window.location.search);
const aliasDestinos: Record<string, string> = {pucon:"Pucón",conguillio:"Conguillío",villarrica:"Villarrica",malalcahuello:"Malalcahuello",nahuelbuta:"Nahuelbuta",budi:"Lago Budi","lican-ray":"Licán Ray"};
let ultimoBotonDetalle: HTMLButtonElement | null = null;

let rutasDisponibles: Ruta[] = [];
let cargandoPublicadas = true;
let errorPublicadas = "";
let filtrosFormulario = { origen: "", destino: "", soloFavoritos: false };
let filtrosCatalogo = {
    origen: parametros.get("origen") ?? "",
    destino: aliasDestinos[parametros.get("destino") ?? ""] ?? parametros.get("destino") ?? "",
    transporte: "", soloFavoritos: false
};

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
    listaRutas.setAttribute("aria-busy", String(cargandoPublicadas));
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
    document.querySelector<HTMLElement>("#titulo-itinerario")?.focus();
}

function mostrarRutas(rutas: readonly Ruta[]): void {
    if (!listaRutas) return;

      listaRutas.setAttribute("aria-busy", "false");
    if (estadoResultados) estadoResultados.textContent = `${rutas.length} de ${rutasDisponibles.length} rutas registradas${(filtrosCatalogo.soloFavoritos || filtrosFormulario.soloFavoritos) ? " · Solo favoritos" : ""}.`;
    if (rutas.length === 0) {
        mostrarEstado(
            (filtrosCatalogo.soloFavoritos || filtrosFormulario.soloFavoritos)
                ? "No tienes rutas favoritas que coincidan con la búsqueda."
                : "No hay rutas registradas que coincidan con estos filtros. Prueba otra opción o limpia los filtros."
        );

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
        botonDetalle.addEventListener("click", () => { ultimoBotonDetalle = botonDetalle; mostrarItinerario(ruta); });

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
function aplicarFiltrosPublicados(): Ruta[] {
    const rutasPlanificadas = filtrarCatalogoRegistrado(
        rutasDisponibles, filtrosFormulario.origen, filtrosFormulario.destino, ""
    );
    const resultados = ordenarRutas(filtrarCatalogoRegistrado(
        rutasPlanificadas, filtrosCatalogo.origen, filtrosCatalogo.destino, filtrosCatalogo.transporte
    ), ordenRutas?.value ?? "registro");

    if (filtrosCatalogo.soloFavoritos || filtrosFormulario.soloFavoritos) {
        return resultados.filter(ruta =>
            esFavorito("ruta", ruta.id)
        );
    }

    return resultados;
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
        llenarFiltros();
        if (estadoDatos) estadoDatos.textContent = "";
        cargandoPublicadas = false;
        mostrarRutas(aplicarFiltrosPublicados());
    } catch (error: unknown) {
        const detalleServidor = error instanceof Error ? error.message : "Error inesperado al consultar el servidor.";
        let detalleLocal = "";

        try {
            const datosLocales = await obtenerRegistros<unknown>("rutas");
            if (datosLocales.length > 0 && datosLocales.every(esRuta)) {
                rutasDisponibles = datosLocales;
                llenarFiltros();
                if (estadoDatos) estadoDatos.textContent = "El servicio principal no está disponible. Se muestran rutas guardadas localmente.";
                cargandoPublicadas = false;
                errorPublicadas = "";
                mostrarRutas(aplicarFiltrosPublicados());
                if (anunciosRuta) {
                    anunciosRuta.textContent = "Estamos mostrando rutas guardadas localmente porque el servicio principal no está disponible.";
                }
                return;
            }
        } catch (errorLocal: unknown) {
            detalleLocal = errorLocal instanceof Error ? errorLocal.message : "No se pudieron consultar las rutas guardadas localmente.";
            console.warn("No se pudieron consultar las rutas guardadas localmente.", errorLocal);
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
            llenarFiltros();
            if (estadoDatos) estadoDatos.textContent = "El servicio principal no está disponible. Se muestran registros del respaldo local.";
            cargandoPublicadas = false;
            errorPublicadas = "";
            mostrarRutas(aplicarFiltrosPublicados());
            if (anunciosRuta) {
                anunciosRuta.textContent = "Estamos mostrando rutas de respaldo porque el servicio principal no está disponible.";
            }
        } catch (errorRespaldo: unknown) {
            const detalleRespaldo = errorRespaldo instanceof Error ? errorRespaldo.message : "No se pudo cargar el respaldo local.";
            const detalle = [detalleServidor, detalleLocal, detalleRespaldo].filter(Boolean).join(" ");
            cargandoPublicadas = false;
            errorPublicadas = `No es posible conseguir esos datos. No se pudieron cargar las rutas desde el servidor, el almacenamiento local ni el respaldo. ${detalle}`;
            mostrarEstado(errorPublicadas);
        }
    }
}

// Reutiliza el filtro de origen/destino de integración desde el formulario ampliado.
export function filtrarRutasPublicadas(origen: string, destino: string, soloFavoritos = false): void {
    filtrosFormulario = { origen, destino, soloFavoritos };

    if (panelItinerario) {
        panelItinerario.hidden = true;
    }

    if (cargandoPublicadas) {
        mostrarEstado("Cargando rutas...");
    } else if (errorPublicadas) {
        mostrarEstado(errorPublicadas);
    } else {
        mostrarRutas(aplicarFiltrosPublicados());
    }

    if (anunciosRuta) {
        anunciosRuta.textContent =
            "Se actualizaron los filtros de rutas registradas.";
    }
}

cerrarItinerario?.addEventListener("click", () => {
    if (panelItinerario) panelItinerario.hidden = true;
    if (ultimoBotonDetalle?.isConnected) ultimoBotonDetalle.focus();
});
window.addEventListener("favoritos-actualizados", () => {
    if (
        (filtrosCatalogo.soloFavoritos || filtrosFormulario.soloFavoritos) &&
        !cargandoPublicadas &&
        !errorPublicadas
    ) {
        mostrarRutas(aplicarFiltrosPublicados());

        if (panelItinerario) {
            panelItinerario.hidden = true;
        }
    }
});
function llenarSelect(select: HTMLSelectElement | null, valores: string[], etiqueta: string, seleccionado: string): void {
    if (!select) return;
    const unicos = [...new Set(valores)].sort((a,b) => a.localeCompare(b,"es"));
    select.replaceChildren(new Option(etiqueta, ""));
    unicos.forEach(valor => select.add(new Option(valor, valor)));
    const coincidente = unicos.find(valor => normalizarTexto(valor) === normalizarTexto(seleccionado));
    if (seleccionado && !coincidente) select.add(new Option(`${seleccionado} (sin rutas registradas)`, seleccionado));
    select.value = coincidente ?? seleccionado;
}
function llenarFiltros(): void {
    llenarSelect(filtroOrigen, rutasDisponibles.map(r=>r.origen), "Todos los orígenes", filtrosCatalogo.origen);
    llenarSelect(filtroDestino, rutasDisponibles.map(r=>r.destino), "Todos los destinos", filtrosCatalogo.destino);
    llenarSelect(filtroTransporte, rutasDisponibles.map(r=>r.transporte), "Todos los medios", filtrosCatalogo.transporte);
}
function cambiarFiltrosCatalogo(): void {
    filtrosCatalogo.origen = filtroOrigen?.value ?? "";
    filtrosCatalogo.destino = filtroDestino?.value ?? "";
    filtrosCatalogo.transporte = filtroTransporte?.value ?? "";
    filtrosCatalogo.soloFavoritos = soloFavoritos?.checked ?? false;
    if (cargandoPublicadas) mostrarEstado("Cargando información");
    else if (errorPublicadas) mostrarEstado(errorPublicadas);
    else mostrarRutas(aplicarFiltrosPublicados());
}
[filtroOrigen, filtroDestino, filtroTransporte, soloFavoritos, ordenRutas].forEach(control => control?.addEventListener("change", cambiarFiltrosCatalogo));
document.querySelector("#limpiar-filtros-rutas")?.addEventListener("click", () => {
    if (filtroOrigen) filtroOrigen.value = "";
    if (filtroDestino) filtroDestino.value = "";
    if (filtroTransporte) filtroTransporte.value = "";
    if (soloFavoritos) soloFavoritos.checked = false;
    if (ordenRutas) ordenRutas.value = "registro";
    const buscador = document.querySelector<HTMLInputElement>("#buscar");
    if (buscador) { buscador.value = ""; buscador.dispatchEvent(new Event("input", {bubbles:true})); }
    cambiarFiltrosCatalogo();
});
window.addEventListener("storage", evento => {
    if (evento.key === "ecoruta:favoritos" || evento.key === null) {
        if (!cargandoPublicadas && !errorPublicadas) mostrarRutas(aplicarFiltrosPublicados());
    }
});
void cargarRutas();
