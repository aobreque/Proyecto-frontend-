
const API_URL = "https://6ae15049be3bc8fead98617f.mockapi.io/comercios";

const actualizaciones = [
    {
        id: "1",
        nombre: "Wuitral Casa del Telar",
        imagen: "/assets/imagenes/comercios/wuitral-casa-telar.jpg"
    },
    {
    id: "2",
    nombre: "Feria Agrícola y Artesanal Kui Kui",
    imagen: "/assets/imagenes/comercios/feria-kui-kui.jpeg"
    },
    {
    id: "3",
    nombre: "Petiscos Araucanos",
    imagen: "/assets/imagenes/comercios/petiscos-araucanos.jpg"
    },
    {
    id: "4",
    nombre: "La Esfera - Vórtice Chile",
    imagen: "/assets/imagenes/comercios/la-esfera-vortice.jpg"
    },
    {
    id: "5",
    nombre: "El Fogón de Cherquén",
    imagen: "/assets/imagenes/comercios/el-fogon-de-cherquen.jpg"
    },
    {
    id: "6",
    nombre: "Centro Cultural Wenteche Mapu",
    imagen: "/assets/imagenes/comercios/wenteche-mapu.webp",
    contacto: "+56 9 8353 1342"
    },
    {
    id: "7",
    nombre: "Feria Campesina Huerto La Esperanza",
    imagen: "/assets/imagenes/comercios/huerto-la-esperanza.avif"
    }
];

async function actualizarImagenes() {
    for (const comercio of actualizaciones) {
        const respuesta = await fetch(`${API_URL}/${comercio.id}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                imagen: comercio.imagen,
                ...(comercio.contacto && {
                    contacto: comercio.contacto})
            })
        });

        if (!respuesta.ok) {
            throw new Error(
                `Error al actualizar ${comercio.nombre}: HTTP ${respuesta.status}`
            );
        }

        const resultado = await respuesta.json();

        console.log(`Actualizado: ${resultado.nombre}`);
        console.log(`Fotografía: ${resultado.imagen}`);
    }
}

actualizarImagenes().catch((error) => {
    console.error("Error:", error.message);
    process.exitCode = 1;
});
