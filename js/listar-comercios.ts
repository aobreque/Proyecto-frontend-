import type { Comercio } from "./types.js";
import { obtener } from "./api.js";
import { guardarRegistros, obtenerRegistros } from "./almacenamiento.js";
import { crearBotonFavorito,esFavorito} from "./favoritos.js";

const listaComercios = document.querySelector<HTMLElement>("#lista-comercios");
const soloFavoritosComercios =
    document.querySelector<HTMLInputElement>(
        "#solo-favoritos-comercios"
    );

let comerciosDisponibles: Comercio[] = [];
let comerciosCargados = false;
let usandoRespaldoLocal = false;

type TipoEstado = "info" | "secondary" | "danger";

function mostrarEstado(texto: string, tipo: TipoEstado): void {
    if (!listaComercios) return;

    const estado = document.createElement("p");
    estado.className = `col-12 alert alert-${tipo} mb-0`;
    estado.textContent = texto;
    estado.setAttribute("role", tipo === "danger" ? "alert" : "status");
    listaComercios.replaceChildren(estado);
}


function esComercio(dato: unknown): dato is Comercio {
    if (typeof dato !== "object" || dato === null) return false;

    const comercio = dato as Record<string, unknown>;

    const camposValidos = [
        "id",
        "nombre",
        "descripcion",
        "ciudad",
        "direccion",
        "contacto"
    ].every((campo) => typeof comercio[campo] === "string");

    const imagenValida =
        comercio.imagen === undefined ||
        typeof comercio.imagen === "string";

    return camposValidos && imagenValida;
}


function crearTarjeta(comercio: Comercio): HTMLElement {
    const articulo = document.createElement("article");
    articulo.className = "emprendimiento card h-100";

    // El formulario no solicita fotografías: no atribuir imágenes ajenas a un negocio.

    const imagen = document.createElement("div");
    imagen.className = "comercio-sin-foto card-img-top";

    if (comercio.imagen && comercio.imagen.trim() !== "") {
        const fotografia = document.createElement("img");
        fotografia.src = comercio.imagen;
        fotografia.alt = `Fotografía de ${comercio.nombre}`;
        fotografia.className = "comercio-fotografia";

        fotografia.addEventListener("error", () => {
            imagen.replaceChildren();
            const aviso = document.createElement("p");
            aviso.textContent = "No se pudo cargar la fotografía";
            imagen.append(aviso);
        });

        imagen.append(fotografia);
    } else {
        const inicial = document.createElement("span");
        inicial.textContent = (comercio.nombre?.trim().charAt(0) || "E").toLocaleUpperCase("es");
        inicial.setAttribute("aria-hidden", "true");

        const aviso = document.createElement("p");
        aviso.textContent = "Sin fotografía del emprendimiento";

        imagen.append(inicial, aviso);
    }


    const nombre = document.createElement("h2");
    nombre.className = "card-title h5 emprendimiento__nombre";
    nombre.textContent = comercio.nombre || "Sin nombre";

    const ciudad = document.createElement("p");
    ciudad.className = "card-subtitle emprendimiento__ciudad";
    ciudad.textContent = comercio.ciudad || "Ciudad no indicada";

    const informacion = document.createElement("div");
    informacion.className = "card-body emprendimiento__info d-flex flex-column";

    const descripcion = document.createElement("p");
    descripcion.className = "card-text";
    descripcion.textContent = comercio.descripcion || "Sin descripción";
    const direccion = document.createElement("p");
    direccion.className = "card-text";
    direccion.textContent = `Dirección: ${comercio.direccion || "No indicada"}`;
    const contacto = document.createElement("p");
    contacto.className = "card-text";
    contacto.textContent = `Contacto: ${comercio.contacto || "No indicado"}`;

    informacion.append(nombre, ciudad, descripcion, direccion, contacto);

    const enlaceContacto = crearEnlaceContacto(comercio.contacto);
    if (enlaceContacto) informacion.append(enlaceContacto);

    const botonFavorito = crearBotonFavorito(
       "comercio",
        comercio.id
    );

    informacion.append(botonFavorito);

    articulo.append(imagen, informacion);
    return articulo;
}

