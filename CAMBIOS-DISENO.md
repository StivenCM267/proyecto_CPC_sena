# Rediseño app_cpc — resumen de cambios

Referencia: DESIGN.md (Mercury) adaptado a la paleta del proyecto, con **doble superficie**:
marco oscuro (header, hero, footer, sidebar admin, login) + contenido claro (formularios, tablas, tarjetas).

## Sistema de diseño
- `css/main.css`  → tokens (colores, tipografía, radios, espaciado, movimiento), base y botón primario.
- `css/theme.css` → capa de componentes. Se carga **al final** en todas las páginas. Para revertir el rediseño,
  quita ese `<link>`.
- Roles de color: azul = acción · amarillo = resaltado · rojo = alertas · verde = éxito.
- Franja amarillo·azul·rojo = firma de marca (header, footer, login).
- Identidad de rol (simulación): Administrador rojo · Estudiante azul · Cliente amarillo.
- Se conservaron los nombres de variables anteriores (`--blue`, `--yellow`, `--gray-bg`…).

## Correcciones
- `[hidden]` ya no es pisado por `display:flex` (los mensajes de éxito se veían sin enviar nada).
- Carrusel: la transición se restablece tras arrastrar; se evita el arrastre nativo de imágenes; flechas de teclado.
- Íconos inexistentes: `ti-hiking` → `ti-trekking`, `ti-waves` → `ti-wave-sine`.
- Login: Font Awesome reemplazado por Tabler (una sola librería de íconos).
- "s" suelta en index.html eliminada. Hero responsive en móvil.

## Optimización
- `style.css` 117 KB → ~84 KB. Reglas huérfanas retiradas (no borradas) en `css/_archivo/huerfanos.css`.
- Hero: los videos se cargan bajo demanda (activo + siguiente), con foto de respaldo (`imagenes/poster-video*.jpg`).
  Respeta "ahorro de datos" y "reducir movimiento".
- Imágenes: 11 PNG pesados → WebP (referencias actualizadas). Videos sin audio y con `faststart`; `video1` a 30 fps.
- Carpeta `imagenes` 70 MB → 41 MB. Fuentes en una sola petición.

- Videos del hero: están a 848×478; exportarlos a 1280×720, 10–15 s y ≤3 MB cada uno.
- Fotos reales para Seguro y Traslado en el catálogo; textos `alt` descriptivos.

## Segunda ronda
- **BiciLogística eliminada por completo:** CSS, ~300 líneas de JS, paso del tutorial, opción del formulario de
  contacto, enlaces del footer y mención en Leo. Ya no queda ninguna referencia en el proyecto.
- **Logo:** el sello se mostraba deformado en un óvalo de 70×60. Ahora es un círculo perfecto (`imagenes/cpc_logo_sello.webp`,
  recortado y optimizado: 23 KB) sobre disco blanco, en header, footer y admin.
- **Planes destacados:** panel principal oscuro con foto grande + tira de miniaturas como selector (teclado con flechas,
  desplazable en móvil). Usa la imagen del ítem si el admin la cargó.
- **Contacto:** formulario + panel oscuro de canales de atención; FAQ de ancho completo en dos columnas.
  El correo mostrado ahora coincide con el enlace y el footer (caminates.col@gmail.com).
- **Catálogo:** tarjetas horizontales en 2 columnas (de ~560 px de alto a ~250 px), datos en chips, nota opcional plegada,
  banner compacto, filtros fijos al hacer scroll y sin chips duplicados. La búsqueda ya no distingue tildes.

## Pendiente / recomendaciones
- Los ítems de ejemplo del catálogo no tienen foto propia: cárgalas desde el admin (campo imagen) para que las
  miniaturas y tarjetas dejen de repetir la misma imagen.
- Marca: el header dice "Caminantes por Colombia" y el footer "CPC Turismo"; conviene unificar el nombre.

## Tercera ronda: portales y login
- **css/portal.css** (nuevo) reemplaza a `mi-cuenta.css` y `mi-viaje.css`: portada oscura con foto difuminada, navegación lateral
  (pestañas horizontales en móvil), tarjetas planas y diseño de historial.
- **Mi cuenta (Cliente):** tres secciones — Información personal, Seguridad e Historial y reservas.
  Correo y teléfono se editan en línea (validación de formato, correo único y Esc para cancelar). Contraseña: actual, nueva y
  confirmación con medidor de seguridad y checklist de requisitos. "Verificación en dos pasos" queda como diseño estático
  ("Próximamente"). Se puede abrir una sección directo: `mi-cuenta.html#seguridad`.
- **Portal del estudiante:** mismo lenguaje visual, solo lectura. Resumen del viaje (foto del destino), línea de etapas
  calculada con datos reales (inscripción → pagos → boleta → viaje), estado de pagos, servicios y boletas. Mantiene el
  diseño completo aunque no haya datos. Agregar boleta sigue funcionando.
- **Login y registro:** el sello de Caminantes por Colombia reemplaza al ícono "CAMINANTES·CO"; fondo con foto de San Andrés
  difuminada y transparencia (`imagenes/fondo-borroso.webp`, 5 KB, ya desenfocada para no usar `filter: blur` en vivo);
  panel lateral translúcido. Se corrigió el texto de la casilla de términos.
