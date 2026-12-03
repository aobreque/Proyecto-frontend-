import type { Comercio } from "./types.js";
import { guardarComercioPendiente } from "./almacenamiento.js";

const formulario = document.querySelector<HTMLFormElement>("#form-comercio");
const mensajeFormulario = document.querySelector<HTMLElement>("#mensaje-formulario");
const botonRegistrar = document.querySelector<HTMLButtonElement>("#btn-registrar");
const idsCampos = ["nombre", "descripcion", "ciudad", "direccion", "contacto"] as const;

type IdCampo = (typeof idsCampos)[number];
type CampoComercio =
    | HTMLInputElement
    | HTMLTextAreaElement
    | HTMLSelectElement;

function obtenerCampo(id: IdCampo): CampoComercio | null {
    return formulario?.querySelector<CampoComercio>(`#${id}`) ?? null;
}

const descripcionComercio =
    document.querySelector<HTMLTextAreaElement>("#descripcion");

const contadorDescripcion =
    document.querySelector<HTMLElement>("#contador-descripcion");

function actualizarContadorDescripcion(): void {
    if (!descripcionComercio || !contadorDescripcion) return;

    contadorDescripcion.textContent =
        `${descripcionComercio.value.length} / 2000 caracteres`;
}

descripcionComercio?.addEventListener(
    "input",
    actualizarContadorDescripcion
);

actualizarContadorDescripcion();
function generarClientId(): string {
    return crypto.randomUUID();
}

async function guardarComercioOffline(
    datosComercio: Omit<Comercio, "id" | "clientId">,
    clientId: string
): Promise<void> {
    await guardarComercioPendiente({
        id: `local-${clientId}`,
        ...datosComercio,
        clientId
    });
}

function obtenerMensajeError(campo: CampoComercio): string {
    const valor = campo.value.trim();

    if (!valor) {
        return "Este campo es obligatorio.";
    }

    switch (campo.id) {
        case "nombre":
            if (valor.length < 3 || valor.length > 80) {
                return "El nombre debe tener entre 3 y 80 caracteres.";
            }

            if (!/\p{L}/u.test(valor)) {
                return "El nombre debe contener letras.";
            }

            break;

        case "descripcion":
            if (valor.length < 20 || valor.length > 2000) {
                return "Describe tu emprendimiento utilizando entre 20 y 2000 caracteres.";
            }

            if (!/\p{L}/u.test(valor)) {
                return "Ingresa una descripción válida.";
            }

            break;

        case "ciudad":
            if (
                !(campo instanceof HTMLSelectElement) ||
                !Array.from(campo.options).some(
                    opcion =>
                        opcion.value !== "" &&
                        opcion.value === valor
                )
            ) {
                return "Selecciona una comuna válida de La Araucanía.";
            }

            break;

        case "direccion":
            if (valor.length < 5 || valor.length > 150) {
                return "La dirección debe tener entre 5 y 150 caracteres.";
            }

            if (!/\p{L}/u.test(valor)) {
                return "Ingresa una dirección comercial válida.";
            }

            break;

        case "contacto":
            if (
                valor.length > 254 ||
                !/^[^\s@]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/.test(valor) ||
                campo.validity.typeMismatch
            ) {
                return "Ingresa un correo válido, por ejemplo contacto@negocio.cl.";
            }

            break;
    }

    return "";
}

function validarCampo(campo: CampoComercio): boolean {
    const error = obtenerMensajeError(campo);
    const idError = `error-${campo.id}`;
    let mensajeError = document.getElementById(idError);

    if (!mensajeError) {
        mensajeError = document.createElement("span");
        mensajeError.id = idError;
        mensajeError.className = "error-campo";
        mensajeError.setAttribute("aria-live", "polite");
        campo.insertAdjacentElement("afterend", mensajeError);
    }

    mensajeError.textContent = error;
    campo.classList.toggle("campo-invalido", Boolean(error));
    campo.classList.toggle("campo-valido", !error);
    campo.setAttribute("aria-invalid", String(Boolean(error)));
    campo.setAttribute("aria-describedby", idError);
    return error === "";
}

