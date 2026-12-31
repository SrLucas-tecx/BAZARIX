# BAZARIX: contexto y funcionamiento

## ¿Qué es?

BAZARIX es una aplicación web para organizar bazares, ferias y eventos temporales desde un solo lugar. Ayuda a quienes organizan a preparar el evento, coordinar expositores y equipo, controlar pagos y gastos, distribuir mesas y revisar el avance durante el evento.

La app permite administrar varios bazares. Cada uno tiene su propia ficha y datos; se puede cambiar de bazar desde el selector de la navegación.

## ¿Para qué sirve?

- **Preparar el evento:** guardar fechas, lugar, responsables, tareas, compras y actividades.
- **Administrar expositores:** registrar negocios, categorías, ubicación, contacto, participación y estado de pago.
- **Controlar finanzas:** revisar pagos, costos y gastos del evento.
- **Organizar el espacio:** diseñar el plano, agregar mesas y elementos, y consultar la asistencia relacionada.
- **Dar seguimiento:** consultar métricas, gráficas y alertas.
- **Compartir y conservar información:** usar respaldos y exportar datos o reportes cuando estén disponibles en la pantalla.

## Secciones principales

### Secciones generales

Están disponibles incluso si todavía no se ha abierto un bazar:

- **Inicio:** acceso inicial y resumen de bazares.
- **Mis Bazares:** crear, abrir, editar y administrar bazares.
- **Comparar Bazares:** comparar información entre bazares.
- **Expositores guardados:** reutilizar registros guardados.
- **Catálogos:** mantener categorías y características.
- **Configuración:** apariencia, interfaz, almacenamiento, equipo y privacidad.

### Al abrir un bazar

Se muestra la navegación específica de ese bazar:

- **Panel del bazar y Expositores.**
- **Planeación:** staff, tareas, compras, minuto a minuto, actividades extra y asistencia de expositores.
- **Finanzas:** control de pagos y costos del evento.
- **Evento en vivo:** plano y herramientas del día del evento.
- **Monitoreo:** métricas, gráficas y alertas.

Si no hay un bazar activo, las pantallas que dependen de uno no se muestran como si tuvieran datos. Primero hay que crear o abrir un bazar.

## Cómo funciona por dentro

- **Interfaz:** [index.html](../index.html) es la entrada. [js/bootstrap.js](../js/bootstrap.js) carga los fragmentos de interfaz y los módulos de JavaScript.
- **Pantallas:** el HTML de las secciones y ventanas vive en [partials/secciones.html](../partials/secciones.html) y [partials/modales.html](../partials/modales.html).
- **Datos:** [js/state.js](../js/state.js) mantiene el estado de la aplicación y [js/storage.js](../js/storage.js) decide cómo cargarlo y guardarlo.
- **Estilos:** [css/Styles.css](../css/Styles.css) define los estilos generales; los demás archivos de [css/](../css/) separan el diseño del plano, la adaptación a pantallas y la configuración.
- **PWA y caché:** [manifest.webmanifest](../manifest.webmanifest) describe la aplicación instalable y [sw.js](../sw.js) administra la caché de recursos para que la interfaz pueda abrir con conectividad limitada.

### Almacenamiento

En **Configuración → Datos y equipo** se elige el modo:

- **Local:** los datos se guardan en el dispositivo y navegador donde se usa BAZARIX. No se comparten automáticamente con otras personas.
- **Equipo:** puede conectar la aplicación con una hoja de Google mediante Google Apps Script. Permite compartir bazares con miembros, roles y permisos; necesita completar la configuración del servidor descrita en [server/INSTRUCCIONES.md](../server/INSTRUCCIONES.md).

Los modos Local y Equipo mantienen conjuntos de datos separados. En modo Equipo, las operaciones y permisos también se validan en el servidor. Las imágenes del logo, de expositores y del fondo del plano permanecen en el dispositivo donde se agregaron; no se suben a la hoja de Google.

## Apariencia y paletas

La pantalla **Configuración → Apariencia** permite elegir modo claro, oscuro o automático, una paleta predeterminada o colores propios.

Cada paleta define tres colores base:

- **Fondo:** color de referencia para derivar fondos y superficies. En la paleta Original se conserva el fondo predeterminado.
- **Principal:** acento de botones, selección y otros elementos destacados.
- **Resaltado:** segundo acento para detalles y estados.

BAZARIX deriva tonalidades claras y oscuras y calcula el color del texto para mantener legibilidad. Por eso, un color principal puede ajustarse ligeramente al aplicarlo. Los códigos de la tabla son los valores base definidos por la aplicación; “Muestras” enumera los colores que aparecen en la tarjeta de vista previa.

| Paleta | Fondo | Principal | Resaltado | Muestras de la tarjeta |
|---|---|---|---|---|
| Original (verde azulado) | Predeterminado | `#0d9488` | `#f59e0b` | `#0d1f22`, `#0d9488`, `#f59e0b` |
| Atardecer | `#025464` | `#E57C23` | `#E8AA42` | `#025464`, `#E57C23`, `#E8AA42`, `#F8F1F1` |
| Océano | `#093C5D` | `#6FD1D7` | `#5DF8D8` | `#093C5D`, `#3B7597`, `#6FD1D7`, `#5DF8D8` |
| Menta y pino | `#124170` | `#67C090` | `#AAFFC7` | `#124170`, `#215B63`, `#67C090`, `#AAFFC7` |
| Orquídea | `#542177` | `#D552A3` | `#98E8DE` | `#542177`, `#8E1EA2`, `#D552A3`, `#98E8DE` |
| Lavanda rosa | `#392467` | `#A367B1` | `#FFD1E3` | `#392467`, `#5D3587`, `#A367B1`, `#FFD1E3` |
| Neón frambuesa | `#241468` | `#EA1179` | `#F79BD3` | `#241468`, `#9F0D7F`, `#EA1179`, `#F79BD3` |
| Medianoche | `#1e1b4b` | `#6366f1` | `#fbbf24` | `#1e1b4b`, `#6366f1`, `#fbbf24` |
| Grafito | `#374151` | `#3b82f6` | `#f59e0b` | `#374151`, `#3b82f6`, `#f59e0b` |
| Azul y borgoña | `#293865` | `#843054` | `#8BCCB9` | `#293865`, `#843054`, `#8BCCB9`, `#C4FFE6` |
| Violeta y turquesa | `#4E1F6E` | `#3E3E75` | `#45A9A9` | `#4E1F6E`, `#3E3E75`, `#45A9A9`, `#98E8DE` |
| Neón eléctrico | `#0079FF` | `#00DFA2` | `#F6FA70` | `#0079FF`, `#00DFA2`, `#F6FA70`, `#FF0060` |
| Pop nocturno | `#000000` | `#9929EA` | `#FF5FCF` | `#000000`, `#9929EA`, `#FF5FCF`, `#FAEB92` |
| Neón tropical | `#00E0BA` | `#91008D` | `#FF3483` | `#00E0BA`, `#91008D`, `#FF3483`, `#FFCF00` |
| Cielo pastel | `#F8F6E3` | `#97E7E1` | `#6AD4DD` | `#F8F6E3`, `#97E7E1`, `#6AD4DD`, `#7AA2E3` |

Las paletas y sus valores provienen de [js/tema.js](../js/tema.js). En Configuración también se pueden editar los tres colores base y restablecer la paleta Original.
