// Avanza cada tres segundos y conserva flechas, indicadores y teclado.
const carrusel = document.querySelector<HTMLElement>("#inicio .carrusel");
const pista = carrusel?.querySelector<HTMLElement>(".carrusel__track");
const contenedorPuntos = document.querySelector<HTMLElement>("#puntos");
const botonAnterior = document.querySelector<HTMLButtonElement>("#anterior");
const botonSiguiente = document.querySelector<HTMLButtonElement>("#siguiente");
const anunciosCarrusel = document.querySelector<HTMLElement>("#anuncios");

if (carrusel && pista && contenedorPuntos && botonAnterior && botonSiguiente) {
    const pistaCarrusel = pista;
    const imagenes = Array.from(pistaCarrusel.querySelectorAll<HTMLImageElement>("img"));
    const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)");
    let indiceActual = 0;
    let temporizador: number | undefined;
    contenedorPuntos.replaceChildren();

    function mostrarImagen(indice: number, anunciar = false): void {
        if (!imagenes.length) return;
        indiceActual = (indice + imagenes.length) % imagenes.length;
        pistaCarrusel.style.transform = `translateX(-${indiceActual * 100}%)`;
        Array.from(contenedorPuntos!.querySelectorAll<HTMLButtonElement>("button")).forEach((punto, i) => {
            if (i === indiceActual) punto.setAttribute("aria-current", "true");
            else punto.removeAttribute("aria-current");
        });
        if (anunciar && anunciosCarrusel) anunciosCarrusel.textContent = `Imagen ${indiceActual + 1} de ${imagenes.length}. ${imagenes[indiceActual].alt}`;
    }
    function iniciarAutomatico(): void {
        if (temporizador !== undefined) window.clearInterval(temporizador);
        temporizador = undefined;
        if (imagenes.length < 2 || document.hidden || movimientoReducido.matches || document.documentElement.classList.contains("reducir-movimiento")) return;
        temporizador = window.setInterval(() => mostrarImagen(indiceActual + 1), 3000);
    }
    function seleccionar(indice: number): void {
        mostrarImagen(indice, true);
        iniciarAutomatico();
    }
    imagenes.forEach((imagen, indice) => {
        const punto = document.createElement("button");
        punto.type = "button";
        punto.className = "carrusel__punto";
        punto.setAttribute("aria-label", `Mostrar imagen ${indice + 1} de ${imagenes.length}`);
        punto.addEventListener("click", () => seleccionar(indice));
        contenedorPuntos.appendChild(punto);
    });
    botonAnterior.addEventListener("click", () => seleccionar(indiceActual - 1));
    botonSiguiente.addEventListener("click", () => seleccionar(indiceActual + 1));
    carrusel.addEventListener("keydown", (evento: KeyboardEvent) => {
        if (evento.key === "ArrowLeft" || evento.key === "ArrowRight") {
            evento.preventDefault();
            seleccionar(indiceActual + (evento.key === "ArrowRight" ? 1 : -1));
        }
    });
    document.addEventListener("visibilitychange", iniciarAutomatico);
    movimientoReducido.addEventListener("change", iniciarAutomatico);
    new MutationObserver(iniciarAutomatico).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    mostrarImagen(0);
    iniciarAutomatico();
}
