import { normalizarTexto } from "./rutas-utils.js";

type Sugerencia = {
    titulo: string;
    detalle: string;
    href: string;
    terminos: string;
};

const recomendaciones: Sugerencia[] = [
    {
        titulo: "Temuco → Lican Ray",
        detalle: "Lican Ray y el lago Calafquén · ver destino turístico",
        href: "paginas/turismo.html#titulo-lican-ray",
        terminos: "temuco lican ray lago calafquen villarrica turismo"
    },
    {
        titulo: "Temuco → Pucón",
        detalle: "Pucón y el lago Villarrica · ver propuestas",
        href: "paginas/rutas.html?origen=Temuco&destino=pucon#form-ruta",
        terminos: "temuco pucon pucón lago villarrica rutas"
    },
    {
        titulo: "Temuco → Villarrica",
        detalle: "Villarrica y su costanera · ver propuestas",
        href: "paginas/rutas.html?origen=Temuco&destino=villarrica#form-ruta",
        terminos: "temuco villarrica costanera lago rutas"
    },
    {
        titulo: "Parque Nacional Conguillío",
        detalle: "Melipeuco · destino y propuestas de recorrido",
        href: "paginas/rutas.html?origen=Temuco&destino=conguillio#form-ruta",
        terminos: "temuco conguillio melipeuco araucarias parque nacional rutas"
    },
    {
        titulo: "Reserva Nacional Malalcahuello",
        detalle: "Curacautín · destino y propuestas de recorrido",
        href: "paginas/rutas.html?origen=Temuco&destino=malalcahuello#form-ruta",
        terminos: "temuco malalcahuello curacautin reserva nacional rutas"
    },
    {
        titulo: "Parque Nacional Nahuelbuta",
        detalle: "Angol · destino y propuestas de recorrido",
        href: "paginas/rutas.html?origen=Temuco&destino=nahuelbuta#form-ruta",
        terminos: "temuco nahuelbuta angol parque nacional rutas"
    },
    {
        titulo: "Lago Budi y entorno costero",
        detalle: "Saavedra · destino y propuestas de recorrido",
        href: "paginas/rutas.html?origen=Temuco&destino=budi#form-ruta",
        terminos: "temuco lago budi saavedra costa rutas"
    },
    {
        titulo: "Comercios locales",
        detalle: "Conoce emprendimientos de La Araucanía",
        href: "paginas/comercios-locales.html",
        terminos: "comercio comercios emprendimiento local araucania"
    },
    {
        titulo: "Ingresa tu emprendimiento",
        detalle: "Registra un comercio local en EcoRuta",
        href: "paginas/emprendedores.html",
        terminos: "ingresa registra emprendimiento comercio local"
    }
];

const buscador = document.querySelector<HTMLInputElement>("header search input[type='search']");
const botonBuscar = document.querySelector<HTMLButtonElement>("header .btn-buscar");
const anuncioBusqueda = document.querySelector<HTMLElement>("#anuncios");
const contenedorBuscador = buscador?.closest("search") ?? null;
const elementosFiltrables = (): HTMLElement[] =>
    Array.from(document.querySelectorAll<HTMLElement>(
        "main .card, main .emprendimiento, main .ec-destino, main .ec-propuesta"
    ));

const panelSugerencias = document.createElement("div");
const tituloSugerencias = document.createElement("p");
const listaSugerencias = document.createElement("div");
let sugerenciasActuales: Sugerencia[] = [];
let indiceSeleccionado = -1;

if (buscador && contenedorBuscador) {
    panelSugerencias.className = "busqueda-sugerencias";
    panelSugerencias.hidden = true;
    panelSugerencias.setAttribute("aria-label", "Recomendaciones de búsqueda");

    tituloSugerencias.className = "busqueda-sugerencias__titulo";
    tituloSugerencias.textContent = "Recomendaciones";

    listaSugerencias.className = "busqueda-sugerencias__lista";
    listaSugerencias.id = "sugerencias-busqueda";
    listaSugerencias.setAttribute("role", "listbox");

    panelSugerencias.append(tituloSugerencias, listaSugerencias);
    contenedorBuscador.appendChild(panelSugerencias);
    buscador.setAttribute("aria-autocomplete", "list");
    buscador.setAttribute("aria-controls", listaSugerencias.id);
    buscador.setAttribute("aria-expanded", "false");
    buscador.setAttribute("autocomplete", "off");
}