// Crea la acción de correo solo cuando el contacto tiene un formato básico válido.
function crearEnlaceContacto(contacto: string): HTMLAnchorElement | null {
    const correo = contacto.trim();
    const partes = correo.split("@");
    if (partes.length !== 2 || !partes[0] || !partes[1] || /\s/.test(correo)) return null;

    const enlace = document.createElement("a");
    enlace.className = "btn btn-outline-ecoruta mt-auto align-self-start";
    enlace.href = `mailto:${encodeURIComponent(partes[0])}@${encodeURIComponent(partes[1])}`;
    enlace.textContent = "Enviar correo";
    enlace.setAttribute("aria-label", `Enviar correo a ${correo}`);
    return enlace;
}
function esComercioPublicado(comercio: Comercio): boolean {
    // Los registros anteriores al flujo de moderación ya eran públicos.
    // Solo se ocultan los nuevos pendientes, rechazados o locales sin sincronizar.
    return comercio.estado === "aprobado" &&
        !comercio.id.startsWith("local-");
}

function mostrarComercios(): void {
    if (!listaComercios || !comerciosCargados) return;

    const resultados = soloFavoritosComercios?.checked
        ? comerciosDisponibles.filter(comercio =>
            esFavorito("comercio", comercio.id)
        )
        : comerciosDisponibles;

    const elementos: HTMLElement[] = [];

    if (usandoRespaldoLocal) {
        const aviso = document.createElement("p");

        aviso.className =
            "col-12 alert alert-warning mb-0";

        aviso.textContent =
            "Mostrando comercios guardados localmente porque el servicio principal no está disponible.";

        aviso.setAttribute("role", "status");

        elementos.push(aviso);
    }

    if (resultados.length === 0) {
        const estado = document.createElement("p");

        estado.className =
            "col-12 alert alert-secondary mb-0";

        estado.setAttribute("role", "status");

        estado.textContent = soloFavoritosComercios?.checked
            ? "No tienes comercios favoritos disponibles."
            : "Todavía no hay comercios aprobados disponibles.";

        elementos.push(estado);
    } else {
        elementos.push(...resultados.map(crearTarjeta));
    }

    listaComercios.replaceChildren(...elementos);
}
async function cargarComercios(): Promise<void> {
    if (!listaComercios) return;
    mostrarEstado("Cargando información", "info");

    try {
        const datos = await obtener<unknown>(new URL("../datos/comercios-publicos.json", import.meta.url).href);
        if (!Array.isArray(datos) || !datos.every(esComercio)) {
            throw new Error("La respuesta no contiene una lista válida de comercios.");
        }

        try {
            await guardarRegistros("comercios", datos.filter(esComercioPublicado));
        } catch (errorAlmacenamiento: unknown) {
            console.warn("No se pudieron guardar los comercios localmente.", errorAlmacenamiento);
        }

        comerciosDisponibles = datos.filter(esComercioPublicado);
        comerciosCargados = true;
        usandoRespaldoLocal = false;

        mostrarComercios();
    } catch (error: unknown) {
        console.warn("No está disponible el servicio de comercios. Intentando recuperar datos locales.", error);

        try {
            const comerciosLocales = await obtenerRegistros("comercios");
            if (
                comerciosLocales.length > 0 &&
                comerciosLocales.every(esComercio)
            ) {
                comerciosDisponibles =
                   comerciosLocales.filter(esComercioPublicado);
                comerciosCargados = true;
                usandoRespaldoLocal = true;

                mostrarComercios();
                return;
            }

            mostrarEstado("No es posible conseguir esos datos. No hay comercios disponibles en el servidor ni guardados localmente.", "danger");
        } catch (errorLocal: unknown) {
            const detalle = errorLocal instanceof Error ? errorLocal.message : "Error inesperado.";
            mostrarEstado(`No es posible conseguir esos datos. No se pudieron recuperar los comercios locales. ${detalle}`, "danger");
        }
    }
}
soloFavoritosComercios?.addEventListener("change", () => {
    mostrarComercios();
});

window.addEventListener("favoritos-actualizados", () => {
    if (soloFavoritosComercios?.checked) {
        mostrarComercios();
    }
});
void cargarComercios();
