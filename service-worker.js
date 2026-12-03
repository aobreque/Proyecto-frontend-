
const CACHE_VERSION = "ecoruta-v18-entrega-segura";
const ARCHIVOS_BASE = [
    "./",
    "./index.html",

    // Estilos
    "./css/style.css",
    "./css/comercios.css",
    "./css/explorar.css",
    "./css/bootstrap-adapt.css",

    // Bootstrap
    "./vendor/bootstrap/css/bootstrap.min.css",
    "./vendor/bootstrap/js/bootstrap.bundle.min.js",

    // Leaflet
    "./vendor/leaflet/leaflet.css",
    "./vendor/leaflet/leaflet.js",
    "./vendor/leaflet/images/marker-icon.png",
    "./vendor/leaflet/images/marker-shadow.png",

    // Páginas
    "./paginas/turismo.html",
    "./paginas/rutas.html",
    "./paginas/comercios-locales.html",
    "./paginas/emprendedores.html",

    // JavaScript
    "./js/main.js",
    "./js/carrusel.js",
    "./js/busqueda.js",
    "./js/api.js",
    "./js/almacenamiento.js",
    "./js/sincronizacion.js",
    "./js/comercios.js",
    "./js/listar-comercios.js",
    "./js/rutas.js",
    "./js/rutas-explorar.js",
    "./js/rutas-mapa.js",
    "./js/rutas-catalogo.js",
    "./js/rutas-utils.js",
    "./js/duracion.js",

    // Datos
    "./datos/rutas-respaldo.json",
    "./datos/comercios-publicos.json",
    "./js/storage.js",
    "./js/favoritos.js",

    // Imágenes generales
    "./assets/imagenes/logo_ecoruta.png",
    "./assets/imagenes/logo_darkmode.png",
    "./assets/imagenes/fondo_pantalla.png",
    "./assets/imagenes/fondo_darkmode.png",
    "./assets/iconos/persona-caminando.svg",
    "./assets/imagenes/emprendimiento1_frontend.png",
    "./assets/imagenes/emprendimiento2_frontend.png",
    "./assets/imagenes/lagoLicanray_frontend.jpg",
    "./assets/imagenes/persona_sonriendo_frontend.jpg",

    // Imágenes de destinos turísticos

    "./assets/imagenes/turismo/conguillio.jpg",
    "./assets/imagenes/turismo/lago-budi.jpg",
    "./assets/imagenes/turismo/lican-ray.jpg",
    "./assets/imagenes/turismo/malalcahuello.jpg",
    "./assets/imagenes/turismo/nahuelbuta.jpg",
    "./assets/imagenes/turismo/pucon.jpg",
    "./assets/imagenes/turismo/villarrica.jpg",
    "./assets/imagenes/comercios/el-fogon-de-cherquen.jpg",
    "./assets/imagenes/comercios/feria-kui-kui.jpeg",
    "./assets/imagenes/comercios/huerto-la-esperanza.avif",
    "./assets/imagenes/comercios/la-esfera-vortice.jpg",
    "./assets/imagenes/comercios/petiscos-araucanos.jpg",
    "./assets/imagenes/comercios/wenteche-mapu.webp",
    "./assets/imagenes/comercios/wuitral-casa-telar.jpg",

    // Imágenes del carrusel
    "./assets/imagenes/carrusel/carrusel-1.webp",
    "./assets/imagenes/carrusel/carrusel-2.png",
    "./assets/imagenes/carrusel/carrusel-3.png",
    "./assets/imagenes/carrusel/carrusel-4.png",
    "./assets/imagenes/carrusel/carrusel-5.png"
];


// Instala el Service Worker y almacena los recursos principales.
self.addEventListener("install", (evento) => {
    evento.waitUntil(
        (async () => {
            const cache = await caches.open(CACHE_VERSION);

            const resultados = await Promise.allSettled(
                ARCHIVOS_BASE.map((archivo) => cache.add(archivo))
            );

            resultados.forEach((resultado, indice) => {
                if (resultado.status === "rejected") {
                    console.warn(
                        "No se pudo almacenar el recurso:",
                        ARCHIVOS_BASE[indice],
                        resultado.reason
                    );
                }
            });

            await self.skipWaiting();
        })()
    );
});

// Activa la nueva versión y elimina cachés antiguas.
self.addEventListener("activate", (evento) => {
    evento.waitUntil(
        (async () => {
            const nombres = await caches.keys();

            await Promise.all(
                nombres
                    .filter(
                        (nombre) =>
                            nombre.startsWith("ecoruta-") &&
                            nombre !== CACHE_VERSION
                    )
                    .map((nombre) => caches.delete(nombre))
            );

            await self.clients.claim();
        })()
    );
});
// Responde con recursos almacenados cuando no hay conexión.
// Para las páginas HTML, consultar primero el servidor.
self.addEventListener("fetch", (evento) => {
    const solicitud = evento.request;

    if (solicitud.method !== "GET") {
        return;
    }

    const url = new URL(solicitud.url);

    if (url.origin !== self.location.origin) {
        return;
    }

    // Las páginas HTML siempre intentan obtener la versión más reciente.
    if (solicitud.mode === "navigate") {
        evento.respondWith(
            fetch(solicitud)
                .then(async (respuestaRed) => {
                    if (respuestaRed.ok) {
                        const cache = await caches.open(CACHE_VERSION);
                        await cache.put(solicitud, respuestaRed.clone());
                    }

                    return respuestaRed;
                })
                .catch(async () => {
                    return (
                        await caches.match(solicitud, { ignoreSearch: true })
                        || await caches.match("./index.html")
                    );
                })
        );

        return;
    }

    // Para los demás recursos, conservar la estrategia de caché.
    evento.respondWith(
        caches.match(solicitud).then(async (respuestaCache) => {
            if (respuestaCache) {
                return respuestaCache;
            }

            try {
                const respuestaRed = await fetch(solicitud);

                if (respuestaRed.ok && respuestaRed.type === "basic") {
                    const cache = await caches.open(CACHE_VERSION);
                    await cache.put(solicitud, respuestaRed.clone());
                }

                return respuestaRed;
            } catch {
                return Response.error();
            }
        })
    );
});
