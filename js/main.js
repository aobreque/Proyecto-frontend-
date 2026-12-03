// Controles de accesibilidad compartidos por las páginas del sitio.
import { sincronizarPendientes } from "./sincronizacion.js";
const botonModoOscuro = document.querySelector("#btn-modo-oscuro");
const botonLetraMas = document.querySelector("#btn-letra-mas");
const botonLetraMenos = document.querySelector("#btn-letra-menos");
const botonReducirMovimiento = document.querySelector("#btn-reducir-movimiento");
const anuncios = document.querySelector("#anuncios");
// Recupera y aplica el modo oscuro guardado en este navegador.
const modoOscuroActivo = localStorage.getItem("modoOscuro") === "true";
document.body.classList.toggle("modo-oscuro", modoOscuroActivo);
function actualizarBotonModoOscuro(activado) {
    if (!botonModoOscuro)
        return;
    botonModoOscuro.setAttribute("aria-pressed", String(activado));
    botonModoOscuro.textContent = activado ? "☀️" : "🌙";
}
actualizarBotonModoOscuro(modoOscuroActivo);
botonModoOscuro?.addEventListener("click", () => {
    const activado = document.body.classList.toggle("modo-oscuro");
    actualizarBotonModoOscuro(activado);
    localStorage.setItem("modoOscuro", String(activado));
    if (anuncios) {
        anuncios.textContent = activado
            ? "Modo oscuro activado"
            : "Modo oscuro desactivado";
    }
});
// Limita el tamaño guardado al rango permitido: de 80 % a 200 %.
const tamanoGuardado = Number.parseInt(localStorage.getItem("tamanoLetra") ?? "100", 10);
let tamanoLetra = Number.isFinite(tamanoGuardado)
    ? Math.min(200, Math.max(80, tamanoGuardado))
    : 100;
function aplicarTamanoLetra() {
    document.documentElement.style.fontSize = `${tamanoLetra}%`;
    localStorage.setItem("tamanoLetra", String(tamanoLetra));
    if (anuncios)
        anuncios.textContent = `Tamaño de letra: ${tamanoLetra}%`;
}
document.documentElement.style.fontSize = `${tamanoLetra}%`;
botonLetraMas?.addEventListener("click", () => {
    if (tamanoLetra < 200) {
        tamanoLetra = Math.min(200, tamanoLetra + 10);
        aplicarTamanoLetra();
    }
});
botonLetraMenos?.addEventListener("click", () => {
    if (tamanoLetra > 80) {
        tamanoLetra = Math.max(80, tamanoLetra - 10);
        aplicarTamanoLetra();
    }
});
// Conserva la preferencia de movimiento reducido si la página ofrece el control.
const claveMovimiento = "reducirMovimiento";
function aplicarPreferenciaMovimiento(reducir) {
    document.documentElement.classList.toggle("reducir-movimiento", reducir);
    if (botonReducirMovimiento) {
        botonReducirMovimiento.setAttribute("aria-pressed", String(reducir));
        botonReducirMovimiento.setAttribute("aria-label", reducir ? "Activar animaciones y transiciones" : "Reducir animaciones y transiciones");
    }
}
aplicarPreferenciaMovimiento(localStorage.getItem(claveMovimiento) === "true");
botonReducirMovimiento?.addEventListener("click", () => {
    const reducir = !document.documentElement.classList.contains("reducir-movimiento");
    aplicarPreferenciaMovimiento(reducir);
    localStorage.setItem(claveMovimiento, String(reducir));
});
// Sincroniza los comercios pendientes al iniciar la página.
sincronizarPendientes();

// Reintenta la sincronización cuando se recupera la conexión.
window.addEventListener("online", () => {
    sincronizarPendientes();
});

// Registra el Service Worker para habilitar el funcionamiento offline.
if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
        try {
            const registro = await navigator.serviceWorker.register(
                new URL("../service-worker.js", import.meta.url)
            );

            console.info(
                "Service Worker registrado correctamente:",
                registro.scope
            );
        } catch (error) {
            console.error(
                "No se pudo registrar el Service Worker:",
                error
            );
        }
    });
}
export {};
