import { API_COMERCIOS_BASE_URL, enviar, obtener } from "./api.js";
import { confirmarComercioSincronizado, obtenerPendientes } from "./almacenamiento.js";
let sincronizacionEnCurso = false;
function esComercio(dato) {
    if (typeof dato !== "object" || dato === null)
        return false;
    const comercio = dato;
    const camposValidos = [
        "id",
        "nombre",
        "descripcion",
        "ciudad",
        "direccion",
        "contacto"
    ].every((campo) => typeof comercio[campo] === "string");
    const imagenValida = comercio.imagen === undefined ||
        typeof comercio.imagen === "string";
    return camposValidos && imagenValida;
}
export async function sincronizarPendientes() {
    if (sincronizacionEnCurso || !navigator.onLine)
        return;
    sincronizacionEnCurso = true;
    try {
        const pendientes = await obtenerPendientes();
        for (const pendiente of pendientes) {
            try {
                const comerciosServidor = await obtener(API_COMERCIOS_BASE_URL);
                if (!Array.isArray(comerciosServidor)) {
                    throw new Error("La respuesta de comercios no es válida.");
                }
                let comercioServidor = comerciosServidor.find((comercio) => typeof comercio === "object" && comercio !== null &&
                    "clientId" in comercio && comercio.clientId === pendiente.datos.clientId);
                if (!comercioServidor) {
                    const { id: _idLocal, ...datosServidor } = pendiente.datos;
                    comercioServidor = await enviar(API_COMERCIOS_BASE_URL, {
                        ...datosServidor,
                        estado: "pendiente",
                        fechaSolicitud: datosServidor.fechaSolicitud ?? pendiente.fecha
                    });
                }
                if (!esComercio(comercioServidor)) {
                    throw new Error("El servidor devolvió un comercio no válido.");
                }
                await confirmarComercioSincronizado(comercioServidor, pendiente.idLocal, pendiente.id);
                console.info("Comercio sincronizado correctamente:", comercioServidor.nombre);
            }
            catch (error) {
                console.warn("No se pudo sincronizar un comercio pendiente:", error);
            }
        }
    }
    catch (error) {
        console.error("No se pudieron consultar las operaciones pendientes:", error);
    }
    finally {
        sincronizacionEnCurso = false;
    }
}
