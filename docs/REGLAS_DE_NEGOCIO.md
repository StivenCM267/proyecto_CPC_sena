# Reglas de negocio — Caminantes por Colombia (CPC)

Estas son las reglas que sigue el sistema, una por una. Cada regla tiene un número para poder citarla (por ejemplo, "regla 7.2").

**Palabras que se usan:**
**Servicio** = algo que se vende (plan, hotel, actividad, transporte o extra). **Cotización** = lista de servicios con precios, antes de comprar. **Venta** = la compra hecha a partir de una cotización (en pantalla se llama "reserva"). **Abono** = un pago, parcial o total. **Personal** = administradores y empleados.

---

## 1. Cuentas y acceso

1.1. Para entrar al sistema se usa correo y contraseña.

1.2. La contraseña debe tener mínimo 8 caracteres y se guarda cifrada (hash); nunca en texto.

1.3. El correo no puede repetirse. El documento (tipo y número) tampoco.

1.4. Quien se registra desde el sitio queda como **cliente**. Si elige colegio y curso, queda como **estudiante**.

1.5. Un estudiante debe elegir un colegio activo y un curso que pertenezca a ese colegio.

1.6. Los administradores y los empleados solo los crea un administrador.

1.7. Un usuario inactivo o bloqueado no puede iniciar sesión.

1.8. Si el correo o la contraseña fallan, el mensaje es el mismo ("Correo o contraseña incorrectos"), para no revelar si un correo existe.

1.9. La sesión dura 2 horas. Al vencer, hay que iniciar sesión de nuevo.

1.10. En cada solicitud el servidor comprueba que el usuario siga activo y cuál es su rol actual.

1.11. Desde Mi cuenta, el usuario puede cambiar su teléfono.

1.12. Para cambiar el correo debe confirmar su contraseña actual, y el correo nuevo no puede estar repetido.

1.13. Para cambiar la contraseña debe escribir la actual; la nueva debe tener mínimo 8 caracteres y ser distinta de la actual.

1.14. Después de 10 intentos fallidos de inicio de sesión desde la misma conexión, se bloquea durante 15 minutos. Los inicios de sesión correctos no cuentan.

---

## 2. Roles y permisos

2.1. Hay cuatro roles: **administrador**, **empleado**, **cliente** y **estudiante**.

2.2. El cliente y el estudiante solo ven y gestionan lo suyo: sus cotizaciones, reservas, abonos y boletas.

2.3. El administrador y el empleado entran al panel de administración.

2.4. El administrador puede ver, crear y editar los catálogos y la configuración: destinos, colegios, cursos, servicios, servicios adicionales, códigos de descuento, usuarios, roles, estados y métodos de pago.

2.5. El empleado puede **ver** destinos, colegios, cursos, catálogo de servicios, servicios adicionales y códigos de descuento, pero no crearlos ni editarlos.

2.6. El administrador y el empleado pueden ver cotizaciones, ventas, reservas, abonos y boletas; registrar abonos; y ajustar y cancelar ventas.

2.7. Solo el administrador gestiona usuarios, roles, estados y métodos de pago. El empleado no ve esas secciones.

2.8. Nadie puede eliminar registros.

2.9. Un administrador no puede cambiarse su propio rol, para que siempre quede al menos un administrador.

2.10. Los permisos se validan en el servidor. Ocultar botones en pantalla es solo comodidad, no seguridad.

2.11. Las cotizaciones, sus detalles, las reservas y las boletas las genera el sistema: en el panel solo se consultan, no se crean ni se editan a mano.

2.12. Los mensajes de contacto los ven el administrador y el empleado; los suscriptores del boletín, solo el administrador. Ambas secciones son de solo lectura.

---

## 3. Catálogos y servicios

3.1. Nada se elimina: lo que ya no se usa se **inactiva**, y una venta se **cancela**.

3.2. Los nombres no se repiten: destino, colegio, método de pago, estado y código de descuento no pueden duplicarse; un servicio no puede repetirse dentro de su tipo; un curso no puede repetirse dentro de su colegio.

3.3. Un colegio inactivo no aparece en el registro ni acepta inscripciones nuevas, y sus cursos tampoco.

3.4. Un servicio es de uno de estos cinco tipos: plan, hotel, actividad, transporte o extra. El tipo no se puede cambiar una vez creado: se crea uno nuevo y se inactiva el anterior.

3.5. Un servicio inactivo no se puede cotizar ni reservar, pero se sigue viendo en el historial de las ventas que ya lo tienen.

3.6. Un plan solo puede incluir un hotel que sea de tipo hotel, un transporte que sea de tipo transporte y actividades que sean de tipo actividad.

