export function leerLocal<T>(
    clave: string,
    valorInicial: T,
    validar: (dato: unknown) => dato is T
): T {
    try {
        const contenido = localStorage.getItem(`ecoruta:${clave}`);

        if (contenido === null) return valorInicial;

        const dato: unknown = JSON.parse(contenido);

        return validar(dato) ? dato : valorInicial;
    } catch {
        return valorInicial;
    }
}

export function guardarLocal<T>(
    clave: string,
    valor: T
): boolean {
    try {
        localStorage.setItem(
            `ecoruta:${clave}`,
            JSON.stringify(valor)
        );

        return true;
    } catch {
        return false;
    }
}