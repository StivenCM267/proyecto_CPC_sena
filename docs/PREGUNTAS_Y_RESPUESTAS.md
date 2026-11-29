# Preguntas y respuestas para defender el proyecto CPC

> **Para qué sirve:** prepararse para las preguntas que pueden hacer sobre tecnologías, seguridad (hash, cifrado, JWT), base de datos y "¿dónde está esto en el código?".
>
> **Cómo usarlo:** cada pregunta tiene una **respuesta corta** (la que dices en voz alta) y, cuando aplica, **más detalle** y **dónde está en el código**. Responde con tus propias palabras y afirma solo lo que hiciste y entiendes. La sección 9 tiene demostraciones rápidas para practicar.
>
> **Última actualización:** 18 de noviembre de 2026

---

## Índice

1. Visión general y tecnologías
2. Hash, cifrado y codificación (la pregunta clásica)
3. Contraseñas y argon2
4. Token JWT y sesión
5. Seguridad del servidor (Helmet, CORS, validación, inyección SQL)
6. Autenticación y permisos
7. Base de datos
8. Frontend
9. Demostraciones rápidas para practicar
10. Límites, mejoras y preguntas difíciles
11. ¿Dónde está cada cosa en el código?

---

## 1. Visión general y tecnologías

### ¿Qué tecnologías usa el proyecto?

**Respuesta corta:** React con Vite en el frontend; Node.js con Express en el backend; MySQL como base de datos. Para seguridad: **argon2** (contraseñas), **JWT** (sesión), **Helmet** (cabeceras HTTP), **CORS** (orígenes permitidos) y **Zod** (validación de datos).

| Capa | Tecnología | Para qué |
|---|---|---|
| Frontend | React + Vite | Pantallas del sitio y del panel |
| Backend | Node.js + Express 5 | API que recibe y responde peticiones |
| Base de datos | MySQL (con `mysql2`) | Guardar usuarios, catálogos, etc. |
| Contraseñas | `argon2` | Guardar contraseñas de forma segura |
| Sesión | `jsonwebtoken` (JWT) | Saber quién es el usuario en cada petición |
| Seguridad HTTP | `helmet`, `cors` | Cabeceras de seguridad y orígenes permitidos |
| Validación | `zod` | Revisar que los datos lleguen bien |
| Configuración | `dotenv` | Secretos y claves en un archivo `.env` |

### ¿Cómo se comunican el frontend y el backend?

**Respuesta corta:** El frontend hace peticiones HTTP (`fetch`) a la ruta `/api/...`; el backend en Express las recibe, valida, consulta MySQL y responde en **JSON**. En desarrollo, Vite redirige `/api` al puerto 3001 (proxy). Cuando el usuario ya inició sesión, cada petición lleva el token en la cabecera `Authorization: Bearer <token>`.

**Dónde:** `frontend/src/services/authService.js` (función `peticion`) · `frontend/vite.config.js` (proxy) · `backend/src/app.js`.

### ¿Qué arquitectura tiene el backend?

**Respuesta corta:** En **capas**, cada una con una sola responsabilidad:

```
Ruta  →  Controlador  →  Servicio  →  Repositorio  →  MySQL
(URL)    (HTTP y        (reglas de     (consultas
          validación)    negocio)       SQL)
```

- **Ruta:** dice qué URL llama a qué controlador y qué middlewares aplican.
- **Controlador:** valida el cuerpo de la petición y decide el código HTTP de respuesta.
- **Servicio:** aplica las reglas de negocio (por ejemplo, "el admin no puede cambiar su propio rol").
- **Repositorio:** es el único lugar donde hay SQL.

**Por qué:** si cambia una regla o una consulta, se toca un solo archivo y no se rompe el resto.

### ¿El proyecto usa datos simulados?

**Respuesta corta:** No. El proyecto empezó con una simulación en el navegador (un JSON con datos de ejemplo) y se pasó al backend **por fases**. En la Fase 5 se **retiró por completo**: autenticación, usuarios, catálogos, servicios, cotizaciones, ventas, abonos, boletas, contacto y boletín están en MySQL, y toda regla importante la aplica el servidor.

**Dónde:** `frontend/src/services/api.js` traduce lo que piden las pantallas a la API real. El plan por fases está en `docs/PLAN_DE_FASES.md` y las reglas, una por una, en `docs/REGLAS_DE_NEGOCIO.md`.

### ¿Qué es una API REST y qué verbos usan?

**Respuesta corta:** Es una API que expone recursos por URL y usa los verbos HTTP para indicar la acción.

| Verbo | Uso en el proyecto | Ejemplo |
|---|---|---|
| `GET` | Consultar | `GET /api/auth/me` |
| `POST` | Crear o iniciar sesión | `POST /api/auth/login` |
| `PATCH` | Editar parcialmente | `PATCH /api/admin/usuarios/3` |

No usamos `DELETE`: nada se elimina, se inactiva o se cancela.

