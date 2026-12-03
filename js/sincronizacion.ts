import { API_COMERCIOS_BASE_URL, enviar, obtener } from "./api.js";
import {
    confirmarComercioSincronizado,
    obtenerPendientes
} from "./almacenamiento.js";
import type { Comercio } from "./types.js";

let sincronizacionEnCurso = false;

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

export async function sincronizarPendientes(): Promise<void> {
    if (sincronizacionEnCurso || !navigator.onLine) return;
    sincronizacionEnCurso = true;

    try {
        const pendientes = await obtenerPendientes();
        for (const pendiente of pendientes) {
            try {
                const comerciosServidor = await obtener<unknown>(API_COMERCIOS_BASE_URL);
                if (!Array.isArray(comerciosServidor)) {
                    throw new Error("La respuesta de comercios no es válida.");
                }

                let comercioServidor: unknown = comerciosServidor.find(
                    (comercio: unknown) =>
                        typeof comercio === "object" && comercio !== null &&
                        "clientId" in comercio && comercio.clientId === pendiente.datos.clientId
                );

                if (!comercioServidor) {
                    const { id: _idLocal, ...datosServidor } = pendiente.datos;

                    comercioServidor = await enviar<unknown>(
                        API_COMERCIOS_BASE_URL,
                        {
                            ...datosServidor,
                            estado: "pendiente",
                            fechaSolicitud:
                                datosServidor.fechaSolicitud ?? pendiente.fecha
                        }
                    );
                }

                if (!esComercio(comercioServidor)) {
                    throw new Error("El servidor devolvió un comercio no válido.");
                }

                await confirmarComercioSincronizado(
                    comercioServidor,
                    pendiente.idLocal,
                    pendiente.id
                );
                console.info("Comercio sincronizado correctamente:", comercioServidor.nombre);
            } catch (error: unknown) {
                console.warn("No se pudo sincronizar un comercio pendiente:", error);
            }
        }
    } catch (error: unknown) {
        console.error("No se pudieron consultar las operaciones pendientes:", error);
    } finally {
        sincronizacionEnCurso = false;
    }
}