3.7. El precio de un servicio no puede ser negativo y tiene como máximo 2 decimales.

3.8. Un hotel tiene entre 1 y 5 estrellas. Un plan dura mínimo 1 día y tiene 0 o más cupos.

3.9. Un servicio puede estar asociado a un destino. Los extras (por ejemplo, los seguros) pueden no tener destino.

3.10. Si algo falla mientras se guarda un servicio, no queda nada guardado a medias.

---

## 4. Cotizaciones y precios

4.1. El servidor calcula todo el dinero. El navegador solo envía qué servicios y cuántos; si envía precios o totales, se ignoran.

4.2. Una cotización tiene entre 1 y 50 servicios.

4.3. La cantidad de cada servicio es un número entero entre 1 y 999.

4.4. El mismo servicio no puede aparecer dos veces en una cotización: se sube la cantidad.

4.5. Solo se pueden cotizar servicios activos.

4.6. Un plan no se puede cotizar por más cupos de los disponibles. Cotizar no descuenta cupos.

4.7. **Subtotal** = suma de (precio × cantidad) de cada línea.

4.8. **Descuento** = subtotal × porcentaje del código.

4.9. **IVA** = (subtotal − descuento) × 5 %.

4.10. **Total** = subtotal − descuento + IVA.

4.11. Cada cifra se redondea a 2 decimales en cada paso.

4.12. La unidad de venta (por persona, por noche, por día o único) es solo informativa. El sistema no multiplica por su cuenta: la cantidad ya incluye las personas o las noches.

4.13. Cotizar no necesita cuenta. Guardar una cotización sí.

4.14. El precio se congela: al guardar una cotización o hacer una venta, el precio unitario se copia en el detalle. Si el catálogo cambia después, lo ya cotizado o vendido no cambia.

4.15. El porcentaje de IVA se guarda dentro de cada cotización. Si el IVA cambia, las cotizaciones y ventas anteriores conservan el porcentaje con el que se hicieron.

4.16. Una cotización guardada queda **abierta**: no descuenta cupos ni exige fecha. Solo la ven su dueño y el personal.

4.17. Una cotización abierta se convierte en venta una sola vez. Después queda **confirmada** y no se reutiliza.

4.18. El destino principal de una cotización es el del primer servicio que tenga destino.

**Ejemplo de cálculo:**

| Servicio | Cantidad | Precio | Total |
|---|---|---|---|
| Plan (id 2) | 2 | $550.000 | $1.100.000 |
| **Subtotal** | | | **$1.100.000** |
| Descuento código `PROM11` (10 %) | | | −$110.000 |
| Base para el IVA | | | $990.000 |
| IVA 5 % | | | +$49.500 |
| **Total** | | | **$1.039.500** |

---

## 5. Descuentos

5.1. Se aplica un solo código por cotización. Los descuentos no se acumulan.

5.2. Las mayúsculas y los espacios sobrantes no importan: ` prom11 ` es igual a `PROM11`.

5.3. Si el código no existe o está inactivo, el sistema responde "Código de descuento inválido".

5.4. El descuento es un porcentaje del subtotal. Se guarda como fracción: `0.10` es 10 %, y el máximo es `1` (100 %).

5.5. El descuento se reparte entre las líneas en proporción a su valor. La última línea absorbe la diferencia del redondeo, así la suma de las partes siempre da el descuento exacto.

5.6. Un código tiene un texto (de 3 a 30 caracteres: letras, números, guion y guion bajo, siempre en mayúsculas), un porcentaje y un estado (activo o inactivo).

5.7. Solo el administrador crea, edita e inactiva códigos. El empleado solo los ve.

5.8. Los códigos no se publican: solo se validan cuando alguien escribe uno.

---

## 6. Reservas (ventas)

6.1. Para reservar hay que iniciar sesión.

6.2. La fecha de viaje debe ser posterior a hoy.

6.3. Al reservar se crean juntos, o ninguno: la cotización confirmada, la venta en estado **Pendiente**, los detalles y una reserva por cada línea.

6.4. Una cotización solo puede tener una venta.

6.5. Cada línea de la venta tiene una reserva con fecha de inicio, fecha de fin y estado (confirmada o cancelada).

6.6. La venta guarda el método de pago elegido (por ejemplo, PSE, Nequi, tarjeta o efectivo).

6.7. La preferencia de pago (pagar después, abono del 30 % o pago total) es solo una intención: no cobra nada ni cambia el estado de la venta.

6.8. El personal puede crear una venta a nombre de un cliente a partir de una cotización abierta.

