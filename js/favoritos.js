import { leerLocal, guardarLocal } from "./storage.js";
function esLista(dato) {
    return Array.isArray(dato)
        && dato.every(item => typeof item === "string");
}
export function obtenerFavoritos() {
    return leerLocal("favoritos", [], esLista);
}
export function esFavorito(tipo, id) {
    return obtenerFavoritos().includes(`${tipo}:${id}`);
}
export function alternarFavorito(tipo, id) {
    const clave = `${tipo}:${id}`;
    const favoritos = new Set(obtenerFavoritos());
    if (favoritos.has(clave)) {
        favoritos.delete(clave);
    }
    else {
        favoritos.add(clave);
    }
    if (!guardarLocal("favoritos", [...favoritos])) {
        throw new Error("No se pudo guardar el favorito.");
    }
    const guardado = favoritos.has(clave);
    window.dispatchEvent(new CustomEvent("favoritos-actualizados", {
        detail: { tipo, id, guardado }
    }));
    return guardado;
}
export function crearBotonFavorito(tipo, id, clase = "btn btn-outline-success mt-2") {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = clase;
    function actualizar() {
        const guardado = esFavorito(tipo, id);
        boton.textContent = guardado
            ? "♥ Quitar de favoritos"
            : "♡ Guardar en favoritos";
        boton.setAttribute("aria-pressed", String(guardado));
    }
    boton.addEventListener("click", () => {
        try {
            alternarFavorito(tipo, id);
            actualizar();
        }
        catch {
            window.alert("No se pudo actualizar el favorito.");
        }
    });
    actualizar();
    return boton;
}