- **Cuentas de prueba del login:** ahora buscan el correo vigente por id, así que siguen funcionando si un cliente cambia su correo.
- Nota: en este proyecto los cambios se guardan en los JSON de `/data` (vía el servidor). La contraseña nueva se guarda en
  `usuarios.json` tal cual, igual que en el registro (hay un TODO para hashearla en un backend real). "Restablecer datos"
  desde el admin devuelve todo al estado inicial.

## Cuarta ronda: planes armados, detalle, armador y reserva
**Nuevas páginas**
- `plan.html?id=ID` — detalle estilo agencia: galería con visor, itinerario día a día, qué incluye / no incluye,
  alojamiento, actividades, transporte y tarjeta de reserva fija (barra inferior con precio en móvil).
- `armar-plan.html` — "Arma tu propio plan": destino, días, personas y habitaciones; luego hotel, transporte, actividades y
  extras. Calcula cantidades (noches × habitaciones, vehículos ida y vuelta, personas…) y muestra el total en vivo.
  Con `?plan=ID` parte de un plan existente para personalizarlo.
- `reservar.html` — reemplaza al panel lateral "Mi cotización": selección editable, fecha de salida, datos (con sesión o
  como invitado), pago (total · abono 30% · reservar y pagar después), código de descuento y confirmación.
- `catalogo.html` — ahora abre en **Planes armados** (tarjetas con foto, qué incluye y precio "desde") y, en las pestañas,
  hoteles, actividades, transporte y extras sueltos. Incluye el acceso "¿Quieres armar tu propio plan?".

**Código**
- `js/cpc-shop.js` (nuevo): motor único de catálogo + carrito + precios + reserva, compartido por las páginas nuevas.
  Mantiene la clave `cpc_cotizacion_v1` y su forma, así que un carrito anterior sigue valiendo.
  `confirmar()` es el único punto que persiste (cotización, venta, reservas, abono, boleta): reemplazar por la API real.
- `catalogo.js` pasó de 1.207 a ~550 líneas (se eliminó el carrito duplicado y el panel lateral).
- `css/viajes.css` (nuevo). El banner de página se movió de `catalogo.css` a `viajes.css`.
- El carrito aparece en el header de todas las páginas, con contador.

**Reservas con y sin cuenta**
- Con sesión: reserva a nombre de la cuenta; aparece en Mi cuenta.
- Sin sesión: se crea una cuenta "invitado" (`es_invitado: true`, sin contraseña, rol cliente). Al terminar puede crear su
  contraseña (inicia sesión sola) o registrarse después con el mismo correo y reclamar la cuenta.
- Si el correo ya tiene cuenta normal, se pide iniciar sesión (`login.html?next=reservar.html` vuelve a la reserva).
- Pago simulado: no se cobra ni se piden datos de tarjeta. Pago total → venta Pagada + boleta; abono → Parcial + abono del
  30%; después → Pendiente. Los planes descuentan cupos de verdad.

**Datos de ejemplo nuevos** (editables desde el admin; `data/` y `data/_seed/`)
- Destinos: San Andrés, Santa Marta y Eje Cafetero. Planes: Cartagena Playas y Barú, San Andrés Paraíso, Santa Marta y
  Sierra Nevada, Eje Cafetero Esencial (+ el plan Cartagena Histórica enriquecido), con sus hoteles, actividades y traslados.
  Precios e itinerarios son de demostración. Las fotos reutilizan las del proyecto.
- El admin ahora edita, en cada plan: actividades y transporte incluidos, galería, itinerario, qué incluye y qué no incluye.

## Quinta ronda: menos íconos, más profesionalismo
Se midió con una auditoría automática (íconos de librería + SVG en línea visibles por página) y se aplicó una política:
**un ícono se queda solo si identifica, acciona o indica un estado.** Se quitaron los que repetían lo que el texto ya dice.

| Página | Antes | Ahora |
|---|---|---|
| Home | 76 | 22 |
| Catálogo (planes) | 57 | 6 |
| Detalle del plan | 51 | 17 |
| Reserva | 34 | 14 |
| Login | 39 | 22 |
| Mi cuenta | 30 | 10 |
| Portal del estudiante | 31 | 14 |
| Admin | 29 | 24 |

- **Se conservan:** navegación (menú del admin y de los portales, carrito y cuenta del header), flechas del carrusel, cerrar,
  redes sociales y canales de contacto, métodos de pago, incluido / no incluido, pasos de la línea de tiempo, validaciones y
  avisos, y los íconos dentro de campos de formulario.
- **Se quitaron:** íconos al lado de botones con texto, en chips y datos, en etiquetas de formulario, en títulos de sección,
  en pestañas de filtro, en pies de página, flechas decorativas y la decoración del newsletter.
- **Etiquetas innecesarias:** los "eyebrows" sobre cada título de sección (NUESTROS PLANES, CONTÁCTANOS…), los tags duplicados
  de las tarjetas de información (HISTORIA, MISIÓN…), la insignia de tipo en cada tarjeta de servicio (ya lo dice la pestaña) y
  la fila "O escríbenos directo" (repetía los canales de contacto).
- Las estrellas del hotel pasaron de 4 íconos a texto ("4 estrellas"); la lista "incluye" de las tarjetas de plan es ahora
  una línea de texto; los pasos de "Cómo funciona tu reserva" van numerados.
- Se verificó que ningún ícono quede sin glifo (todos renderizan).
