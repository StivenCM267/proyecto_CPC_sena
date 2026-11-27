# Plan por fases y decisiones pendientes — Caminantes por Colombia (CPC)

> Este documento es la versión **detallada**: mezcla las reglas con el estado de cada fase, las decisiones pendientes y las limitaciones. Las reglas, solas y una por una, están en `REGLAS_DE_NEGOCIO.md`.

> **Para qué sirve este documento:** explicar, en palabras simples, qué reglas sigue el sistema (cuánto se cobra, quién puede hacer qué, cuándo se descuentan cupos, etc.) y **en qué fase del proyecto** se implementa cada una.
>
> **Última actualización:** 18 de noviembre de 2026
> **Estado:** Fases 0 a 5 hechas. La simulación ya no existe: todo el sistema usa el backend y MySQL. Las decisiones de la sección 7 se aplicaron con la recomendación indicada.

---

## 1. Cómo leer este documento

Cada regla tiene una marca:

| Marca | Significado |
|---|---|
| ✅ **Hecha** | Ya funciona en el backend y está probada (Fases 0 a 2). |
| 🔵 **Obligatoria** | Debe ir en el backend. Se implementa en la fase indicada. |
| 🟡 **Después** | Es buena idea, pero no hace falta ahora. No bloquea nada. |
| ⛔ **No se hace** | Queda fuera del alcance del proyecto por ahora. |

**La regla de oro:** el navegador **nunca** decide dinero, cupos ni permisos. El navegador solo *pide* ("quiero 2 cupos de este plan"); el servidor *decide* y calcula. Si una regla toca plata, plazas o permisos, vive en el backend.

---

## 2. Las 10 reglas más importantes (resumen de una página)

1. **El servidor calcula los precios.** El navegador solo envía qué servicios y cuántos.
2. **El precio se congela.** Si mañana cambia el precio de un plan, las ventas ya hechas no cambian.
3. **IVA del 5 %** sobre el valor después del descuento.
4. **Un solo código de descuento por cotización.**
5. **Solo los planes tienen cupos**, y los cupos se descuentan de forma segura (dos personas no pueden tomar el último cupo a la vez).
6. **El estado de la venta es automático:** Pendiente → Parcial → Pagada, según lo abonado. Nadie lo escribe a mano.
7. **Los abonos nunca superan el total** y **no se borran** (son historial de dinero).
8. **Solo se cancela una venta que no tiene abonos.**
9. **Nada se elimina:** lo que ya no se usa se inactiva o se cancela.
10. **Cada quien ve lo suyo:** el cliente y el estudiante ven solo sus cosas; el personal (empleado y admin) ve todo lo que su rol permite.

---

## 3. Glosario

| Palabra | Qué significa |
|---|---|
| **Servicio** | Cualquier cosa que se vende: plan, hotel, actividad, transporte o extra. Vive en `catalogo_items`. |
| **Plan** | Paquete turístico. Es el **único** servicio que tiene **cupos**. |
| **Cupo** | Número de plazas disponibles de un plan. |
| **Cotización** | Lista de servicios con cantidades y precios calculados, *antes* de comprar. Puede estar **abierta** (guardada para retomar) o **confirmada** (ya se convirtió en venta). |
| **Detalle** | Una línea de la cotización: servicio, cantidad, precio unitario y descuento. |
| **Venta** | La compra hecha a partir de una cotización. En pantalla se llama **"reserva"**. Una cotización tiene como máximo **una** venta. |
| **Reserva** (tabla `reservas`) | Una fila **por cada línea** de la venta, con fecha de inicio, fecha de fin y estado (*confirmada* o *cancelada*). No es lo mismo que la "reserva" que ve el cliente en pantalla (que es la venta). |
| **Abono** | Un pago, parcial o total, que se registra contra una venta. |
| **Boleta** | Código que el cliente o estudiante registra (por ejemplo `CPC-2026-000123`). |
| **Personal** | Los usuarios con rol **empleado** o **admin**. |

---

## 4. El recorrido completo, de la idea al pago