**Códigos de respuesta que devolvemos:** `200` bien · `201` creado · `400` datos inválidos · `401` no autenticado · `403` sin permiso · `404` no existe · `409` conflicto (por ejemplo, correo repetido) · `500` error interno.

---

## 2. Hash, cifrado y codificación (la pregunta clásica)

### ¿Cuál es la diferencia entre hash y cifrado (encriptar)?

**Respuesta corta:** El **hash** es de **una sola vía**: de un texto saco una huella, pero de la huella **no puedo volver** al texto. El **cifrado** es de **dos vías**: con una clave convierto un texto en algo ilegible y con la clave lo recupero. Por eso las contraseñas se **hashean**, no se "encriptan": el sistema nunca necesita saber tu contraseña, solo comprobar si coincide.

| | **Hash** | **Cifrado** | **Codificación** (Base64) |
|---|---|---|---|
| ¿Se puede revertir? | **No** | **Sí, con la clave** | **Sí, sin clave** |
| ¿Usa clave? | No (usa *salt*) | Sí | No |
| ¿Es seguridad? | Sí | Sí | **No**, solo cambia el formato |
| Sirve para | Contraseñas, verificar integridad | Proteger datos que luego hay que leer (tarjetas, mensajes) | Enviar datos como texto (partes del JWT, imágenes) |
| Ejemplo en el proyecto | **argon2** en `contrasena_usuario` | *No lo usamos* | El contenido de un JWT |

**Si preguntan por qué no cifrar las contraseñas:** porque si se cifran, quien tenga la clave (o la robe junto con la base de datos) puede leerlas **todas**. Con hash no hay nada que leer.

### ¿Y una firma digital (como la del JWT), qué es?

**Respuesta corta:** No oculta nada: demuestra que el contenido **no fue modificado** y que lo emitió quien tiene la clave. Es como un sello de lacre: cualquiera ve la carta, pero nadie puede cambiarla sin romper el sello.

### ¿Usan cifrado en algún lugar?

**Respuesta corta:** En el proyecto, no ciframos datos guardados: usamos hash para contraseñas y firma para el token. En producción, el cifrado lo aporta **HTTPS** (TLS), que cifra la comunicación entre el navegador y el servidor.

### Frase que conviene evitar

❌ "Encriptamos la contraseña."
✅ "**Hasheamos** la contraseña con argon2 y guardamos solo el hash."

---

## 3. Contraseñas y argon2

### ¿Cómo guardan las contraseñas?

**Respuesta corta:** Nunca en texto. Se guarda el **hash argon2id** en la columna `contrasena_usuario`. Se ve así:

```
$argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>
```

**Dónde:** `backend/src/auth/auth.service.js` → `argon2.hash(...)` al registrar y `argon2.verify(...)` al iniciar sesión. El panel de usuarios usa lo mismo en `backend/src/admin/usuarios.service.js`.

### ¿Por qué argon2 y no MD5, SHA-256 o bcrypt?

**Respuesta corta:** MD5 y SHA-256 son hashes **rápidos**: un atacante puede probar miles de millones de contraseñas por segundo. Argon2 es **lento a propósito** y además **consume memoria**, lo que encarece mucho los ataques con tarjetas gráficas. Ganó el concurso internacional de hashing de contraseñas (2015). Usamos la variante **argon2id**, que combina lo mejor de las otras dos.

**Parámetros que usamos** (los de la librería por defecto, visibles en el hash): `m=65536` (64 MB de memoria), `t=3` (3 iteraciones), `p=4` (4 hilos).

**Sobre bcrypt:** también es válido y muy usado; argon2 es más moderno y resistente a hardware especializado.

### ¿Qué es el *salt* y dónde está?

**Respuesta corta:** Es un valor **aleatorio distinto para cada contraseña** que se mezcla antes de hashear. Así, dos usuarios con la misma clave tienen hashes **distintos**, y no sirven las tablas de hashes precalculadas. El salt va **dentro del propio texto del hash** (el tramo entre los dos últimos `$`), por eso no necesitamos una columna aparte.

### ¿Se puede "desencriptar" un hash?

**Respuesta corta:** No. Lo único que puede hacer un atacante es **adivinar**: probar contraseñas y comparar. Argon2 hace que cada intento sea costoso. Por eso la contraseña **debe ser larga** (mínimo 8 en el proyecto).

### Si el hash no se puede revertir, ¿cómo saben que la contraseña es correcta al iniciar sesión?

**Respuesta corta:** Con `argon2.verify`: toma la contraseña que escribió el usuario, la hashea con **el mismo salt y parámetros** guardados en el hash y compara el resultado. Si coincide, es correcta. Nunca se recupera la contraseña original.

### ¿Qué es el "pepper"?

**Respuesta corta:** Un secreto extra, guardado fuera de la base de datos, que se mezcla con la contraseña. **No lo usamos**; con salt y argon2 es suficiente para este proyecto.

### ¿Qué pasa si un usuario olvida su contraseña?