6.9. Si quien compra es estudiante, la venta guarda su colegio.

6.10. Cada cliente ve solo sus ventas. El personal ve todas.

---

## 7. Cupos

7.1. Solo los planes tienen cupos. Los demás servicios no tienen límite.

7.2. Al reservar, los cupos bajan en la cantidad reservada. Si no alcanzan, no se reserva y se explica por qué.

7.3. Al cancelar una venta, o al quitar un plan de ella, los cupos vuelven.

7.4. Si dos personas reservan el último cupo al mismo tiempo, solo una lo consigue.

7.5. Los cupos son un total por plan: no dependen de la fecha de viaje.

7.6. El administrador puede corregir los cupos a mano desde el panel.

---

## 8. Abonos

8.1. El valor de un abono debe ser mayor que cero.

8.2. La suma de los abonos nunca supera el total de la venta.

8.3. No se puede abonar a una venta cancelada.

8.4. Los abonos los registra el personal.

8.5. Cada abono guarda su fecha y quién lo registró.

8.6. Los abonos no se editan ni se borran: son el historial del dinero.

---

## 9. Estados de la venta

9.1. Una venta nueva queda en **Pendiente**.

9.2. Si tiene abonos, pero la suma es menor que el total, pasa a **Parcial**.

9.3. Cuando la suma de los abonos es igual al total, pasa a **Pagada**.

9.4. El estado se calcula solo. Nadie lo cambia a mano, salvo para cancelar.

9.5. **Cancelada** es un estado final: la venta no se reactiva ni se edita.

```
 Pendiente ──(abono menor al total)──► Parcial ──(abonos = total)──► Pagada
     │                                                                  ▲
     ├──────────────(un solo abono por el total completo)───────────────┘
     │
     └──(cancelar, solo si no hay abonos)──► Cancelada
```

---

## 10. Cancelaciones

10.1. Solo se puede cancelar una venta que no tenga abonos.

10.2. Pueden cancelar el dueño de la venta o el personal.

10.3. Al cancelar: la venta pasa a Cancelada, sus reservas pasan a canceladas y los cupos vuelven.

10.4. Si se necesita una venta nueva después de cancelar, se crea otra.

10.5. En el panel no existe "eliminar una venta": cancelar es lo único.

10.6. Una venta con abonos no se cancela desde el sistema. Cualquier devolución de dinero se resuelve por fuera.

10.7. En Mi cuenta, el cliente ve el botón "Cancelar reserva" solo si la reserva no está cancelada y no tiene abonos.

---

## 11. Ajustes de una venta por el personal

11.1. Solo el personal puede ajustar una venta, y solo si no está cancelada.

11.2. Puede agregar o quitar servicios, y cambiar la cantidad, la nota, el precio y el descuento de cada línea.

11.3. En cada línea, la cantidad es un entero mayor o igual a 1, el precio no es negativo y el descuento no es negativo ni mayor que el valor de la línea.

11.4. Solo el administrador puede cambiar el precio o el descuento a mano. El empleado ajusta servicios, cantidades y notas.

11.5. Al ajustar se recalculan el subtotal, el descuento, el IVA, el total, los cupos y el estado.

11.6. El total nunca puede quedar por debajo de lo ya abonado.

11.7. Una venta no puede quedarse sin servicios: si se quita el último, se cancela.

---

## 12. Boletas

12.1. El código de una boleta tiene de 4 a 40 caracteres: letras, números y guion. Se guarda en mayúsculas.

12.2. El código de una boleta no puede repetirse.

12.3. Al registrarla, la boleta queda "pendiente de verificación".

12.4. Cada usuario ve solo sus boletas. El personal ve todas.

---

## 13. Contacto y boletín

13.1. Cualquier persona puede enviar el formulario de contacto, sin cuenta.

13.2. El contacto pide nombre (mínimo 2 caracteres), un correo válido, un asunto y un mensaje de 10 a 2000 caracteres.

13.3. Los mensajes se guardan y el personal los consulta en el panel.

13.4. Suscribirse al boletín no requiere cuenta. El mismo correo no se duplica, y no se avisa si ya estaba suscrito (para no revelar quién lo está).

13.5. Para frenar el spam, se permiten como máximo 5 envíos seguidos por conexión cada 10 minutos.

---

## 14. Reglas generales

14.1. Todo lo que toca dinero, cupos o estados se guarda en una sola operación: o se guarda todo, o nada.

14.2. Los errores se explican en español claro, sin mensajes técnicos.

14.3. Las fechas de viaje son solo fecha, sin hora.

14.4. Todo el dinero está en pesos colombianos (COP).
