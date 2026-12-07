# Cambios recientes de BAZARIX

## Organización de archivos

- Se agruparon las hojas de estilo bajo `css/` y se actualizaron las rutas locales de `index.html` y del service worker.
- El inventario de emojis ahora también recorre las hojas de estilo dentro de subcarpetas.

## Paletas

- Se añadieron seis paletas a la configuración: Azul y borgoña, Violeta y turquesa, Neón eléctrico, Pop nocturno, Neón tropical y Cielo pastel.
- Se retiraron las paletas Bosque y Carmesí nocturno.
- El catálogo queda con 15 paletas.

## Tonalidades de la interfaz

El panel de tonalidades incluye cuatro muestras basadas en los colores que ya usa la tarjeta de expositores:

- **Pagado** y **Sin pagar**, con los colores existentes para ambos estados.
- **Baneado**, con el color de peligro.
- **Asistencia**, como muestra adicional de estado positivo.
- Las cuatro muestras y los botones/estados reales de pago, baneo y asistencia siguen los colores dinámicos de la paleta seleccionada.

El cambio afecta únicamente los colores; no modifica las acciones ni los datos de los expositores.

## Ajustes visuales de las tarjetas

- Se separó 4 px el texto de publicación de su icono.
- Se redujo 4 px el ancho visible del botón para marcar el pago.
- Se ajustó la fila de acciones para que los controles secundarios, incluido borrar, quepan juntos en una sola fila en tarjetas de ancho normal.
- Se redujo un poco más el ancho del botón de pago.
- El botón de pago mantiene el mismo tamaño en los estados “Marcar Pagado” y “Marcar Pendiente”.

## Correcciones de análisis y accesibilidad

- Se consolidaron reglas CSS repetidas y se añadieron las propiedades estándar `line-clamp`.
- Se mejoró el contraste de estados oscuros y botones de notificación, y se respetan las preferencias de movimiento reducido.
- Se reemplazaron transiciones genéricas y simplificaron expresiones de configuración y conversión de color.
- Las pruebas aíslan el código local en un contexto de VM; los valores evaluados son fixtures y expresiones controladas del propio test.

## Validación

- `node test/test_tema.js`
- `node test/test_publicacion.js`
- `node test/test_iconos.js`
- `node test/test_vistas.js`