function mostrarConfirmacion(titulo: string, detalle: string): void {
    if (!mensajeFormulario) return;

    const icono = document.createElement("span");
    icono.className = "mensaje-confirmacion__icono";
    icono.setAttribute("aria-hidden", "true");
    icono.textContent = "✓";

    const contenido = document.createElement("div");
    contenido.className = "mensaje-confirmacion__contenido";

    const encabezado = document.createElement("strong");
    encabezado.className = "mensaje-confirmacion__titulo";
    encabezado.textContent = titulo;

    const descripcion = document.createElement("p");
    descripcion.className = "mensaje-confirmacion__detalle";
    descripcion.textContent = detalle;

    contenido.append(encabezado, descripcion);
    mensajeFormulario.replaceChildren(icono, contenido);
    mensajeFormulario.className = "exito";
    mensajeFormulario.setAttribute("aria-busy", "false");
    mensajeFormulario.focus();
}

if (formulario && mensajeFormulario && botonRegistrar) {
    const campos = idsCampos.map((id) => ({ id, campo: obtenerCampo(id) }));
    const camposValidos = campos.every((item) => item.campo !== null);

    if (camposValidos) {
        campos.forEach(({ campo }) => {
            if (!campo) return;
            campo.addEventListener("blur", () => validarCampo(campo));
            campo.addEventListener("input", () => {
                if (campo.hasAttribute("aria-invalid")) validarCampo(campo);
            });
        });

        formulario.addEventListener("submit", async (evento: SubmitEvent) => {
            evento.preventDefault();
            if (botonRegistrar.disabled) return;
            let primerCampoInvalido: CampoComercio | null = null;
            for (const { campo } of campos) {
                if (campo && !validarCampo(campo) && !primerCampoInvalido) {
                    primerCampoInvalido = campo;
                }
            }

            if (primerCampoInvalido) {
                mensajeFormulario.textContent = "Revisa los campos marcados antes de enviar.";
                mensajeFormulario.className = "error";
                primerCampoInvalido.focus();
                return;
            }

            const datosComercio: Omit<Comercio, "id" | "clientId"> = {
                nombre: obtenerCampo("nombre")?.value.trim() ?? "",
                descripcion: obtenerCampo("descripcion")?.value.trim() ?? "",
                ciudad: obtenerCampo("ciudad")?.value.trim() ?? "",
                direccion: obtenerCampo("direccion")?.value.trim() ?? "",
                contacto: obtenerCampo("contacto")?.value.trim() ?? "",
                estado: "pendiente",
                fechaSolicitud: new Date().toISOString()
            };

            botonRegistrar.disabled = true;
            botonRegistrar.textContent = "Guardando solicitud...";
            mensajeFormulario.textContent = "Guardando tu emprendimiento…";
            mensajeFormulario.className = "cargando";
            mensajeFormulario.setAttribute("aria-busy", "true");

            let tituloConfirmacion = "";
            let detalleConfirmacion = "";

            try {
                const clientId = generarClientId();

                await guardarComercioOffline(datosComercio, clientId);
                tituloConfirmacion = "Solicitud guardada en este dispositivo";
                detalleConfirmacion = `Los datos de “${datosComercio.nombre}” se guardaron únicamente en este navegador. No se enviaron al equipo ni se publicaron. El envío para revisión estará disponible cuando se conecte un servicio protegido.`;

                formulario.reset();
                actualizarContadorDescripcion();

                campos.forEach(({ id, campo }) => {
                    campo?.classList.remove(
                        "campo-valido",
                        "campo-invalido"
                    );

                    campo?.removeAttribute("aria-invalid");
                    campo?.removeAttribute("aria-describedby");

                    const error =
                        document.getElementById(`error-${id}`);

                    if (error) {
                        error.textContent = "";
                    }
                });

                mostrarConfirmacion(
                    tituloConfirmacion,
                    detalleConfirmacion
                );

            } catch (error: unknown) {
                const detalle = error instanceof Error
                    ? error.message
                    : "Inténtalo nuevamente.";

                mensajeFormulario.textContent =
                    `No se pudo registrar el emprendimiento. ${detalle}`;

                mensajeFormulario.className = "error";

            } finally {
                mensajeFormulario.setAttribute(
                    "aria-busy",
                    "false"
                );

                botonRegistrar.disabled = false;
                botonRegistrar.textContent = "Guardar solicitud en este dispositivo";
            }
        });
    }
}