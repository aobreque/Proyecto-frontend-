export function leerLocal(clave, valorInicial, validar) {
    try {
        const contenido = localStorage.getItem(`ecoruta:${clave}`);
        if (contenido === null)
            return valorInicial;
        const dato = JSON.parse(contenido);
        return validar(dato) ? dato : valorInicial;
    }
    catch {
        return valorInicial;
    }
}
export function guardarLocal(clave, valor) {
    try {
        localStorage.setItem(`ecoruta:${clave}`, JSON.stringify(valor));
        return true;
    }
    catch {
        return false;
    }
}
