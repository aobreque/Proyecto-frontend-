export interface Ruta {
    id: string;
    createdAt: string;
    nombre: string;
    origen: string;
    destino: string;
    duracion: string;
    transporte: string;
    itinerario: string;
}

export type EstadoComercio =
    | "pendiente"
    | "aprobado"
    | "rechazado";

export interface Comercio {
    id: string;
    nombre: string;
    descripcion: string;
    ciudad: string;
    direccion: string;
    contacto: string;
    imagen?: string;
    clientId?: string;
    estado?: EstadoComercio;
    fechaSolicitud?: string;
    fechaRevision?: string;
    motivoRechazo?: string;
}


export interface ComercioPendiente extends Comercio {
    clientId: string;
}