```
1. COTIZAR      El visitante arma su plan (servicios + cantidades).
                El sistema calcula subtotal, descuento, IVA y total.
                        │
2. GUARDAR      (Opcional) Guarda la cotización → queda "abierta".
                No descuenta cupos y no necesita fecha.
                        │
3. RESERVAR     Elige una fecha futura. Se crean juntos, o ninguno:
                cotización "confirmada" + venta "Pendiente" +
                detalles + una reserva por línea. Se descuentan cupos.
                        │
4. PAGAR        El personal registra abonos. El estado cambia solo.
                        │
5. CIERRE       Pagada (fin feliz)  ó  Cancelada (si no había abonos).
```

**Estados de una venta:**

```
              primer abono (menor al total)        abonos = total
  Pendiente ───────────────────────────► Parcial ───────────────► Pagada
      │                                                              ▲
      │            un solo abono por el total completo               │
      ├──────────────────────────────────────────────────────────────┘
      │
      └── cancelar (solo si NO hay abonos) ──► Cancelada  (final, no se reactiva)
```

---

## 5. Reglas que YA están implementadas (Fases 0 a 4) ✅

### 5.1 Cuentas y sesión

| # | Regla | Por qué |
|---|---|---|
| ✅ U1 | La contraseña se guarda **cifrada** (argon2id), nunca en texto. Mínimo 8 caracteres. | Si se filtra la base de datos, las contraseñas no se pueden leer. |
| ✅ U2 | El **correo** es único. El **documento** (tipo + número) también es único. | Evita cuentas duplicadas. |
| ✅ U3 | El registro público solo crea **cliente** o **estudiante**. Nunca admin ni empleado. | Nadie puede darse permisos a sí mismo. |
| ✅ U4 | Es **estudiante** quien elige colegio y curso al registrarse. El colegio debe estar **activo** y el curso debe pertenecer a ese colegio. | Los planes de grado se asocian a un colegio real. |
| ✅ U5 | Los admin y empleados los crea **un admin** (desde el panel o la base de datos). | Control de quién entra al panel. |
| ✅ U6 | Si el correo o la contraseña fallan, el mensaje es **el mismo** ("Correo o contraseña incorrectos"). | No revela si un correo está registrado. |
| ✅ U7 | Un usuario **inactivo o bloqueado** no puede iniciar sesión. | Forma de "dar de baja" sin borrar. |
| ✅ U8 | La sesión (token) dura **2 horas**. | Limita el daño si alguien roba un token. |
| ✅ U9 | En cada petición se **vuelve a consultar el rol** en la base de datos, no se confía en el token. | Si a alguien le quitan el rol, pierde el acceso al instante. |
| ✅ U10 | Un admin **no puede cambiarse su propio rol**. | Siempre queda al menos un admin. |

### 5.2 Permisos por rol

Definidos en `backend/src/config/permisos.js` (es la **única fuente**: el backend la usa para autorizar y el frontend la recibe al iniciar sesión).

| Sección | Cliente / Estudiante | Empleado | Admin |
|---|---|---|---|
| Usuarios | — | — | ver, crear, editar |
| Destinos, colegios, cursos | — | ver | ver, crear, editar |
| Catálogo de servicios y servicios adicionales | — | ver | ver, crear, editar |
| Códigos de descuento | — | ver | ver, crear, editar |
| Cotizaciones, ventas, reservas, abonos, boletas | solo lo propio | ver, crear, editar | ver, crear, editar |
| Estados, métodos de pago, roles | — | — | ver, crear, editar |
| **Eliminar** (cualquier cosa) | — | — | — |

> Nota: hoy las secciones de ventas, reservas, abonos y boletas todavía viven en la simulación del navegador. La restricción real en el servidor llega con la Fase 4.

### 5.3 Catálogos y servicios

