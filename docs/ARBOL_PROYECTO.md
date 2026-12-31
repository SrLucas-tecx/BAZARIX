# Estructura del proyecto BAZARIX

Mapa de carpetas y archivos principales del proyecto. Se omiten `.git/` y `node_modules/` porque son metadatos de Git y dependencias instaladas, no código fuente de la aplicación.

```text
BAZARIX/
├── index.html                 # Entrada de la aplicación; contiene la interfaz y carga CSS/JavaScript
├── IMAGENS SVG/               # Símbolo y nombre transparentes, icono de pestaña y portada social
├── manifest.webmanifest       # Metadatos de instalación PWA
├── sw.js                      # Service worker: caché y funcionamiento sin conexión
├── _headers                   # Cabeceras HTTP del hosting
├── LEEME.txt                  # Nota de entrega/configuración
├── listar_emojis.cmd          # Acceso en Windows a la herramienta de inventario de emojis
├── .gitignore                 # Archivos que Git debe ignorar
├── css/
│   ├── Styles.css             # Estilos base y componentes generales
│   ├── plano.css              # Plano, paneles y tarjetas de expositores
│   ├── responsive.css         # Adaptaciones a tamaños de pantalla
│   ├── permisos.css           # Indicadores y estados de permisos
│   ├── admin.css              # Interfaz de administración
│   ├── iconos.css             # Estilos de iconos
│   ├── vistas.css             # Vistas de expositores
│   ├── tema.css               # Pantalla de configuración y paletas
│   ├── botones.css            # Estilos de botones (archivo presente)
│   └── presets/
│       └── botones_suaves.css # Preset opcional de botones; no se carga por defecto
├── js/
│   ├── init.js                # Inicialización de la aplicación
│   ├── state.js               # Estado compartido
│   ├── storage.js             # Persistencia local
│   ├── sync_rows.js           # Sincronización de datos por filas
│   ├── team_core.js           # Funciones centrales del modo Equipo
│   ├── utils.js               # Utilidades comunes
│   ├── ui.js                  # Navegación y actualización de interfaz
│   ├── dialogs.js             # Diálogos
│   ├── modales.js             # Modales de la aplicación
│   ├── tema.js                 # Paletas, modo y preferencias visuales
│   ├── config.js               # Pantalla de Configuración
│   ├── bazaars.js              # Gestión de bazares
│   ├── expositores.js          # Gestión de expositores
│   ├── categorias.js           # Categorías
│   ├── responsables.js         # Responsables
│   ├── eventos.js              # Eventos
│   ├── evento_dia.js           # Vista de evento por día
│   ├── evento_ficha.js         # Ficha del evento
│   ├── finanzas.js             # Finanzas y pagos
│   ├── costos.js               # Costos
│   ├── mesas.js                # Mesas y distribución
│   ├── canvas.js               # Plano interactivo
│   ├── canvas_helpers.js       # Ayudantes del plano
│   ├── charts.js               # Gráficas
│   ├── metricas.js             # Métricas
│   ├── checklist.js            # Listas de verificación
│   ├── tareas.js               # Tareas
│   ├── compras.js              # Compras
│   ├── invitados.js            # Invitados
│   ├── asistencia.js           # Asistencia
│   ├── alertas.js               # Alertas
│   ├── historial.js             # Historial
│   ├── equipo.js                # Gestión de integrantes y roles
│   ├── permisos.js              # Control de permisos
│   ├── admin.js                 # Administración
│   ├── privacidad.js            # Avisos y opciones de privacidad
│   ├── backup.js                # Respaldos
│   ├── pdf.js                   # Exportación a PDF
│   ├── export_excel.js          # Exportación a Excel
│   ├── plantillas.js            # Plantillas
│   ├── extras.js                # Funciones complementarias
│   ├── emojis.js                # Manejo de emojis
│   ├── iconos.js                # Renderizado de iconos
│   └── iconos_data.js           # Datos de iconos
├── server/
│   ├── Core.gs                  # Lógica del servidor de Google Apps Script
│   ├── Sheet.gs                 # Integración con Google Sheets
│   └── INSTRUCCIONES.md         # Configuración del servidor
├── tools/
│   ├── listar_emojis.js         # Inventario de emojis usados
│   ├── generar_iconos.js        # Generación de recursos de iconos
│   └── prueba_arranque.js       # Prueba de arranque de la aplicación
├── test/                       # Pruebas automatizadas
│   ├── test_admin.js
│   ├── test_auth.js
│   ├── test_equipo.js
│   ├── test_extras.js
│   ├── test_iconos.js
│   ├── test_permisos.js
│   ├── test_publicacion.js
│   ├── test_storage.js
│   ├── test_sync.js
│   ├── test_graficas.js
│   ├── test_tema.js
│   └── test_vistas.js
├── docs/
│   ├── BAZARIX.md              # Contexto, funcionamiento y catálogo de paletas
│   ├── ARBOL_PROYECTO.md        # Este mapa de carpetas y archivos
│   ├── CAMBIOS_RECIENTES.md     # Resumen de cambios funcionales y visuales
│   └── CHECKLIST_PUBLICACION.md # Verificaciones manuales antes de publicar
└── presets/                     # Carpeta vacía en el estado actual del proyecto
```

## Cómo orientarse

- **Interfaz:** empieza en `index.html`; ahí se enlazan las hojas de estilo y se cargan los módulos de `js/`.
- **Estilos:** `css/` separa los estilos generales, el plano, las vistas, permisos, administración e iconos. `css/presets/` contiene estilos opcionales.
- **Servidor:** `server/` contiene el código para Google Apps Script y su guía de configuración.
- **Calidad y utilidades:** `test/` contiene pruebas automatizadas; `tools/` contiene scripts de apoyo.
- **PWA:** `manifest.webmanifest`, `sw.js` y `_headers` gestionan instalación, caché y configuración del hosting.