**Respuesta corta:** Si **recuerda** su contraseña, la cambia en Mi cuenta (pide la actual; la nueva debe tener mínimo 8 caracteres). Si la **olvidó**, usa "¿Olvidaste tu contraseña?" en el login: escribe su correo y el sistema le envía por Gmail (SMTP) un enlace con un token aleatorio de 64 caracteres. En la base solo se guarda el **hash SHA-256** del token; el enlace vale 30 minutos y se usa una sola vez. La respuesta es la misma exista o no el correo (no revela qué cuentas hay) y las solicitudes tienen límite de intentos.

---

## 4. Token JWT y sesión

### ¿Qué es un JWT?

**Respuesta corta:** Es un texto que el servidor entrega al iniciar sesión y que el navegador manda en cada petición para demostrar quién es. Tiene **tres partes** separadas por puntos:

```
encabezado . contenido (payload) . firma
```

- **Encabezado:** el algoritmo (HS256).
- **Contenido:** `sub` (id del usuario), `rol`, `iat` (cuándo se creó) y `exp` (cuándo vence).
- **Firma:** garantiza que nadie lo modificó.

**Dónde se genera:** `backend/src/auth/auth.service.js`, función `iniciarSesion` (`jwt.sign`).
**Dónde se verifica:** `backend/src/middlewares/verificarToken.js` (`jwt.verify`).

### ¿El JWT está cifrado?

**Respuesta corta:** **No, está firmado.** Las dos primeras partes son solo **Base64**: cualquiera las puede leer (se puede probar en jwt.io). Lo que **no** se puede hacer es modificarlas sin invalidar la firma. Por eso **nunca** se guardan contraseñas ni datos sensibles dentro de un JWT; el nuestro solo lleva el id y el rol.

### ¿Cómo sabe el servidor que un token es auténtico?

**Respuesta corta:** Al crear el token, el servidor calcula la firma con **HMAC-SHA256** usando su clave secreta `JWT_SECRET`. Al recibirlo, recalcula la firma y la compara. Si alguien cambió un solo carácter (por ejemplo, el rol), la firma no coincide y responde `401`.

**Detalle de seguridad:** al verificar solo aceptamos el algoritmo **HS256**, para evitar el ataque clásico de enviar un token con algoritmo `none`.

### ¿Dónde se guarda el token en el navegador?

**Respuesta corta:** En `sessionStorage`, bajo la clave `sesionCPC`, con esta forma: `{ rol, id, token }`. Se ve en DevTools → Application → Session Storage.

**Dónde:** `frontend/src/services/authService.js` (`guardarSesion`, `leerSesion`, `borrarSesion`).

### ¿Es seguro guardarlo en sessionStorage?

**Respuesta corta:** Es razonable para este proyecto, pero tiene una limitación que conviene conocer.

- ✅ **A favor:** se borra al cerrar la pestaña; no se envía solo con cada petición, así que **no es vulnerable a CSRF**; es simple.
- ⚠️ **En contra:** JavaScript puede leerlo, así que si hubiera una vulnerabilidad **XSS** (código malicioso inyectado en la página), podrían robarlo. Lo mitigamos con React (escapa el contenido por defecto), un token de **vida corta** (2 horas) y las cabeceras de Helmet.
- **Alternativa más estricta:** una cookie `HttpOnly` (JavaScript no puede leerla), que a cambio exige proteger contra CSRF.

### ¿Cuánto dura la sesión y qué pasa cuando vence?

**Respuesta corta:** **2 horas** (configurable con `JWT_EXPIRES_IN` en el `.env`). Antes de cada petición el frontend revisa la fecha `exp` del token; si ya venció, **cierra la sesión** automáticamente. Si el backend responde `401`, hace lo mismo.

**Dónde:** `frontend/src/services/api.js` (`sesionExpirada`, `cerrarSesionLocal`).

### ¿Qué pasa si roban el token?

**Respuesta corta:** Quien lo tenga puede actuar como ese usuario **hasta que venza** (máximo 2 horas). Por eso el token dura poco y por eso el servidor **no confía solo en el token**: en cada ruta protegida vuelve a consultar en la base de datos si el usuario sigue activo y qué rol tiene. Así, si se bloquea a ese usuario, pierde el acceso de inmediato.

### ¿Y si se filtra el `JWT_SECRET`?

**Respuesta corta:** Sería grave: con esa clave se pueden **fabricar tokens válidos**. Por eso vive solo en el `.env` (que está en `.gitignore`, no se sube al repositorio), el servidor **se niega a arrancar** si tiene menos de 32 caracteres, y si se filtra hay que **cambiarla**, lo que invalida todos los tokens.

### ¿JWT o sesiones en el servidor? ¿Por qué JWT?

**Respuesta corta:** Con JWT el servidor **no guarda sesiones**: toda la información viaja en el token (es *stateless*), lo que simplifica y escala bien. La desventaja es que un token **no se puede revocar** antes de que venza; la compensamos verificando usuario y rol en la base de datos en las rutas protegidas.