| # | Regla | Por qué |
|---|---|---|
| ✅ G1 | **Nada se elimina.** Lo que ya no se usa se **inactiva** (estado). | Las ventas viejas siguen necesitando esos datos para mostrar su historial. |
| ✅ G2 | Los nombres no se repiten: destino, colegio, método de pago, estado, servicio dentro de su tipo, curso dentro de su colegio. | Evita confusiones y duplicados. |
| ✅ G3 | Un colegio **inactivo** desaparece del formulario de registro (con sus cursos) y no acepta nuevas inscripciones. | Controla qué colegios están vigentes. |
| ✅ G4 | El **tipo de un servicio no se puede cambiar** (un hotel no se vuelve plan). Se crea uno nuevo y se inactiva el anterior. | Cada tipo guarda datos distintos. |
| ✅ G5 | Un **plan** solo puede incluir un hotel que sea HOTEL, un transporte que sea TRANSPORTE y actividades que sean ACTIVIDAD. | Evita planes con referencias absurdas. |
| ✅ G6 | Rangos válidos: precio ≥ 0 (máximo 2 decimales), estrellas 1 a 5, duración del plan ≥ 1 día, cupos ≥ 0. | Datos coherentes. |
| ✅ G7 | Si al guardar un servicio falla algo a la mitad, **no queda nada guardado** a medias. | Todo o nada. |
| ✅ G8 | Los estados con **ID 1** ("Activo" de usuarios y colegios) los usa el código. Se pueden renombrar, pero no cambiar su sentido. | El sistema depende de ellos. |

### 5.4 Cotizar y descuentos (Fase 3)

> **Cómo funciona hoy:** cuando el visitante arma su plan, el navegador solo envía *qué servicios y cuántos* (y un código si tiene). El **servidor** busca los precios en la base de datos y calcula todo. Está en `backend/src/cotizaciones/` y las constantes (IVA, límites) en `backend/src/config/negocio.js`.

| # | Regla | Por qué / ejemplo |
|---|---|---|
| ✅ P1 | El servidor calcula **todo** el dinero. El navegador **nunca** envía precios ni totales; si los envía, se ignoran. | Evita que alguien manipule un precio desde el navegador. |
| ✅ P2 | **Subtotal** = suma de (precio × cantidad) de cada línea. | |
| ✅ P3 | **Descuento** = subtotal × porcentaje del código. | |
| ✅ P4 | **IVA** = (subtotal − descuento) × 5 %. | |
| ✅ P5 | **Total** = subtotal − descuento + IVA. | |
| ✅ P6 | Cada cifra se **redondea a 2 decimales** en cada paso. | Evita diferencias de centavos. |
| ✅ P7 | La *unidad de venta* (por persona, por noche, por día, único) es **informativa**: el sistema **no multiplica solo**; la cantidad ya incluye personas o noches. | Ej.: 2 noches de hotel = cantidad 2. |
| ✅ D1 | **Un solo código** por cotización. Mayúsculas y espacios sobrantes no importan (`prom11 ` = `PROM11`). | |
| ✅ D2 | Un código que no existe, o que está **inactivo**, da el error "Código de descuento inválido". | |
| ✅ D3 | El descuento es un **porcentaje del subtotal**. Se guarda como fracción: `0.10` = 10 % (máximo `1` = 100 %). | Si alguien escribe `10` por error, el sistema lo rechaza con un mensaje claro. |
| ✅ D4 | El descuento se **reparte proporcionalmente** entre las líneas; la última absorbe el redondeo. La suma de las partes siempre da el descuento exacto. | Cada línea de la venta guardará su parte. |
| ✅ D5 | Un código tiene: **texto** (3 a 30 caracteres: letras, números, guion y guion bajo; se guarda en mayúsculas), **porcentaje** y **estado** (activo/inactivo). | |
| ✅ D6 | El **admin** crea, edita e inactiva códigos desde el panel; el empleado solo los ve. **Los códigos no se publican:** el sitio nunca puede pedir la lista completa. | Solo quien conoce el código puede usarlo. |
| ✅ C1 | Una cotización tiene **entre 1 y 50 servicios**; cada cantidad es un **entero de 1 a 999**; el mismo servicio **no se repite** (se sube la cantidad). | |
| ✅ C2 | Solo se cotizan servicios **activos**. | |
| ✅ C3 | Un plan no se puede cotizar por más de sus **cupos disponibles**. Cotizar no descuenta cupos; eso pasa al reservar (Fase 4). | |

**Ejemplo con números reales:**

| Servicio | Cantidad | Precio | Total |
|---|---|---|---|
| Plan (id 2) | 2 | $550.000 | $1.100.000 |
| **Subtotal** | | | **$1.100.000** |
| Descuento código `PROM11` (10 %) | | | −$110.000 |
| Base para IVA | | | $990.000 |
| IVA 5 % | | | +$49.500 |
| **Total** | | | **$1.039.500** |

