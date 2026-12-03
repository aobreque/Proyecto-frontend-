import type { Comercio, ComercioPendiente } from "./types.js";

const NOMBRE_BD = "EcoRutaDB";
const VERSION_BD = 1;

type AlmacenRegistros = "rutas" | "comercios";
type RegistroConId = { id: string };

export interface OperacionPendiente {
    id: number;
    entidad: "comercios";
    accion: "crear";
    idLocal: string;
    datos: ComercioPendiente;
    fecha: string;
    intentos: number;
}

export function abrirBaseDatos(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const solicitud = indexedDB.open(NOMBRE_BD, VERSION_BD);

        solicitud.onupgradeneeded = () => {
            const db = solicitud.result;
            if (!db.objectStoreNames.contains("rutas")) {
                db.createObjectStore("rutas", { keyPath: "id" });
            }
            if (!db.objectStoreNames.contains("comercios")) {
                db.createObjectStore("comercios", { keyPath: "id" });
            }
            if (!db.objectStoreNames.contains("pendientes")) {
                db.createObjectStore("pendientes", { keyPath: "id", autoIncrement: true });
            }
        };

        solicitud.onsuccess = () => resolve(solicitud.result);
        solicitud.onerror = () => reject(new Error("No se pudo abrir la base de datos local."));
    });
}

export async function guardarRegistros<T extends RegistroConId>(
    almacen: AlmacenRegistros,
    registros: readonly T[]
): Promise<void> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(almacen, "readwrite");
        const objectStore = transaccion.objectStore(almacen);
        const existentes = objectStore.getAll();
        existentes.onsuccess = () => {
            const comerciosPendientes = almacen === "comercios"
                ? existentes.result.filter((registro) => registro.id.startsWith("local-"))
                : [];

            objectStore.clear();
            [...comerciosPendientes, ...registros].forEach((registro) => objectStore.put(registro));
        };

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

export async function obtenerRegistros<T>(almacen: AlmacenRegistros): Promise<T[]> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(almacen, "readonly");
        const solicitud = transaccion.objectStore(almacen).getAll();

        solicitud.onsuccess = () => resolve(solicitud.result as T[]);
        solicitud.onerror = () => reject(new Error(`No se pudieron obtener los registros de ${almacen}.`));
        transaccion.oncomplete = () => db.close();
        transaccion.onerror = () => {
            db.close();
            reject(new Error(`Error al consultar el almacén ${almacen}.`));
        };
    });
}

export async function obtenerPendientes(): Promise<OperacionPendiente[]> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readonly");
        const solicitud = transaccion.objectStore("pendientes").getAll();

        solicitud.onsuccess = () => resolve(solicitud.result as OperacionPendiente[]);
        solicitud.onerror = () => reject(new Error("No se pudieron obtener las operaciones pendientes."));
        transaccion.oncomplete = () => db.close();
        transaccion.onerror = () => {
            db.close();
            reject(new Error("Error al consultar las operaciones pendientes."));
        };
    });
}

export async function registrarPendiente(
    operacion: Omit<OperacionPendiente, "id" | "fecha" | "intentos">
): Promise<void> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readwrite");
        transaccion.objectStore("pendientes").add({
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

export async function eliminarPendiente(id: number): Promise<void> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction("pendientes", "readwrite");
        transaccion.objectStore("pendientes").delete(id);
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

export async function guardarComercioPendiente(comercio: ComercioPendiente): Promise<void> {
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(["comercios", "pendientes"], "readwrite");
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
    comercioServidor: Comercio,
    idLocal: string,
    idPendiente: number
): Promise<void> {
    if (!comercioServidor.id || comercioServidor.id.startsWith("local-") ||
        !["pendiente", "aprobado", "rechazado"].includes(comercioServidor.estado ?? "")) {
        throw new Error("No se pudo validar la solicitud sincronizada.");
    }
    const db = await abrirBaseDatos();

    return new Promise((resolve, reject) => {
        const transaccion = db.transaction(["comercios", "pendientes"], "readwrite");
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
            reject(new Error("No se pudo confirmar la sincronización del comercio."));
        };
        transaccion.onerror = () => {
            db.close();
            reject(new Error("Error al actualizar los datos del comercio sincronizado."));
        };
    });
}