### ¿Por qué el token solo lleva `sub` y `rol`?

**Respuesta corta:** Porque el contenido es legible por cualquiera. Mientras menos datos lleve, menos se expone. El resto (nombre, correo, permisos) se pide al servidor con `/api/auth/me`.

---

## 5. Seguridad del servidor (Helmet, CORS, validación, inyección SQL)

### ¿Qué hace Helmet?

**Respuesta corta:** Agrega **cabeceras HTTP de seguridad** a todas las respuestas (por ejemplo `X-Content-Type-Options`, `Strict-Transport-Security`, `Content-Security-Policy`) y elimina la cabecera `X-Powered-By` que revela que usamos Express. Reduce riesgos como XSS, *clickjacking* y adivinar la tecnología del servidor.

**Dónde:** `backend/src/app.js` → `app.use(helmet())`.

### ¿Qué es CORS y para qué sirve?

**Respuesta corta:** Los navegadores **bloquean** que una página de un sitio llame a la API de otro sitio, salvo que el servidor lo autorice. CORS es esa autorización. Nosotros solo permitimos los orígenes de la variable `CORS_ORIGIN` (por defecto `http://localhost:5173`), los métodos `GET`, `POST`, `PATCH` y `OPTIONS`, y las cabeceras `Content-Type` y `Authorization`.

**Aclaración útil:** CORS lo aplica el **navegador**; no protege contra herramientas como Postman o `curl`. Por eso la protección real es la **autenticación y los permisos** en el servidor.

**Dónde:** `backend/src/app.js` → `app.use(cors({...}))`.

### ¿Qué es la inyección SQL y cómo la evitan?

**Respuesta corta:** Es cuando un atacante escribe SQL en un campo (por ejemplo `x'; DROP TABLE usuarios;--`) para que el servidor lo ejecute. La evitamos con **consultas parametrizadas**: el SQL va con marcadores `?` y los datos viajan aparte, así que **nunca se interpretan como código**.

```js
pool.execute("SELECT ... FROM usuarios WHERE correo_usuario = ?", [correo]);
```

**Caso especial:** en el CRUD genérico de catálogos los nombres de tablas y columnas no pueden ir como parámetro; por eso **salen solo de una lista blanca** (`catalogos.config.js`) y jamás del cliente. Una sección inventada da `404`.

**Dónde:** todos los archivos `*.repository.js`.

### ¿Cómo evitan los ataques de fuerza bruta (probar contraseñas sin parar)?

**Respuesta corta:** Con un **límite de intentos por conexión** (`express-rate-limit`): después de **10 intentos fallidos** de inicio de sesión desde la misma IP, el servidor responde `429` durante 15 minutos; los inicios correctos no cuentan. Además, argon2 hace que cada intento sea **lento y costoso**, y las contraseñas deben tener mínimo 8 caracteres. El mismo límite protege el registro, Mi cuenta y los formularios públicos (5 envíos cada 10 minutos).

**Dónde:** `backend/src/middlewares/limitador.js`. En producción, detrás de un proxy, hay que activar `TRUST_PROXY=true` para que vea la IP real.

### ¿Qué es XSS y CSRF? ¿Cómo se defienden?

| Ataque | Qué es | Defensa en el proyecto |
|---|---|---|
| **XSS** | Inyectar código JavaScript en una página para robar datos | React **escapa** el contenido por defecto; Helmet añade cabeceras; token de vida corta |
| **CSRF** | Hacer que el navegador de la víctima envíe una petición sin que lo sepa, aprovechando cookies | El token va en una **cabecera** que el código agrega a mano (no en una cookie), así que un sitio malicioso no puede reutilizarlo |

### ¿Para qué validan con Zod si el frontend ya valida?

**Respuesta corta:** Porque el frontend **no es de fiar**: cualquiera puede saltárselo con Postman o editando la petición. Toda validación que importa se repite en el servidor. Zod también **descarta campos no esperados**: por eso, si alguien envía `"rol": "admin"` al registrarse, el campo se ignora.

**Dónde:** `auth.schema.js`, `usuarios.schema.js`, `catalogos.schema.js`, `servicios.schema.js`.

### ¿Qué es el archivo `.env` y por qué no se sube al repositorio?

**Respuesta corta:** Guarda la configuración y los secretos (contraseña de la base de datos, `JWT_SECRET`) **fuera del código**, para que cada entorno (tu PC, el servidor) tenga los suyos. Está en `.gitignore`. Lo que sí se sube es `.env.example`, una plantilla **sin** secretos.

### ¿Qué otras protecciones tiene el servidor?

- Límite de **10 KB** por petición (`express.json({ limit: "10kb" })`), para evitar cuerpos gigantes.
- Manejo de errores que devuelve **JSON** y no revela detalles internos.
- Mensajes de error sin información sensible.

---

## 6. Autenticación y permisos

### ¿Qué diferencia hay entre autenticación y autorización?

