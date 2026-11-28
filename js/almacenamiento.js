const NOMBRE_BD = "EcoRutaDB";
const VERSION_BD = 1;

export function abrirBaseDatos() {
    return new Promise((resolve, reject) => {
        const solicitud = indexedDB.open(NOMBRE_BD, VERSION_BD);

        solicitud.onupgradeneeded = (evento) => {
            const db = evento.target.result;

            // Almacena las rutas.
            if (!db.objectStoreNames.contains("rutas")) {
                db.createObjectStore("rutas", { keyPath: "id" });
            }

            // Almacena los comercios.
            if (!db.objectStoreNames.contains("comercios")) {
                db.createObjectStore("comercios", { keyPath: "id" });
            }

            // Almacena las operaciones pendientes de sincronización.
            if (!db.objectStoreNames.contains("pendientes")) {
                db.createObjectStore("pendientes", {
                    keyPath: "id",
                    autoIncrement: true
                });
            }
        };

        solicitud.onsuccess = () => {
            resolve(solicitud.result);
        };

        solicitud.onerror = () => {
            reject(new Error("No se pudo abrir la base de datos local."));
        };
    });
}
export async function guardarRegistros(almacen, registros) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(almacen, "readwrite");
        const objectStore = transaccion.objectStore(almacen);

        registros.forEach((registro) => {
            objectStore.put(registro);
        });

        transaccion.oncomplete = () => {
            db.close();
            resolve();
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error(`No se pudieron guardar los registros en ${almacen}.`));
        };
    });
}
export async function obtenerRegistros(almacen) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(almacen, "readonly");
        const objectStore = transaccion.objectStore(almacen);
        const solicitud = objectStore.getAll();

        solicitud.onsuccess = () => {
            resolve(solicitud.result);
        };

        solicitud.onerror = () => {
            reject(new Error(`No se pudieron obtener los registros de ${almacen}.`));
        };

        transaccion.oncomplete = () => {
            db.close();
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error(`Error al consultar el almacén ${almacen}.`));
        };
    });
}
export async function registrarPendiente(operacion) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readwrite");
        const objectStore = transaccion.objectStore("pendientes");

        objectStore.add({
            ...operacion,
            fecha: new Date().toISOString(),
            intentos: 0
        });

        transaccion.oncomplete = () => {
            db.close();
            resolve();
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error("No se pudo registrar la operación pendiente."));
        };
    });
}
export async function obtenerPendientes() {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readonly");
        const objectStore = transaccion.objectStore("pendientes");
        const solicitud = objectStore.getAll();

        solicitud.onsuccess = () => {
            resolve(solicitud.result);
        };

        solicitud.onerror = () => {
            reject(new Error("No se pudieron obtener las operaciones pendientes."));
        };

        transaccion.oncomplete = () => {
            db.close();
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error("Error al consultar las operaciones pendientes."));
        };
    });
}
export async function eliminarPendiente(id) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readwrite");
        const objectStore = transaccion.objectStore("pendientes");

        objectStore.delete(id);

        transaccion.oncomplete = () => {
            db.close();
            resolve();
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error("No se pudo eliminar la operación pendiente."));
        };
    });
}
export async function guardarComercioPendiente(comercio) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(
            ["comercios", "pendientes"],
            "readwrite"
        );

        transaccion.objectStore("comercios").put(comercio);

        transaccion.objectStore("pendientes").add({
            entidad: "comercios",
            accion: "crear",
            idLocal: comercio.id,
            datos: comercio,
            fecha: new Date().toISOString(),
            intentos: 0
        });

        transaccion.oncomplete = () => {
            db.close();
            resolve();
        };

        transaccion.onabort = () => {
            db.close();
            reject(new Error("No se pudo guardar el comercio y su operación pendiente."));
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error("Error al guardar el comercio local."));
        };
    });
}

export async function confirmarComercioSincronizado(
    comercioServidor,
    idLocal,
    idPendiente
) {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(
            ["comercios", "pendientes"],
            "readwrite"
        );

        const almacenComercios = transaccion.objectStore("comercios");
        const almacenPendientes = transaccion.objectStore("pendientes");

        almacenComercios.put(comercioServidor);
        almacenComercios.delete(idLocal);
        almacenPendientes.delete(idPendiente);

        transaccion.oncomplete = () => {
            db.close();
            resolve();
        };

        transaccion.onabort = () => {
            db.close();
            reject(new Error(
                "No se pudo confirmar la sincronización del comercio."
            ));
        };

        transaccion.onerror = () => {
            db.close();
            reject(new Error(
                "Error al actualizar los datos del comercio sincronizado."
            ));
        };
    });
}