> **Desde la Fase 4** las reservas también las calcula y guarda el servidor (ya no hay doble cálculo). Se comprobó con 300 cotizaciones aleatorias que el servidor y la simulación original daban las mismas cifras.

---

## 6. Reglas de la Fase 4 (cotizaciones guardadas y ventas) ✅

### 6.1 Cotizaciones guardadas (Fase 4) ✅

> **Por qué esto se hizo junto con las ventas:** una cotización guardada comparte tablas y reglas con las ventas (detalles, cupos, estado). Migrarlas por separado habría obligado a mantener un "puente" frágil entre dos fuentes de datos. Se migraron **juntas** y con transacciones.

| # | Regla | Por qué / ejemplo | Estado |
|---|---|---|---|
| P8 | **El precio se congela:** al guardar una cotización o una venta se copia el precio unitario en el detalle. Si el catálogo cambia después, lo ya cotizado o vendido **no cambia**. | Un cliente no puede ver su total subir sin avisar. | ✅ Hecha |
| P9 | El porcentaje de IVA (19) se guarda **dentro de cada cotización**. | Si la ley cambia, las cotizaciones viejas conservan su cálculo. | ✅ Hecha |
| C4 | Una cotización **guardada** queda en estado *abierta*: no descuenta cupos, no pide fecha. Solo la ven su dueño y el personal. | | ✅ Hecha |
| C5 | Una cotización abierta puede convertirse en venta **una sola vez**; después queda *confirmada* y no se reutiliza. | | ✅ Hecha |
| C6 | El **destino principal** de la cotización es el del primer servicio que tenga destino (los extras, como seguros, no tienen). | | ✅ Hecha |
| C7 | Vencimiento automático de cotizaciones abiertas (por ejemplo, a los 30 días). | | 🟡 Después |
| D7 | Códigos con fechas de vigencia, tope de usos, por colegio o por rol, o de monto fijo. | | 🟡 Después |

### 6.2 Ventas, cupos, abonos y cancelaciones (Fase 4) ✅

#### Ventas (reservas)

| # | Regla | Estado |
|---|---|---|
| V1 | Para reservar hay que **tener sesión iniciada**. (Reservar como invitado, sin cuenta, se decide aparte: ver Q1.) | ✅ Hecha |
| V2 | La **fecha de viaje debe ser posterior a hoy**. | ✅ Hecha |
| V3 | Al reservar se crean **juntos, o ninguno**: cotización confirmada, venta *Pendiente*, detalles y una reserva (*confirmada*) por cada línea. | ✅ Hecha |
| V4 | Una cotización solo puede tener **una** venta. | ✅ Hecha |
| V5 | La **preferencia de pago** (pagar después / abono del 30 % / pago total) es solo una intención: **no cobra nada** ni cambia el estado. | ✅ Hecha |
| V6 | El **personal** puede crear una venta a nombre de un cliente a partir de una cotización abierta. | ✅ Hecha |
| V7 | Si quien compra es **estudiante**, la venta guarda su **colegio** (para saber a qué colegio pertenece el viaje de grado). | ✅ Hecha |
| V8 | El **estado de la venta es automático** (ver regla A4). Lo único que se puede hacer "a mano" es **cancelar**. | ✅ Hecha |
| V9 | Cada cliente ve **solo sus ventas**. El personal ve todas. | ✅ Hecha |

#### Cupos

| # | Regla | Estado |
|---|---|---|
| K1 | **Solo los planes** tienen cupos. Hoteles, transportes, actividades y extras no tienen límite por ahora. | ✅ Hecha |
| K2 | Al reservar, los cupos **bajan** en la cantidad reservada. Si no alcanzan, **no se reserva** y se explica por qué. | ✅ Hecha |
| K3 | Al **cancelar** una venta, o al quitar un plan de ella, los cupos **vuelven**. | ✅ Hecha |
| K4 | Si dos personas reservan **el último cupo al mismo tiempo**, solo una lo consigue (el servidor bloquea la fila mientras decide). | ✅ Hecha |
| K5 | El admin puede **corregir los cupos a mano** desde el panel. | ✅ Hecha |
| K6 | Los cupos **no dependen de la fecha**: son un total. Ver "Limitaciones conocidas". | ⛔ Por ahora |

#### Abonos