**Respuesta corta:** **Autenticación** = ¿quién eres? (login, token). **Autorización** = ¿qué puedes hacer? (roles y permisos). Se reflejan en los códigos: **401** = no sé quién eres (o tu token no sirve); **403** = sé quién eres, pero no tienes permiso.

### ¿Cómo evitan que alguien se haga administrador?

**Respuesta corta:** Con varias capas:
1. El **registro público** siempre crea cliente o estudiante; el rol no se lee del cuerpo de la petición.
2. Zod **descarta** cualquier campo `rol` que llegue.
3. Los admin y empleados solo los crea **otro admin** (panel o base de datos).
4. Un admin **no puede cambiarse su propio rol**, así siempre queda al menos uno.

### ¿Cómo funcionan los roles y permisos?

**Respuesta corta:** Hay 4 roles: **admin, empleado, cliente y estudiante**. Una **matriz de permisos** define, por rol y por sección, qué acciones se permiten (`ver`, `crear`, `editar`). Esa matriz es la **única fuente de verdad**: el backend la usa para autorizar y el frontend la recibe al iniciar sesión para mostrar u ocultar opciones.

**Dónde:** `backend/src/config/permisos.js` y `backend/src/middlewares/permitir.js`.

### ¿Por qué consultan el rol en la base de datos si el token ya lo trae?

**Respuesta corta:** Porque el token podría estar **desactualizado**: si a un empleado le quitan el rol, su token viejo seguiría diciendo "empleado" hasta que venza. Consultando la base de datos en cada petición, el cambio es **inmediato**.

### Si el frontend oculta los botones, ¿para qué validar en el backend?

**Respuesta corta:** Ocultar botones es solo **comodidad**; no es seguridad, porque cualquiera puede llamar a la API directamente. La seguridad real es el backend. Esta idea se llama **defensa en profundidad**: se valida en las dos partes.

### ¿Qué es un middleware?

**Respuesta corta:** Una función que se ejecuta **antes** del controlador y puede dejar pasar la petición o frenarla. En el proyecto: `helmet` y `cors` (seguridad), `express.json` (leer el cuerpo), `verificarToken` (¿trae un token válido?) y `permitir` (¿su rol puede hacer esto?).

```js
router.patch("/:id", permitir("usuarios", "editar"), editar);
//                   ↑ middleware        ↑ controlador
```

### ¿Por qué el mensaje de error del login es siempre el mismo?

**Respuesta corta:** Para no revelar si un correo existe. Tanto si el correo no existe como si la contraseña está mal, responde "Correo o contraseña incorrectos". Además, cuando el correo no existe, el servidor igual calcula un hash de relleno para que **el tiempo de respuesta sea parecido** y no se pueda deducir por la demora.

**Dónde:** `backend/src/auth/auth.service.js` (`hashRelleno`).

### ¿Quién calcula los precios y el total: el navegador o el servidor?

**Respuesta corta:** El **servidor**. El navegador solo envía *qué servicios y cuántos* (y un código de descuento); el servidor busca los precios en la base de datos y calcula subtotal, descuento, IVA (5 %) y total. Si alguien intenta mandar un precio o un total propio (con Postman, por ejemplo), se **ignora**. El IVA es del **5 %** y está en un solo lugar: `backend/src/config/negocio.js`.

**Por qué:** todo lo que viaja desde el navegador se puede modificar; si el total lo calculara el navegador, cualquiera podría comprar un plan de $550.000 por $1.

**Dónde:** `backend/src/cotizaciones/calculo.js` (las fórmulas, funciones puras que se pueden probar solas) y `cotizaciones.service.js` (busca precios y valida el código).

**Dato para lucirse:** se comparó este cálculo contra el de la simulación original con 300 cotizaciones aleatorias y dieron **exactamente** las mismas cifras.

### ¿Cómo evitan que dos personas reserven el último cupo al mismo tiempo?

**Respuesta corta:** Con una **transacción** y un **bloqueo de fila**. Al reservar, el servidor ejecuta `SELECT ... FOR UPDATE` sobre los cupos del plan: mientras una reserva está en curso, la otra **espera** su turno; cuando le toca, ve los cupos ya descontados y, si no alcanzan, responde "No hay cupos suficientes". Nunca se vende dos veces el mismo cupo.

**Detalle:** los cupos se bloquean **antes** de escribir cualquier otra cosa y siempre en el mismo orden, para que dos reservas no se esperen entre sí (*deadlock*). Si aun así MySQL detecta uno, la transacción se **repite sola**.

**Cómo se probó:** 24 peticiones simultáneas por 5 cupos → exactamente 5 reservas y 19 rechazos, sin errores, y mezclando cancelaciones y reservas los cupos siguieron cuadrando.

**Dónde:** `backend/src/ventas/ventas.service.js` (`aplicarCupos`) y `backend/src/config/transaccion.js`.

### ¿Por qué se "congela" el precio en una cotización o venta?

