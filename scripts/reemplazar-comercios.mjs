
const API_URL = "https://6ae15049be3bc8fead98617f.mockapi.io/comercios";

const comercios = [
    {
        nombre: "Wuitral Casa del Telar",
        descripcion: "Emprendimiento dedicado al telar mapuche y a la elaboración de prendas textiles.",
        ciudad: "Pucón",
        direccion: "Camino Pucón - Quelhue km 3.2",
        contacto: "+56 9 8966 5452"
    },
    {
        nombre: "Feria Agrícola y Artesanal Kui Kui",
        descripcion: "Feria de emprendimientos locales con gastronomía, artesanía y productos tradicionales.",
        ciudad: "Pucón",
        direccion: "Camino Pucón - Quelhue km 3.2",
        contacto: "+56 9 4071 7290"
    },
    {
        nombre: "Petiscos Araucanos",
        descripcion: "Emprendimiento artesanal dedicado a la elaboración de productos agroalimentarios.",
        ciudad: "Curacautín",
        direccion: "Pasaje Angelo Sodano 170",
        contacto: "+56 9 9446 2662 - petiscosaraucanos@gmail.com"
    },
    {
        nombre: "La Esfera - Vórtice Chile",
        descripcion: "Espacio gastronómico ubicado en un entorno natural de la Araucanía Andina.",
        ciudad: "Curacautín",
        direccion: "Ruta Internacional CH-181 km 69.5",
        contacto: "+56 9 8502 9509 - info@vorticechile.com"
    },
    {
        nombre: "El Fogón de Cherquén",
        descripcion: "Emprendimiento local dedicado a productos agroalimentarios y preparaciones tradicionales.",
        ciudad: "Melipeuco",
        direccion: "Sector Cherquén s/n",
        contacto: "+56 9 9015 7875"
    },
    {
        nombre: "Centro Cultural Wenteche Mapu",
        descripcion: "Espacio cultural mapuche que reúne artesanía, tejidos y productos tradicionales.",
        ciudad: "Villarrica",
        direccion: "Aviador Acevedo esquina Av. Pedro de Valdivia",
        contacto: "Contacto pendiente de confirmación"
    },
    {
        nombre: "Feria Campesina Huerto La Esperanza",
        descripcion: "Feria campesina con productores locales, alimentos frescos y preparaciones tradicionales.",
        ciudad: "Villarrica",
        direccion: "General Körner 564",
        contacto: "Sin contacto público verificado"
    }
];

async function consultarComercios() {
    const respuesta = await fetch(API_URL);

    if (!respuesta.ok) {
        throw new Error(`Error al consultar: HTTP ${respuesta.status}`);
    }

    return respuesta.json();
}

async function mostrarResumen() {
    const actuales = await consultarComercios();

    console.log("\n--- COMERCIOS ACTUALES ---");
    console.table(actuales.map(({ id, nombre }) => ({ id, nombre })));

    console.log("\n--- NUEVOS COMERCIOS ---");
    console.table(comercios.map(({ nombre, ciudad }) => ({ nombre, ciudad })));

    console.log(`\nRegistros actuales: ${actuales.length}`);
    console.log(`Registros nuevos: ${comercios.length}`);
}

async function reemplazarComercios() {
    const actuales = await consultarComercios();

    // Eliminar registros existentes.
    for (const comercio of actuales) {
        const respuesta = await fetch(`${API_URL}/${comercio.id}`, {
            method: "DELETE"
        });

        if (!respuesta.ok) {
            throw new Error(`No se pudo eliminar el comercio ${comercio.id}`);
        }

        console.log(`Eliminado: ${comercio.nombre} (ID ${comercio.id})`);
    }

    // Registrar los nuevos emprendimientos.
    for (const comercio of comercios) {
        const respuesta = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(comercio)
        });

        if (!respuesta.ok) {
            throw new Error(`No se pudo registrar: ${comercio.nombre}`);
        }

        const registrado = await respuesta.json();
        console.log(`Registrado: ${registrado.nombre} (ID ${registrado.id})`);
    }

    console.log("\nReemplazo finalizado.");
    console.log("Total de nuevos comercios:", (await consultarComercios()).length);
}

const confirmar = process.argv[2];

try {
    if (confirmar === "--confirmar") {
        await reemplazarComercios();
    } else {
        await mostrarResumen();
        console.log("\nModo de prueba: no se modificó ningún registro.");
        console.log("Para ejecutar el reemplazo utiliza --confirmar.");
    }
} catch (error) {
    console.error("\nError:", error.message);
    process.exitCode = 1;
}
