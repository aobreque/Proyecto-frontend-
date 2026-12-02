
import {
    API_COMERCIOS_BASE_URL,
    obtener,
    enviar
} from "./api.js";

import {
    obtenerPendientes,
    confirmarComercioSincronizado
} from "./almacenamiento.js";

let sincronizacionEnCurso = false;

function esComercio(dato) {
    if (typeof dato !== "object" || dato === null) {
        return false;
    }

    return [
        "id",
        "nombre",
        "descripcion",
        "ciudad",
        "direccion",
        "contacto"
    ].every((campo) => typeof dato[campo] === "string");
}

export async function sincronizarPendientes() {
    if (sincronizacionEnCurso || !navigator.onLine) {
        return;
    }

    sincronizacionEnCurso = true;

    try {
        const pendientes = await obtenerPendientes();

        for (const pendiente of pendientes) {
            if (
                pendiente.entidad !== "comercios" ||
                pendiente.accion !== "crear"
            ) {
                continue;
            }

            try {
                const clientId = pendiente.datos.clientId;

                if (!clientId) {
                    console.error(
                        "El comercio pendiente no tiene clientId:",
                        pendiente
                    );
                    continue;
                }

                // Consulta los comercios existentes en el servidor.
                const comerciosServidor = await obtener(
                    API_COMERCIOS_BASE_URL
                );

                if (!Array.isArray(comerciosServidor)) {
                    throw new Error(
                        "La respuesta de comercios no es válida."
                    );
                }

                // Comprueba si el comercio ya fue registrado.
                let comercioServidor = comerciosServidor.find(
                    (comercio) => comercio.clientId === clientId
                );

                if (!comercioServidor) {
                    // Excluye el ID temporal antes de enviarlo al servidor.
                    const { id, ...datosServidor } = pendiente.datos;

                    comercioServidor = await enviar(
                        API_COMERCIOS_BASE_URL,
                        datosServidor
                    );
                }

                if (!esComercio(comercioServidor)) {
                    throw new Error(
                        "El servidor devolvió un comercio no válido."
                    );
                }

                // Reemplaza el registro local y elimina la operación pendiente.
                await confirmarComercioSincronizado(
                    comercioServidor,
                    pendiente.idLocal,
                    pendiente.id
                );

                console.info(
                    "Comercio sincronizado correctamente:",
                    comercioServidor.nombre
                );

            } catch (error) {
                console.warn(
                    "No se pudo sincronizar un comercio pendiente:",
                    error
                );
            }
        }

    } catch (error) {
        console.error(
            "No se pudieron consultar las operaciones pendientes:",
            error
        );

    } finally {
        sincronizacionEnCurso = false;
    }
}