**Respuesta corta:** Porque el catálogo cambia, pero lo que el cliente ya cotizó o compró no debe cambiar. Al guardar, el precio unitario se **copia** en el detalle (`precio_unitario_detalle`) y el IVA del momento se guarda en la cotización. Si el plan sube de precio mañana, esa venta sigue con su total.

### ¿Cómo se calcula el estado de una venta? ¿Se puede cambiar a mano?

**Respuesta corta:** Se calcula **solo** a partir de los abonos: sin abonos es *Pendiente*, con abonos menores al total es *Parcial*, y cuando suman el total es *Pagada*. No existe ninguna ruta para cambiarlo a mano; lo único manual es **cancelar**, y solo si no hay abonos. Los abonos no se editan ni se borran: son el historial del dinero.

### ¿Cómo evitan que se publiquen o adivinen los códigos de descuento?

**Respuesta corta:** La lista de códigos **nunca** se envía al sitio público; solo el panel del admin la ve. Quien conoce un código lo escribe y el servidor lo valida (`Código de descuento inválido` si no existe o está inactivo). Un código se guarda siempre en mayúsculas y el porcentaje se rechaza si supera 1 (100 %).

### ¿Por qué nunca se elimina nada?

**Respuesta corta:** Porque ventas y reservas antiguas necesitan esos datos para mostrar su historial. Lo que ya no se usa se **inactiva** (estado) o se **cancela**. Además evita borrados accidentales.

---

## 7. Base de datos

### ¿Qué motor usan y por qué una base relacional?

**Respuesta corta:** **MySQL.** Los datos tienen relaciones claras (un usuario tiene un rol, un colegio tiene cursos) y necesitamos **integridad** (que no existan referencias rotas) y **transacciones**. Eso lo da muy bien una base relacional.

### ¿Qué es una llave primaria y una llave foránea? Un ejemplo.

**Respuesta corta:** La **llave primaria** identifica una fila de forma única (`id_usuario`). La **llave foránea** apunta a la llave primaria de otra tabla y obliga a que exista: `usuarios.id_rol_usuario` apunta a `roles.id_rol`, así no puede haber un usuario con un rol inexistente.

### ¿Qué es la normalización? ¿La aplicaron?

**Respuesta corta:** Es organizar los datos para **no repetirlos**. En vez de escribir "Administrador" en cada usuario, hay una tabla `roles` y cada usuario guarda solo el número. Lo mismo con los estados y los métodos de pago.

**Caso interesante:** los servicios (`catalogo_items`) guardan lo común (nombre, precio, destino) en una tabla base y los datos propios de cada tipo en una tabla aparte (`items_hotel`, `items_plan`...). Así un hotel no arrastra columnas de planes que nunca usa.

### ¿Qué relación muchos a muchos tienen?

**Respuesta corta:** Un plan incluye varias actividades y una actividad puede estar en varios planes. Se resuelve con una tabla intermedia, `plan_actividades`, que guarda el par (plan, actividad) y el orden.

### ¿Por qué usan DECIMAL y no FLOAT para el dinero?

**Respuesta corta:** `FLOAT` guarda aproximaciones y puede dar resultados como `0.30000000000000004`. `DECIMAL` es **exacto**, indispensable para precios y totales.

### ¿Qué es una transacción? ¿Dónde la usan?

**Respuesta corta:** Un grupo de operaciones que se guardan **todas o ninguna** (`BEGIN` → `COMMIT`, o `ROLLBACK` si algo falla). Se usa al crear un servicio y, sobre todo, al **reservar**: se crean la cotización, la venta, los detalles y las reservas y se descuentan los cupos; si una falla, no queda nada a medias.

**Dónde:** `backend/src/config/transaccion.js` (`conTransaccion`) y `backend/src/ventas/ventas.service.js`.

### ¿Para qué sirven UNIQUE, CHECK y ENUM?

| Restricción | Qué garantiza | Ejemplo |
|---|---|---|
| `UNIQUE` | No hay duplicados | `correo_usuario` único |
| `CHECK` | Valores dentro de un rango | estrellas del hotel entre 1 y 5 |
| `ENUM` | Solo valores de una lista | `estado_item`: `activo` o `inactivo` |
| `FOREIGN KEY` | Referencias que existen | `id_rol_usuario` → `roles` |

La base de datos es la **última línea de defensa**: aunque el código fallara, no deja guardar datos inválidos.

### ¿Cuántas tablas tiene la base de datos?

**Respuesta corta:** **26**: usuarios, roles, estados (usuario, colegio y venta), colegios, cursos, destinos, métodos de pago, códigos de descuento, servicios adicionales, `catalogo_items` con sus 5 tablas de detalle por tipo y `plan_actividades`, las de ventas (`cotizaciones`, `detalles_ventas`, `ventas`, `reservas`, `abonos` y `boletas`) y las de comunicación (`mensajes_contacto` y `suscriptores_newsletter`).

### ¿Cómo se conecta el backend a la base de datos?

**Respuesta corta:** Con un **pool de conexiones** (`mysql2`): un grupo de conexiones reutilizables, más eficiente que abrir una por petición. Los datos de conexión vienen del `.env`.