function normalizarBusqueda(texto: string): string {
    return normalizarTexto(texto).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function coincideBusqueda(texto: string, consulta: string): boolean {
    const terminos = normalizarBusqueda(consulta).split(/\s+/).filter(Boolean);
    if (terminos.length === 0) return true;

    const textoNormalizado = normalizarBusqueda(texto);
    return terminos.every(termino => textoNormalizado.includes(termino));
}

function obtenerCoincidenciasLocales(consulta: string): Sugerencia[] {
    if (!consulta.trim()) return [];

    return elementosFiltrables()
        .filter(elemento => coincideBusqueda(elemento.textContent ?? "", consulta))
        .slice(0, 3)
        .map((elemento, indice) => {
            const texto = (elemento.textContent ?? "").replace(/\s+/g, " ").trim();
            const encabezado = elemento.querySelector("h1, h2, h3, .emprendimiento__nombre")?.textContent?.trim();
            const titulo = encabezado || texto.slice(0, 80) || "Resultado en esta página";

            if (!elemento.id) {
                const slug = normalizarBusqueda(titulo).replace(/\s+/g, "-").slice(0, 32);
                let id = `resultado-busqueda-${slug || indice + 1}`;
                let sufijo = 2;
                while (document.getElementById(id)) {
                    id = `resultado-busqueda-${slug || indice + 1}-${sufijo}`;
                    sufijo += 1;
                }
                elemento.id = id;
            }

            return {
                titulo,
                detalle: texto === titulo ? "Resultado en esta página" : texto.replace(titulo, "").trim().slice(0, 100),
                href: `#${encodeURIComponent(elemento.id)}`,
                terminos: texto
            };
        });
}

function obtenerSugerencias(consulta: string): Sugerencia[] {
    const encontradas = consulta.trim()
        ? recomendaciones.filter(sugerencia =>
            coincideBusqueda(`${sugerencia.titulo} ${sugerencia.detalle} ${sugerencia.terminos}`, consulta)
        )
        : recomendaciones.slice(0, 5);
    const locales = obtenerCoincidenciasLocales(consulta);
    const unicas = new Map<string, Sugerencia>();

    [...encontradas, ...locales].forEach(sugerencia => {
        const clave = `${sugerencia.titulo}|${sugerencia.href}`;
        if (!unicas.has(clave)) unicas.set(clave, sugerencia);
    });

    return Array.from(unicas.values()).slice(0, 6);
}

function rutaDelSitio(href: string): string {
    if (href.startsWith("#")) return href;
    const prefijo = window.location.pathname.includes("/paginas/") ? "../" : "";
    return `${prefijo}${href}`;
}

function cerrarSugerencias(): void {
    panelSugerencias.hidden = true;
    indiceSeleccionado = -1;
    buscador?.setAttribute("aria-expanded", "false");
    buscador?.removeAttribute("aria-activedescendant");
}

function navegarASugerencia(sugerencia: Sugerencia): void {
    if (buscador) buscador.value = sugerencia.titulo;
    window.location.assign(rutaDelSitio(sugerencia.href));
}

function actualizarSeleccion(indice: number): void {
    const opciones = Array.from(listaSugerencias.querySelectorAll<HTMLButtonElement>("[role='option']"));
    if (opciones.length === 0) return;

    indiceSeleccionado = (indice % opciones.length + opciones.length) % opciones.length;
    opciones.forEach((opcion, posicion) => {
        const seleccionada = posicion === indiceSeleccionado;
        opcion.setAttribute("aria-selected", String(seleccionada));
        opcion.classList.toggle("is-active", seleccionada);
    });

    buscador?.setAttribute("aria-activedescendant", opciones[indiceSeleccionado].id);
    opciones[indiceSeleccionado].scrollIntoView({ block: "nearest" });
}

function mostrarSugerencias(consulta: string): void {
    sugerenciasActuales = obtenerSugerencias(consulta);
    indiceSeleccionado = -1;
    buscador?.removeAttribute("aria-activedescendant");
    listaSugerencias.replaceChildren();
    tituloSugerencias.textContent = consulta.trim()
        ? "Coincidencias sugeridas"
        : "Recomendaciones";

    if (sugerenciasActuales.length === 0) {
        const vacio = document.createElement("p");
        vacio.className = "busqueda-sugerencias__vacio";
        vacio.textContent = "No encontramos sugerencias. Prueba con un destino o comercio.";
        listaSugerencias.appendChild(vacio);
    } else {
        sugerenciasActuales.forEach((sugerencia, indice) => {
            const opcion = document.createElement("button");
            opcion.type = "button";
            opcion.id = `busqueda-opcion-${indice}`;
            opcion.className = "busqueda-sugerencia";
            opcion.setAttribute("role", "option");
            opcion.setAttribute("aria-selected", "false");

            const titulo = document.createElement("span");
            titulo.className = "busqueda-sugerencia__nombre";
            titulo.textContent = sugerencia.titulo;
            const detalle = document.createElement("span");
            detalle.className = "busqueda-sugerencia__detalle";
            detalle.textContent = sugerencia.detalle;
            opcion.append(titulo, detalle);
            opcion.addEventListener("click", () => navegarASugerencia(sugerencia));
            listaSugerencias.appendChild(opcion);
        });
    }

    panelSugerencias.hidden = false;
    buscador?.setAttribute("aria-expanded", "true");
}

function filtrarContenido(): number {
    if (!buscador) return 0;

    const consulta = buscador.value.trim();
    const elementos = elementosFiltrables();
    let cantidadVisible = 0;

    elementos.forEach(elemento => {
        const coincide = coincideBusqueda(elemento.textContent ?? "", consulta);
        elemento.hidden = !coincide;
        elemento.style.display = coincide ? "" : "none";
        if (coincide) cantidadVisible += 1;
    });

    return cantidadVisible;
}

function anunciarResultados(): void {
    if (!anuncioBusqueda || !buscador) return;
    const cantidad = filtrarContenido();
    anuncioBusqueda.textContent = buscador.value.trim() === ""
        ? "Se muestran todos los resultados de esta página."
        : `${cantidad} resultado(s) en esta página.`;
}

function ejecutarBusqueda(): void {
    if (!buscador) return;
    const consulta = buscador.value.trim();

    if (!consulta) {
        mostrarSugerencias("");
        buscador.focus();
        return;
    }

    const sugerencias = obtenerSugerencias(consulta);
    if (sugerencias.length > 0) {
        const seleccion = indiceSeleccionado >= 0
            ? sugerencias[indiceSeleccionado]
            : sugerencias[0];
        navegarASugerencia(seleccion);
        return;
    }

    anunciarResultados();
    cerrarSugerencias();
}

if (buscador && contenedorBuscador) {
    buscador.addEventListener("focus", () => mostrarSugerencias(buscador.value));
    buscador.addEventListener("input", () => {
        indiceSeleccionado = -1;
        filtrarContenido();
        mostrarSugerencias(buscador.value);
    });
    buscador.addEventListener("keydown", evento => {
        if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
            evento.preventDefault();
            if (panelSugerencias.hidden) mostrarSugerencias(buscador.value);
            const siguienteIndice = indiceSeleccionado === -1
                ? (evento.key === "ArrowDown" ? 0 : sugerenciasActuales.length - 1)
                : indiceSeleccionado + (evento.key === "ArrowDown" ? 1 : -1);
            actualizarSeleccion(siguienteIndice);
        } else if (evento.key === "Enter") {
            evento.preventDefault();
            ejecutarBusqueda();
        } else if (evento.key === "Escape") {
            cerrarSugerencias();
        }
    });
    botonBuscar?.addEventListener("click", ejecutarBusqueda);

    document.addEventListener("pointerdown", evento => {
        if (evento.target instanceof Node && !contenedorBuscador.contains(evento.target)) {
            cerrarSugerencias();
        }
    });

    const contenidoPrincipal = document.querySelector<HTMLElement>("main");
    if (contenidoPrincipal) {
        const observador = new MutationObserver(() => {
            if (buscador.value.trim()) filtrarContenido();
            if (!panelSugerencias.hidden) mostrarSugerencias(buscador.value);
        });
        observador.observe(contenidoPrincipal, { childList: true, subtree: true });
    }
}
