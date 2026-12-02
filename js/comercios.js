import { API_COMERCIOS_BASE_URL, enviar } from "./api.js";
import { guardarComercioPendiente } from "./almacenamiento.js";
const formulario = document.querySelector("#form-comercio");
const mensajeFormulario = document.querySelector("#mensaje-formulario");
const botonRegistrar = document.querySelector("#btn-registrar");
const idsCampos = ["nombre", "descripcion", "ciudad", "direccion", "contacto"];
function obtenerCampo(id) {
    return formulario?.querySelector(`#${id}`) ?? null;
}
function esComercio(dato) {
    if (typeof dato !== "object" || dato === null)
        return false;
    const comercio = dato;
    return ["id", "nombre", "descripcion", "ciudad", "direccion", "contacto"]
        .every((campo) => typeof comercio[campo] === "string");
}
function generarClientId() {
    return crypto.randomUUID();
}

async function guardarComercioOffline(datosComercio, clientId) {
    const comercioLocal = {
        id: `local-${clientId}`,
        ...datosComercio,
        clientId
    };

    await guardarComercioPendiente(comercioLocal);

    return comercioLocal;
}
function obtenerMensajeError(campo) {
    const valor = campo.value.trim();
    if (valor === "")
        return "Este campo es obligatorio.";
    if (campo.minLength > 0 && valor.length < campo.minLength) {
        return `Debe tener al menos ${campo.minLength} caracteres.`;
    }
    if (campo.maxLength > 0 && valor.length > campo.maxLength) {
        return `No puede superar ${campo.maxLength} caracteres.`;
    }
    if (campo.type === "email" && !campo.validity.valid) {
        return "Ingresa un correo electrónico válido.";
    }
    return "";
}
function validarCampo(campo) {
    const error = obtenerMensajeError(campo);
    const idError = `error-${campo.id}`;
    let mensajeError = document.getElementById(idError);
    if (!mensajeError) {
        mensajeError = document.createElement("span");
        mensajeError.id = idError;
        mensajeError.className = "error-campo";
        campo.insertAdjacentElement("afterend", mensajeError);
    }
    mensajeError.textContent = error;
    campo.classList.toggle("campo-invalido", Boolean(error));
    campo.classList.toggle("campo-valido", !error);
    campo.setAttribute("aria-invalid", String(Boolean(error)));
    campo.setAttribute("aria-describedby", idError);
    return error === "";
}
if (formulario && mensajeFormulario && botonRegistrar) {
    const campos = idsCampos.map((id) => ({ id, campo: obtenerCampo(id) }));
    const camposValidos = campos.every((item) => item.campo !== null);
    if (camposValidos) {
        campos.forEach(({ campo }) => {
            if (!campo)
                return;
            campo.addEventListener("blur", () => validarCampo(campo));
            campo.addEventListener("input", () => {
                if (campo.hasAttribute("aria-invalid"))
                    validarCampo(campo);
            });
        });
        formulario.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            let primerCampoInvalido = null;
            for (const { campo } of campos) {
                if (campo && !validarCampo(campo) && !primerCampoInvalido) {
                    primerCampoInvalido = campo;
                }
            }
            if (primerCampoInvalido) {
                mensajeFormulario.textContent = "Revisa los campos marcados antes de continuar.";
                mensajeFormulario.className = "error";
                primerCampoInvalido.focus();
                return;
            }
            const datosComercio = {
                nombre: obtenerCampo("nombre")?.value.trim() ?? "",
                descripcion: obtenerCampo("descripcion")?.value.trim() ?? "",
                ciudad: obtenerCampo("ciudad")?.value.trim() ?? "",
                direccion: obtenerCampo("direccion")?.value.trim() ?? "",
                contacto: obtenerCampo("contacto")?.value.trim() ?? ""
            };
            botonRegistrar.disabled = true;
            botonRegistrar.textContent = "Registrando...";
            mensajeFormulario.textContent = "Guardando comercio...";
            mensajeFormulario.className = "";
            try {
                const clientId = generarClientId();

                try {
                    const respuestaJson = await enviar(
                        API_COMERCIOS_BASE_URL,
                        {
                            ...datosComercio,
                            clientId
                        }
                    );

                    if (!esComercio(respuestaJson)) {
                        throw new Error("La respuesta no contiene un comercio válido.");
                    }

                    mensajeFormulario.textContent =
                        "¡Comercio registrado correctamente!";
                    mensajeFormulario.className = "exito";

                } catch (errorApi) {
                    await guardarComercioOffline(datosComercio, clientId);

                    mensajeFormulario.textContent =
                        "¡Comercio guardado correctamente! Se sincronizará con el servidor cuando vuelva la conexión.";

                    mensajeFormulario.className = "exito";
                }

                formulario.reset();

                campos.forEach(({ id, campo }) => {
                    campo?.classList.remove("campo-valido", "campo-invalido");
                    campo?.removeAttribute("aria-invalid");
                    campo?.removeAttribute("aria-describedby");

                    const error = document.getElementById(`error-${id}`);

                    if (error) {
                        error.textContent = "";
                    }
                });

            } catch (error) {
                const detalle = error instanceof Error
                    ? error.message
                    : "Inténtalo nuevamente.";

                mensajeFormulario.textContent =
                    `No se pudo registrar el comercio. ${detalle}`;

                mensajeFormulario.className = "error";

            } finally {
                botonRegistrar.disabled = false;
                botonRegistrar.textContent = "Registrar comercio";
            }
        });
    }
}