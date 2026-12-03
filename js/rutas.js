import { guardarRegistros } from "./almacenamiento.js";
import { API_RUTAS_BASE_URL, obtener } from "./api.js";
import { duracionEnMinutos, formatearDuracion } from "./duracion.js";
import { ordenarRutas, filtrarCatalogoRegistrado, normalizarTexto } from "./rutas-utils.js";
import { crearBotonFavorito, esFavorito } from "./favoritos.js";
const listaRutas = document.querySelector("#lista-rutas-publicadas");
const panelItinerario = document.querySelector("#panel-itinerario");
const detalleItinerario = document.querySelector("#detalle-itinerario");
const cerrarItinerario = document.querySelector("#cerrar-itinerario");
const anunciosRuta = document.querySelector("#anuncios");
const filtroOrigen = document.querySelector("#filtro-origen");
const filtroDestino = document.querySelector("#filtro-destino");
const filtroTransporte = document.querySelector("#filtro-transporte");
const ordenRutas = document.querySelector("#orden-rutas");
const soloFavoritos = document.querySelector("#solo-favoritos");
const estadoResultados = document.querySelector("#resultado-ruta");
const estadoDatos = document.querySelector("#origen-datos-rutas");
const parametros = new URLSearchParams(window.location.search);
const aliasDestinos = { pucon: "Pucón", conguillio: "Conguillío", villarrica: "Villarrica", malalcahuello: "Malalcahuello", nahuelbuta: "Nahuelbuta", budi: "Lago Budi", "lican-ray": "Licán Ray" };
let ultimoBotonDetalle = null;
let rutasDisponibles = [];
let cargandoPublicadas = true;
let errorPublicadas = "";
let filtrosPublicados = {
    origen: parametros.get("origen") ?? "",
    destino: aliasDestinos[parametros.get("destino") ?? ""] ?? parametros.get("destino") ?? "",
    transporte: "", soloFavoritos: false
};
function esRuta(dato) {
    if (typeof dato !== "object" || dato === null)
        return false;
    const ruta = dato;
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
function mostrarEstado(mensaje) {
    if (!listaRutas)
        return;
    const elemento = document.createElement("li");
    elemento.className = "col-12 ecoruta-estado-rutas";
    elemento.textContent = mensaje;
    elemento.setAttribute("role", mensaje.startsWith("No es posible") ? "alert" : "status");
    listaRutas.replaceChildren(elemento);
    listaRutas.setAttribute("aria-busy", String(cargandoPublicadas));
}
function agregarTexto(contenedor, etiqueta, texto) {
    const parrafo = document.createElement("p");
    parrafo.textContent = `${etiqueta}: ${texto}`;
    contenedor.appendChild(parrafo);
}
function textoDuracion(ruta) {
    const minutos = duracionEnMinutos(ruta);
    if (!Number.isFinite(minutos)) {
        return ruta.duracion || "Duración no indicada";
    }
    const aproximada = ruta.duracion.toLocaleLowerCase("es-CL").includes("aprox");
    return `${formatearDuracion(minutos)}${aproximada ? " aprox." : ""}`;
}
function mostrarItinerario(ruta) {
    if (!panelItinerario || !detalleItinerario)
        return;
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
    mostrarMapa(ruta.destino);
    document.querySelector("#titulo-itinerario")?.focus();
}
function mostrarRutas(rutas) {
    if (!listaRutas)
        return;
    listaRutas.setAttribute("aria-busy", "false");
    if (estadoResultados)
        estadoResultados.textContent = `${rutas.length} de ${rutasDisponibles.length} rutas registradas${filtrosPublicados.soloFavoritos ? " · Solo favoritos" : ""}.`;
    if (rutas.length === 0) {
        mostrarEstado(filtrosPublicados.soloFavoritos
            ? "No tienes rutas favoritas que coincidan con la búsqueda."
            : "No hay rutas registradas que coincidan con estos filtros. Prueba otra opción o limpia los filtros.");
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
        const botonFavorito = crearBotonFavorito("ruta", ruta.id);
        cuerpo.append(titulo, resumen, botonDetalle, botonFavorito);
        contenido.appendChild(cuerpo);
        tarjeta.appendChild(contenido);
        return tarjeta;
    });
    listaRutas.replaceChildren(...tarjetas);
}
function aplicarFiltrosPublicados() {
    const resultados = ordenarRutas(filtrarCatalogoRegistrado(rutasDisponibles, filtrosPublicados.origen, filtrosPublicados.destino, filtrosPublicados.transporte), ordenRutas?.value ?? "registro");
    if (filtrosPublicados.soloFavoritos) {
        return resultados.filter(ruta => esFavorito("ruta", ruta.id));
    }
    return resultados;
}
async function cargarRutas() {
    if (!listaRutas)
        return;
    mostrarEstado("Cargando información");
    try {
        const datos = await obtener(`${API_RUTAS_BASE_URL}/rutas`);
        if (!Array.isArray(datos) || !datos.every(esRuta)) {
            throw new Error("La respuesta no contiene una lista válida de rutas.");
        }
        try {
            await guardarRegistros("rutas", datos);
        }
        catch (errorAlmacenamiento) {
            console.warn("No se pudieron guardar las rutas localmente.", errorAlmacenamiento);
        }
        rutasDisponibles = datos;
        llenarFiltros();
        if (estadoDatos)
            estadoDatos.textContent = "";
        cargandoPublicadas = false;
        mostrarRutas(aplicarFiltrosPublicados());
    }
    catch (error) {
        try {
            const respuestaRespaldo = await fetch(new URL("../datos/rutas-respaldo.json", import.meta.url));
            if (!respuestaRespaldo.ok) {
                throw new Error(`Error HTTP ${respuestaRespaldo.status} al cargar el respaldo.`);
            }
            const datosRespaldo = await respuestaRespaldo.json();
            if (!Array.isArray(datosRespaldo) || !datosRespaldo.every(esRuta)) {
                throw new Error("El respaldo local contiene datos inválidos.");
            }
            rutasDisponibles = datosRespaldo;
            llenarFiltros();
            if (estadoDatos)
                estadoDatos.textContent = "El servicio principal no está disponible. Se muestran registros del respaldo local.";
            cargandoPublicadas = false;
            errorPublicadas = "";
            mostrarRutas(aplicarFiltrosPublicados());
            if (anunciosRuta) {
                anunciosRuta.textContent = "Estamos mostrando rutas de respaldo porque el servicio principal no está disponible.";
            }
        }
        catch (errorRespaldo) {
            const detalle = errorRespaldo instanceof Error ? errorRespaldo.message : "Error inesperado.";
            cargandoPublicadas = false;
            errorPublicadas = `No es posible conseguir esos datos. No se pudieron cargar las rutas desde el servidor, el almacenamiento local ni el respaldo. ${detalle}`;
            mostrarEstado(errorPublicadas);
        }
    }
}
// Reutiliza el filtro de origen/destino de integración desde el formulario ampliado.
export function filtrarRutasPublicadas(origen, destino, soloFavoritos = false) {
    filtrosPublicados = {
        origen,
        destino,
        soloFavoritos,
        transporte: filtrosPublicados.transporte
    };
    if (panelItinerario) {
        panelItinerario.hidden = true;
    }
    if (cargandoPublicadas) {
        mostrarEstado("Cargando rutas...");
    }
    else if (errorPublicadas) {
        mostrarEstado(errorPublicadas);
    }
    else {
        mostrarRutas(aplicarFiltrosPublicados());
    }
    if (anunciosRuta) {
        anunciosRuta.textContent =
            "Se actualizaron los filtros de rutas registradas.";
    }
}
cerrarItinerario?.addEventListener("click", () => {
    if (panelItinerario)
        panelItinerario.hidden = true;
    if (ultimoBotonDetalle?.isConnected)
        ultimoBotonDetalle.focus();
});
window.addEventListener("favoritos-actualizados", () => {
    if (filtrosPublicados.soloFavoritos &&
        !cargandoPublicadas &&
        !errorPublicadas) {
        mostrarRutas(aplicarFiltrosPublicados());
        if (panelItinerario) {
            panelItinerario.hidden = true;
        }
    }
});
function llenarSelect(select, valores, etiqueta, seleccionado) {
    if (!select)
        return;
    const unicos = [...new Set(valores)].sort((a, b) => a.localeCompare(b, "es"));
    select.replaceChildren(new Option(etiqueta, ""));
    unicos.forEach(valor => select.add(new Option(valor, valor)));
    const coincidente = unicos.find(valor => normalizarTexto(valor) === normalizarTexto(seleccionado));
    if (seleccionado && !coincidente)
        select.add(new Option(`${seleccionado} (sin rutas registradas)`, seleccionado));
    select.value = coincidente ?? seleccionado;
}
function llenarFiltros() {
    llenarSelect(filtroOrigen, rutasDisponibles.map(r => r.origen), "Todos los orígenes", filtrosPublicados.origen);
    llenarSelect(filtroDestino, rutasDisponibles.map(r => r.destino), "Todos los destinos", filtrosPublicados.destino);
    llenarSelect(filtroTransporte, rutasDisponibles.map(r => r.transporte), "Todos los medios", filtrosPublicados.transporte);
}
function cambiarFiltros() {
    filtrosPublicados.transporte = filtroTransporte?.value ?? "";
    filtrarRutasPublicadas(filtroOrigen?.value ?? "", filtroDestino?.value ?? "", soloFavoritos?.checked ?? false);
}
[filtroOrigen, filtroDestino, filtroTransporte, soloFavoritos, ordenRutas].forEach(control => control?.addEventListener("change", cambiarFiltros));
document.querySelector("#limpiar-filtros-rutas")?.addEventListener("click", () => {
    if (filtroOrigen)
        filtroOrigen.value = "";
    if (filtroDestino)
        filtroDestino.value = "";
    if (filtroTransporte)
        filtroTransporte.value = "";
    if (soloFavoritos)
        soloFavoritos.checked = false;
    if (ordenRutas)
        ordenRutas.value = "registro";
    const buscador = document.querySelector("#buscar");
    if (buscador) {
        buscador.value = "";
        buscador.dispatchEvent(new Event("input", { bubbles: true }));
    }
    cambiarFiltros();
});
window.addEventListener("storage", evento => {
    if (evento.key === "ecoruta:favoritos" || evento.key === null) {
        if (!cargandoPublicadas && !errorPublicadas)
            mostrarRutas(aplicarFiltrosPublicados());
    }
});
void cargarRutas();
// Coordenadas referenciales de los destinos.
const ubicacionesDestinos = {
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
const panelMapa = document.querySelector("#seccion-mapa");
const textoMapa = document.querySelector("#descripcion-mapa");
const elementoMapa = document.querySelector("#mapa-rutas");
let mapa = null;
let marcadorDestino = null;
function mostrarMapa(destinoSeleccionado) {
    if (!panelMapa || !textoMapa || !elementoMapa)
        return;
    const ubicacion = Object.entries(ubicacionesDestinos).find(([clave, valor]) => normalizarTexto(valor.nombre) === normalizarTexto(destinoSeleccionado) || normalizarTexto(clave) === normalizarTexto(destinoSeleccionado) || normalizarTexto(destinoSeleccionado).includes(normalizarTexto(clave)))?.[1];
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
    const coordenadas = [
        ubicacion.latitud,
        ubicacion.longitud
    ];
    if (!mapa) {
        mapa = L.map(elementoMapa).setView(coordenadas, 11);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        }).addTo(mapa);
        marcadorDestino = L.marker(coordenadas).addTo(mapa);
    }
    else {
        mapa.setView(coordenadas, 11);
        marcadorDestino?.setLatLng(coordenadas);
    }
    marcadorDestino?.bindPopup(`<strong>${ubicacion.nombre}</strong><br>Ubicación referencial`);
    requestAnimationFrame(() => {
        mapa?.invalidateSize();
    });
}
