

## Integrantes y roles (Sprint actual)

|Angel Obreque|Product Owner|

|Sofia Morales|Developer|

|Alejandro lincoguir|Scrum Master|

|Macarena Melin|QA/tester|

|Benjamin jara|Developer|

## Descripción breve
EcoRuta Temuco es un sitio web enfocado en la promoción del turismo sostenible y consciente en la Región de La Araucanía. 
La plataforma centraliza la búsqueda de rutas turísticas , atractivos locales de la zona y comercios o emprendimientos regionales, ofreciendo a los visitantes una experiencia de navegación accesible e intuitiva.
lo que ayuda a los comercios de la zona a tener mas visibilidad.


## Tecnologías utilizadas

- HTML5, CSS3 y TypeScript compilado a JavaScript.
- TypeScript como única dependencia de desarrollo.

## Cómo ejecutar el proyecto

Instala las dependencias y compila los archivos TypeScript desde la raíz:

```bash
npm install
npm run build
```

Los archivos JavaScript se generan junto a sus archivos TypeScript y se incluyen en el repositorio porque GitHub Pages publica los archivos sin compilarlos. Para trabajar mientras editas, ejecuta `npm run watch` o abre `index.html` con Live Server en Visual Studio Code.

## APIs públicas

La entrega consulta las rutas de MockAPI y un catálogo público local:

| Funcionalidad | URL base | Recurso y operaciones |
| --- | --- | --- |
| Rutas | `https://6ad9530ff89c5702ed9a864f.mockapi.io/api/v1` | `GET /rutas` |
| Catálogo de comercios | `datos/comercios-publicos.json` | Consulta de selección pública revisada |

El módulo `js/api.ts` conserva las URL y funciones genéricas del prototipo. El catálogo y las solicitudes ya no consultan ni envían datos al MockAPI de comercios. Las páginas muestran estados de carga, error, lista vacía y resultados.


## Estado del proyecto

- Sprint actual: Sprint 3
- Última actualización: 03/12/26

## Tablero Kanban

Enlace al tablero: [text](https://trello.com/b/boKgPiYD)

## Enlace de despliegue

(agregar enlace una vez desplegado)


## Preparación de la entrega (main)

Bootstrap y Leaflet se publican desde `vendor/`, con sus licencias, sin depender de `node_modules` en GitHub Pages. Mantener esas copias actualizadas cuando cambien las dependencias.

El catálogo usa `datos/comercios-publicos.json`: selección pública existente de siete negocios. No consulta el recurso de solicitudes de MockAPI ni incluye campos de revisión o identificadores de clientes. Para publicar un negocio nuevo hay que revisar sus datos e incorporarlo explícitamente a este archivo.

**Solicitudes:** provisionalmente se guardan solo en IndexedDB del dispositivo; no llegan al equipo y no se sincronizan con el MockAPI público. Esto evita nuevas publicaciones involuntarias y envíos duplicados entre pestañas. Para recuperar recepción y moderación reales se necesita un backend con autenticación, permisos e idempotencia en el servidor. Los registros ya expuestos en MockAPI deben revisarse desde la cuenta propietaria; este cambio no los borra ni protege esa API.

Las propuestas a pie muestran únicamente puntos de referencia, sin reutilizar la geometría de conducción de OSRM. El trazado de los recorridos vehiculares sigue necesitando conexión a OSRM y las teselas del mapa requieren conexión.

La consulta offline requiere una visita previa con conexión y completar la instalación del service worker. En un dispositivo que nunca descargó el sitio, una primera visita sin conexión no es posible. El catálogo público queda incluido en los recursos offline.

Antes de presentar: abrir el enlace publicado en GitHub Pages, entrar en Rutas y pulsar «Ver recorrido en el mapa». Comprobar también los puntos de una propuesta a pie, favoritos, comercios y el aviso de guardado local del formulario.