**Dónde:** `backend/src/config/db.js`.

---

## 8. Frontend

### ¿Cómo protegen una página para que solo entren ciertos roles?

**Respuesta corta:** Con un componente `Protected` que envuelve la ruta y recibe los roles permitidos. Si no hay sesión, redirige al login; si el rol no corresponde, lo manda a su página de inicio. Por ejemplo, `/admin` acepta `admin` y `empleado`.

**Dónde:** `frontend/src/routes/AppRouter.jsx` y `frontend/src/utils/roles.js` (`homeFor`).

### ¿Cómo sabe el frontend quién es el usuario?

**Respuesta corta:** Un **contexto de React** (`AuthContext`) guarda el usuario para toda la app. Al cargar la página pide `GET /api/auth/me` con el token guardado; si responde bien, el usuario queda "logueado".

**Dónde:** `frontend/src/context/AuthContext.jsx`.

### ¿Qué es el proxy de Vite?

**Respuesta corta:** En desarrollo, Vite redirige las peticiones `/api` al backend (puerto 3001), así el navegador cree que habla con un solo origen y no hay problemas de CORS.

### ¿Cómo muestran u ocultan botones según el rol?

**Respuesta corta:** Al iniciar sesión, el backend envía los **permisos** del usuario (`permisos`). El panel pregunta `can("ventas", "editar")` para decidir si muestra un botón o una sección del menú.

**Dónde:** `frontend/src/pages/AdminPage.jsx` · `components/admin/AdminSidebar.jsx` · `components/admin/DataTable.jsx`.

---

## 9. Demostraciones rápidas para practicar

Practica estas antes: demuestran los conceptos mejor que explicarlos.

| # | Qué quieres demostrar | Cómo |
|---|---|---|
| 1 | La contraseña **no** está guardada en texto | En MySQL: `SELECT correo_usuario, contrasena_usuario FROM usuarios;` — se ve `$argon2id$...` |
| 2 | El **salt** hace distintos dos hashes de la misma clave | En `backend/`: `npm run hash -- "Clave12345"` dos veces — salen hashes **diferentes** |
| 3 | El token vive en `sessionStorage` | Iniciar sesión → DevTools → Application → Session Storage → `sesionCPC` |
| 4 | El JWT **no está cifrado**, está firmado | Copiar el token en jwt.io (solo con cuentas de prueba): se ve `sub`, `rol`, `exp` |
| 5 | Una firma alterada se rechaza | Cambiar un carácter del token en Postman → responde `401 Token inválido o vencido` |
| 6 | **401** vs **403** | Sin token → 401. Con token de un cliente en `/api/admin/usuarios` → 403 |
| 7 | Helmet en acción | DevTools → Network → una petición a `/api` → Response Headers |
| 8 | El rol se ignora en el registro | Postman: `POST /api/auth/registro` con `"rol":"admin"` → se crea como **cliente** |
| 9 | Un empleado no edita catálogos | Iniciar sesión como `valentina.rios@example.com`: sin botones de crear o editar; en Postman, `403` |

> Usa **solo las cuentas de prueba** en las demostraciones. Nunca pegues en un sitio externo un token de una cuenta real.

---

## 10. Límites, mejoras y preguntas difíciles

### ¿Qué le falta al proyecto en seguridad?

**Respuesta honesta:** Estas mejoras están identificadas y pendientes:

| Mejora | Para qué |
|---|---|
| **HTTPS** en producción | Cifrar la comunicación (hoy en local es HTTP) |
| **Recuperación de contraseña** por correo | Que el usuario la restablezca solo |
| **Cerrar las otras sesiones** al cambiar la contraseña | Un token robado dejaría de servir (hoy vive hasta 2 horas) |
| **Verificación de correo** | Confirmar que el correo es real |
| **Cookie HttpOnly** + protección CSRF | Evitar que JavaScript lea el token |
| **Token de renovación** (refresh token) | Sesiones más largas sin tokens largos |
| **Registro de auditoría** | Saber quién cambió qué y cuándo |
| **Segundo factor (2FA)** para admin | Proteger las cuentas más sensibles |

### ¿Cómo probaron el sistema?

**Respuesta honesta:** El repositorio incluye **pruebas automáticas**. En el backend (`npm test` en `backend/`) son **77 pruebas** de integración que levantan la API contra una base de datos de pruebas (`cpc_db_test`, que se crea sola): cálculo de precios, registro y login, permisos por rol, catálogos y servicios, cotizaciones, ventas, cupos (incluida una carrera de 24 reservas simultáneas por 5 cupos), abonos, cancelaciones, contacto y el límite de intentos. En el frontend (`npm test`) hay pruebas de cómo `api.js` traduce las pantallas a la API, de redirecciones por rol, de estilos y de marcado. Responde según lo que tú hayas ejecutado.

### ¿Por qué eligieron estas tecnologías?

