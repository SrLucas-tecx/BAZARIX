# Lista de verificación antes de publicar (en navegador y celular REALES)

Nada de esto se ha probado todavía fuera de simulaciones en Node. Marca lo que pruebes y anota qué falló.

## 1. Servidor (Google)
- [ ] Pegar `Core.gs` y `Sheet.gs`, **Preparar hoja**, publicar, conectar como dueño.
- [ ] «Probar conexión» dice conectado como dueño.
- [ ] **Hacer respaldo ahora** crea la copia en «BAZARIX respaldos»; **Activar respaldo semanal** crea el activador (Apps Script → Activadores) y no se duplica al activarlo dos veces.
- [ ] Crear bazar, subir datos y ver las filas en la pestaña `Datos`.

## 2. Equipo (dos navegadores o dos personas)
- [ ] Dueño genera código de creación → persona B crea su bazar y queda admin.
- [ ] Admin genera invitación → persona C entra como **Vista**.
- [ ] Vista **no** puede editar (los botones se ocultan y, si fuerza algo, aparece 🔒 y se deshace).
- [ ] Como Vista, abrir un expositor y un responsable: **teléfono y correo salen vacíos**; el admin sí los ve.
- [ ] Dar a un rol «Ver teléfonos y correos»: tras recargar los ve (y el Cajero marca pago sin borrar el teléfono).
- [ ] Asignar rol Cajero: puede marcar pagos y caja, no renombrar expositores.
- [ ] Cambios de A aparecen en B en ≤ 10 s; sin parpadeos mientras B escribe.
- [ ] **🛡️ Administración**: estados (🟢 / ⚪ / 🕓 / ⛔), filtros, CSV, actividad, códigos, pestaña del dueño.
- [ ] Suspender a C → a la siguiente consulta pierde acceso; reactivar → vuelve con el mismo token.
- [ ] Quitar a C del bazar → el bazar desaparece de su dispositivo.

## 3. Sin conexión y PWA (necesita HTTPS)
- [ ] Abrir la app con internet una vez, apagar la red, recargar: **abre**.
- [ ] Editar sin red → indicador «Sin conexión»; al volver, sube solo.
- [ ] Subir una versión nueva: al recargar con internet se ve la nueva (no la vieja).
- [ ] Instalar: Chrome Android (*Instalar app*) y Safari iPhone (*Agregar a inicio*); abre en pantalla completa.
- [ ] Sin errores rojos en la consola (F12) y sin avisos de CSP en modo «Report-Only».

## 4. Pantallas y dispositivos
- [ ] Chrome escritorio, Chrome Android, Safari iPhone.
- [ ] Menú, modales (hoja inferior en celular), tablas con scroll horizontal.
- [ ] **Plano táctil**: mover mesa, zoom con dos dedos, doble toque para editar.
- [ ] Exportar PDF del plano, recibo PDF y Excel (.xlsx) descargan y abren bien.
- [ ] Modo claro y oscuro.
- [ ] **Configuración (engrane junto a Catálogos):** abre con sus 3 pestañas (Apariencia, Interfaz, Datos y equipo); en celular el engrane muestra su nombre en el menú.
- [ ] **Paletas:** cada una de las 11 se aplica al instante (fondos, tarjetas, botones, pestañas, plano) en modo claro y oscuro; el texto de los botones se lee en todas; la elegida sigue al recargar.
- [ ] **Colores propios:** Fondo, Principal y Resaltado cambian la interfaz en vivo sin cerrarse el selector; «Restablecer colores» vuelve al diseño original exacto.
- [ ] **Modo Automático** sigue el claro/oscuro del dispositivo. Tamaño de texto y Densidad se notan y se recuerdan al recargar.
- [ ] El engrane ⚙️ rápido del menú sigue cambiando el color principal y el modo.
- [ ] **Vistas de Expositores:** Tarjetas, Compacta, Lista y Tabla; la elegida se recuerda al recargar; filtros, búsqueda y orden funcionan en todas.
- [ ] **«Ver más»** (Compacta/Lista): abre la tarjeta completa; Marcar pagado/Checklist/Recibo funcionan dentro; el editor y el checklist se abren ENCIMA; en celular se ve bien.
- [ ] **Iconos (Lucide):** botones, menús, avisos, tarjetas de métricas y puntos de estado (🟢/⚪) se ven como iconos y no se cortan; en modo claro y oscuro.
- [ ] Los emojis que elige el usuario (categorías, características, selector de emojis) siguen siendo emojis; las opciones de listas desplegables y los PDF también.
- [ ] Un bazar nuevo, el modal de expositor y la pantalla Administración se ven bien tras repintarse (sin emojis "parpadeando").

## 5. Privacidad y accesos
- [ ] El aviso aparece una vez por dispositivo en modo Equipo y reabre desde el pie de página.
- [ ] Ninguna clave ni URL de script en el repositorio público.
- [ ] La carpeta de respaldos **no** está compartida.

## 6. Piloto
- [ ] Probar con el grupo real (≥ 5 personas a la vez) y revisar lentitud o errores `BUSY`.