| # | Regla | Estado |
|---|---|---|
| A1 | El valor de un abono debe ser **mayor que cero**. | ✅ Hecha |
| A2 | La **suma de los abonos nunca supera el total** de la venta. | ✅ Hecha |
| A3 | No se puede abonar a una venta **cancelada**. | ✅ Hecha |
| A4 | Después de cada abono el estado se **recalcula solo**: sin abonos = *Pendiente*; abonos menores al total = *Parcial*; abonos iguales al total = *Pagada*. | ✅ Hecha |
| A5 | Los abonos **no se editan ni se borran** (son historial de dinero). | ✅ Hecha |
| A6 | Los abonos los registra el **personal** desde el panel. El cliente no se abona a sí mismo mientras no exista pasarela de pago. | ✅ Hecha |
| A7 | Anular un abono equivocado con motivo y responsable. | 🟡 Después |
| A8 | Pagos en línea (PSE, tarjetas, Nequi) con confirmación automática. | ⛔ No se hace |

#### Cancelaciones

| # | Regla | Estado |
|---|---|---|
| X1 | Solo se puede cancelar una venta que **no tenga abonos**. | ✅ Hecha |
| X2 | Pueden cancelar **el dueño de la venta o el personal**. | ✅ Hecha |
| X3 | Al cancelar: la venta pasa a *Cancelada*, sus reservas a *cancelada* y los cupos vuelven. | ✅ Hecha |
| X4 | Una venta cancelada **no se reactiva ni se edita**: se crea otra. | ✅ Hecha |
| X5 | Cancelar una venta **con abonos** (reembolsos). | ⛔ No se hace |
| X6 | En el panel no existe "eliminar" una venta: **cancelar** es lo único. | ✅ Hecha |

#### Ajustes de una venta por el personal

| # | Regla | Estado |
|---|---|---|
| E1 | Solo el personal, y solo mientras la venta **no esté cancelada**. | ✅ Hecha |
| E2 | Puede **agregar o quitar servicios** y cambiar cantidad, precio, descuento y nota de cada línea. | ✅ Hecha |
| E3 | Reglas de cada línea: cantidad **entera ≥ 1**, precio **≥ 0**, descuento **≥ 0 y no mayor al valor de la línea**. | ✅ Hecha |
| E4 | Cambiar **precio o descuento a mano** solo lo puede hacer el **admin**. El empleado solo cambia cantidades, notas y servicios. (Ver Q7.) | ✅ Hecha |
| E5 | Al ajustar se **recalculan** subtotal, descuento, IVA, total, cupos y estado. | ✅ Hecha |
| E6 | El **total nunca puede quedar por debajo de lo ya abonado**. | ✅ Hecha |
| E7 | Una venta no puede quedarse **sin servicios**: si se quita el último, se cancela. | ✅ Hecha |

#### Boletas

| # | Regla | Estado |
|---|---|---|
| B1 | El código tiene **4 a 40 caracteres**: letras, números y guion. Se guarda en **mayúsculas**. | ✅ Hecha |
| B2 | Un código **no puede repetirse**. | ✅ Hecha |
| B3 | Al registrarla queda *pendiente de verificación*. | ✅ Hecha |
| B4 | Cada usuario ve **solo sus boletas**. El personal ve todas. | ✅ Hecha |
| B5 | El personal **verifica o rechaza** la boleta (hoy no existe ese paso). | 🟡 Después |

### 6.3 Reglas generales (todas las fases)

| # | Regla | Estado |
|---|---|---|
| T1 | Todo lo que toca **dinero, cupos o estados** se guarda en una **transacción**: o se guarda todo, o nada. | ✅ Hecha |
| T2 | Los errores **explican qué pasó** en español ("No hay cupos suficientes"), nunca mensajes técnicos. | ✅ Hecha / 🔵 |
| T3 | Las fechas de viaje son **solo fecha** (sin hora). | ✅ Hecha |
| T4 | **Auditoría:** registrar quién hizo cada cambio importante (precio manual, abono, cancelación) y cuándo. | 🟡 Después |

---

## 7. Decisiones que necesitamos tomar

Cada una tiene una **recomendación**; si no hay objeción, se implementa con ella.