- **React/Vite:** componentes reutilizables y desarrollo rápido; ya se usaba en el proyecto.
- **Express:** simple, muy documentado y con un ecosistema enorme de middlewares.
- **MySQL:** es relacional, gratuito y fácil de instalar (XAMPP, Workbench).
- **argon2:** estándar actual para contraseñas.
- **JWT:** sesión sin estado en el servidor, fácil de usar desde React.

### ¿Qué fue lo más difícil o lo que más aprendieron?

Sugerencias de respuesta (elige las que sean ciertas para ti):
- Entender que **el frontend nunca es de fiar** y que toda regla importante debe validarse en el servidor.
- Separar el backend en **capas** para que sea mantenible.
- Pasar un proyecto que funcionaba con datos simulados a una base real **por fases**, sin romperlo.
- Diseñar las tablas del catálogo (un tipo de servicio, varias tablas de detalle).

### Preguntas trampa frecuentes

| Pregunta | Respuesta breve |
|---|---|
| "¿Su contraseña está encriptada?" | Está **hasheada** (no se puede revertir). Encriptar sería reversible. |
| "¿Un JWT es seguro porque está cifrado?" | No está cifrado, está **firmado**. Es seguro porque no se puede **alterar**, no porque sea secreto. |
| "¿CORS protege su API?" | No del todo: lo aplica el navegador. La protección real es autenticación y permisos en el servidor. |
| "¿Qué pasa si un admin pierde su token?" | Vence solo en 2 horas; si se sospecha de robo, se puede bloquear al usuario y el servidor lo rechaza al instante. |
| "¿Por qué no guardar el rol solo en el token?" | Porque podría estar desactualizado; el servidor lo vuelve a consultar. |
| "¿Es seguro que el frontend oculte botones?" | No es seguridad, es comodidad. La seguridad está en el backend. |
| "¿Qué pasa si dos personas reservan el último cupo?" | Solo una lo consigue: el servidor bloquea la fila de cupos (`SELECT ... FOR UPDATE`) dentro de la transacción; la otra recibe "No hay cupos suficientes". Se probó con 24 peticiones simultáneas por 5 cupos: se concretaron exactamente 5. |

---

## 11. ¿Dónde está cada cosa en el código?

| Pregunta | Archivo |
|---|---|
| ¿Dónde se **hashea** la contraseña? | `backend/src/auth/auth.service.js` (`argon2.hash`) |
| ¿Dónde se **verifica** la contraseña al iniciar sesión? | `backend/src/auth/auth.service.js` (`argon2.verify`) |
| ¿Dónde se **genera** el JWT? | `backend/src/auth/auth.service.js` (`jwt.sign`, en `iniciarSesion`) |
| ¿Dónde se **verifica** el JWT? | `backend/src/middlewares/verificarToken.js` |
| ¿Dónde se revisan los **permisos**? | `backend/src/middlewares/permitir.js` |
| ¿Dónde está la **matriz de permisos**? | `backend/src/config/permisos.js` |
| ¿Dónde se configuran **Helmet y CORS**? | `backend/src/app.js` |
| ¿Dónde se **valida** el registro y el login? | `backend/src/auth/auth.schema.js` (Zod) |
| ¿Dónde están las **rutas de login y registro**? | `backend/src/auth/auth.routes.js` |
| ¿Dónde se conecta a **MySQL**? | `backend/src/config/db.js` |
| ¿Dónde están las **consultas SQL**? | Los archivos `*.repository.js` |
| ¿Dónde está la **estructura de la base de datos**? | `backend/database/cpc_auth.sql` |
| ¿Dónde se guardan las **claves y secretos**? | `backend/.env` (plantilla: `.env.example`) |
| ¿Dónde se **guarda el token** en el navegador? | `frontend/src/services/authService.js` |
| ¿Dónde traduce el frontend lo que piden las pantallas a la **API real**? | `frontend/src/services/api.js` |
| ¿Dónde está el **límite de intentos** (fuerza bruta y spam)? | `backend/src/middlewares/limitador.js` |
| ¿Dónde están las **pruebas automáticas**? | `backend/test/` y `frontend/test/` |
| ¿Dónde se **protegen las páginas** por rol? | `frontend/src/routes/AppRouter.jsx` |
| ¿Dónde se redirige según el rol tras el login? | `frontend/src/utils/roles.js` |
| ¿Dónde está el CRUD de **usuarios del panel**? | `backend/src/admin/` |
| ¿Dónde está el CRUD de **catálogos y servicios**? | `backend/src/catalogos/` |
| ¿Dónde se **calcula el total** de una cotización? | `backend/src/cotizaciones/calculo.js` |
| ¿Dónde se **reserva**, se descuentan **cupos**, se registran **abonos** y se **cancela**? | `backend/src/ventas/ventas.service.js` |
| ¿Dónde está el **IVA** y los límites de cantidad? | `backend/src/config/negocio.js` |
| ¿Dónde están las **reglas de negocio** explicadas? | `docs/REGLAS_DE_NEGOCIO.md` |