| # | Pregunta | Recomendación |
|---|---|---|
| **Q1** | ¿Se puede **reservar sin cuenta** (como invitado)? Hoy el sitio lo permite. | En la Fase 4 reservar **exige cuenta** (el registro es rápido). El modo invitado queda simulado hasta que se decida. |
| **Q2** | ¿**Guardar una cotización** exige cuenta? | **Sí.** Evita crear usuarios "fantasma" solo por cotizar. |
| **Q3** | ¿Quién registra los **abonos**? | **Solo el personal**, mientras no haya pasarela de pago. |
| **Q4** | ¿Se puede **cancelar una venta con abonos**? | **No.** Se resuelve fuera del sistema (reembolso manual). |
| **Q5** | ¿Las **boletas** necesitan verificación por el personal? | **Después.** Por ahora solo se registran. |
| **Q6** | ¿Los **cupos** deben depender de la fecha de viaje? | **No por ahora.** Complica mucho el modelo; hoy basta con un total por plan. |
| **Q7** | ¿Puede el **empleado** cambiar precios o descuentos a mano? | **No**, solo el admin. El empleado ajusta servicios, cantidades y notas. |
| **Q8** | ¿Se pueden **acumular** descuentos? | **No.** Un código por cotización. *(Aplicada en la Fase 3.)* |

---

## 8. Limitaciones conocidas (lo que NO hace el sistema por ahora) ⛔

- **Cupos por fecha:** un plan con 20 cupos permite 20 reservas *en total*, sin importar para qué fecha sean.
- **Disponibilidad de hoteles, transportes y actividades:** no hay inventario; solo los planes tienen cupos.
- **Pasarela de pago real** (PSE, tarjetas, Nequi) y comprobantes automáticos.
- **Reembolsos.**
- **Correos o mensajes de confirmación** (email, WhatsApp).
- **Vencimiento automático** de ventas sin pago o de cotizaciones.
- **Impuestos distintos al 5 %** o por tipo de servicio.
- **Otras monedas** (todo es en pesos colombianos).
- **Facturación electrónica** (DIAN).

---

## 9. Qué se implementa en cada fase

| Fase | Contenido | Reglas |
|---|---|---|
| **0** ✅ | Rol empleado y permisos | U1–U10, matriz de permisos |
| **1** ✅ | Catálogos simples (estados, métodos de pago, colegios, cursos, destinos) | G1–G3, G8 |
| **2** ✅ | Catálogo de servicios y servicios adicionales | G4–G7, K5 |
| **3** ✅ | Motor de cálculo en el servidor y códigos de descuento | P1–P7, D1–D6, C1–C3 |
| **4** ✅ | Cotizaciones guardadas, ventas, reservas, cupos, abonos, cancelaciones, ajustes y boletas | P8–P9, C4–C6, V1–V9, K1–K4, A1–A6, X1–X4, X6, E1–E7, B1–B4, T1, T3 |
| **5** ✅ | Retirar la simulación; Mi cuenta completa (perfil, contraseña, cancelar reserva); contacto y boletín; límite de intentos; pruebas automáticas | 1.11–1.14, 2.12, 10.7, 13.1–13.5 |

---

## 10. Dónde está cada regla en el código

| Tema | Archivo |
|---|---|
| Permisos por rol | `backend/src/config/permisos.js` |
| Quién puede qué en cada ruta | `backend/src/middlewares/permitir.js` |
| Registro, login y sesión | `backend/src/auth/` |
| Usuarios del panel | `backend/src/admin/` |
| Catálogos y servicios | `backend/src/catalogos/` |
| Cálculo de cotizaciones y códigos de descuento | `backend/src/cotizaciones/` (`calculo.js` = las fórmulas) |
| Constantes de negocio (IVA, límites) | `backend/src/config/negocio.js` |
| Estructura de la base de datos | `backend/database/cpc_auth.sql` |
| Ventas, cupos, abonos, cancelaciones y boletas | `backend/src/ventas/` (`ventas.service.js` = las reglas) |
| Cómo las pantallas hablan con la API | `frontend/src/services/api.js` |
| Contacto y boletín | `backend/src/contacto/` |
| Límite de intentos | `backend/src/middlewares/limitador.js` |
| Pruebas automáticas | `backend/test/` y `frontend/test/` |

> Cuando una regla pase al servidor, se actualiza esta tabla y la marca de la regla cambia a ✅.
