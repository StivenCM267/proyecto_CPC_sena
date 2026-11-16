# CPC — autenticación real y resto del sitio simulado con JSON

Esta entrega reduce el backend a autenticación, siguiendo la organización del ejemplo del hotel. Las pantallas y estilos de CPC no se modificaron. Del código existente del frontend solo cambió `src/services/api.js`, para decidir entre la API de autenticación y los datos simulados. Se añadieron el servicio de simulación y su JSON inicial.

## Qué es real y qué es simulación

| Parte | Funcionamiento |
| --- | --- |
| Registro, login, sesión, logout, cambio de contraseña y datos de la propia cuenta | API + MariaDB, con Argon2id. |
| Catálogo, planes, colegios y cursos visibles | JSON. |
| Reservas, cotizaciones, pagos/abonos, boletas y panel administrativo | Simulación local. No se guardan en MariaDB ni realizan cobros o reservas reales. |
| Usuarios creados/editados dentro del panel administrativo | Registros simulados. No crean ni modifican credenciales reales. |
| Mensajes de contacto y suscripciones | Simulación local; no se envían correos. |

Los cambios de la simulación se conservan como JSON en `localStorage` del navegador (`cpc-simulation-auth-only-v1`). No se escriben en el archivo fuente ni se comparten entre equipos. No uses esos módulos para operaciones reales. Los textos originales se conservaron por tu solicitud; sus confirmaciones de reservas/pagos representan solamente la maqueta.

## Carpetas del backend

```text
backend/
  database/schema.sql
  scripts/
    init-db.js
    setup-db-user.js
    create-admin.js
    seed-demo.js
    cleanup-auth.js
  src/
    app.js
    server.js
    config/database.js
    auth/
      auth.routes.js
      auth.controller.js
      auth.service.js
      auth.repository.js
      auth.schema.js
      token.service.js
      colegios.json
      cursos.json
    middleware/
    services/demoAccounts.js
```

Las referencias de colegio y curso del backend solo validan el registro estudiantil. No crean tablas adicionales ni implementan gestión escolar. Editar colegios en el panel simulado no modifica estas referencias de autenticación.

Se conservaron Argon2, CORS, Zod y Helmet como bibliotecas de seguridad, más Express y mysql2 para servidor y conexión. El ejemplo del hotel usa JWT, pero aquí se mantienen los tokens opacos ya implementados con `node:crypto`, sin añadir `jsonwebtoken` ni cambiar cómo el frontend maneja la sesión.

## Base mínima

La base **nueva** se llama `cpc_auth` por defecto. El SQL solo crea estas tablas:

| Tabla | Para qué sirve |
| --- | --- |
| `users` | Cuenta, hash Argon2id, rol, estado y datos del propio perfil. |
| `auth_sessions` | Sesiones, huellas de tokens, vencimientos y revocación. |
| `refresh_history` | Detectar el reuso de un token de renovación. |
| `auth_limits` | Limitar intentos de registro/login y otras acciones de autenticación. |

Los roles son valores controlados de la cuenta; no necesitan otra tabla. No hay tablas de reservas, ventas, abonos, catálogo, colegios o cursos. No se borran tablas de tu base anterior: esta versión instala un esquema separado.

## Instalación en Windows

Necesitas Node.js 24+ y MariaDB en ejecución. El esquema y la autenticación se comprobaron con MariaDB 10.4.32, la versión que indicaste. Desde la carpeta `cpc-react`:

```powershell
npm ci
Copy-Item backend/.env.example backend/.env
notepad backend/.env
```

No copies de nuevo `.env.example` si ya configuraste `.env`. Cambia estos valores según tu servidor:

```env
NODE_ENV=development
PORT=3001
FRONTEND_ORIGIN=http://localhost:5173
API_ORIGIN=http://localhost:3001
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=cpc_auth
DB_USER=cpc_auth_app
DB_PASSWORD="CAMBIA_ESTO_POR_UNA_CLAVE_PROPIA_LARGA"
DB_ACCOUNT_HOST=127.0.0.1
```

La contraseña de `DB_PASSWORD` debe ser propia, de al menos 16 caracteres. Corresponde al usuario SQL, no a una cuenta del sitio. No dejes textos de ejemplo.

**Solo para la instalación**, añade al mismo `.env`:

```env
DB_ADMIN_USER=root
DB_ADMIN_PASSWORD=""
```

Deja `DB_ADMIN_PASSWORD` vacío únicamente si tu root no tiene contraseña. En caso contrario, escribe su contraseña real. El instalador ya no toma la contraseña de la aplicación como contraseña de root si falta esa variable. Escribir el valor vacío en `.env` evita el problema de PowerShell al eliminar variables vacías.

Ejecuta uno por uno; si alguno falla, no continúes:

```powershell
npm run db:init
npm run db:user -w backend
```

El primero crea únicamente la base y las cuatro tablas. El segundo crea un usuario SQL con permisos sobre esas cuatro tablas, sin permisos de crear/borrar tablas ni administrar usuarios. No sobrescriben una instalación anterior ni un usuario SQL existente. Después retira `DB_ADMIN_USER` y `DB_ADMIN_PASSWORD` del `.env`.

Para cuentas de prueba:

```powershell
npm run seed:demo
```

Los tres accesos están en [docs/ACCESOS_DEMO.md](docs/ACCESOS_DEMO.md). Este comando es opcional y está bloqueado en producción. Para crear tu propio administrador usa `npm run create-admin -w backend` con `ADMIN_EMAIL`, `ADMIN_NAME` y `ADMIN_PASSWORD` definidos temporalmente. El registro público no permite elegir rol administrador.

## Iniciar los servidores

```powershell
npm run dev
```

Frontend: http://localhost:5173. Backend: http://localhost:3001/api/health. La respuesta del backend indica `scope: "auth"`.

También puedes usar dos terminales, desde la raíz:

```powershell
npm run dev -w backend
```

```powershell
npm run dev -w frontend
```

No ejecutes ambas alternativas simultáneamente. Para detener, Ctrl+C. Para compilar: `npm run build`; para servir la compilación: `npm start` y abre http://localhost:3001.

## Sesiones

- Acceso: 15 minutos.
- Renovación: hasta 7 días desde el login, sin extender el vencimiento absoluto.
- Inactividad del servidor: 24 horas.
- Cookies HttpOnly para acceso/renovación, SameSite Strict y Secure al configurar producción HTTPS.
- Logout revoca la sesión. Cambiar contraseña revoca las demás sesiones.
- La base almacena huellas de tokens; las contraseñas usan Argon2id, nunca SHA-256.
- El registro desde una confirmación de reserva invitada crea una cuenta real normal. La reserva permanece simulada y se vincula localmente a esa cuenta. No hay tabla de invitados ni endpoint de reservas en el backend.

## Probar

Las pruebas de simulación, estilos y rutas no requieren base de datos:

```powershell
node --test frontend/test/simulation.test.js frontend/test/styles.test.js frontend/test/roles.test.js
```

### Estructura del frontend

- `src/pages/`: una pantalla por ruta. `PortalPage` sirve a Mi cuenta y Mi viaje; `AdminPage` y `PlanPage` orquestan estado y llamadas.
- `src/components/`: piezas por área (`portal`, `admin`, `plan`, `home`, `catalog`, `layout`, `common`).
- `src/utils/`: lógica pura sin HTML (`portalModel`, `adminModel`, `planModel`, `format`).
- `src/data/adminSchema.js`: definición de las tablas del panel (campos, columnas, grupos).
- `public/css/`: las hojas de estilo originales; no se editan (`styles.test.js` comprueba sus hashes).
- `npm run lint -w frontend` revisa el código; `npm test` incluye pruebas de marcado e interacción.

Para `npm test` se requiere una instancia MariaDB de pruebas y un usuario con permisos de crear/eliminar bases temporales. En una terminal separada configura `CPC_TEST_DATABASES=1`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_ADMIN_USER` y `DB_ADMIN_PASSWORD` de esa instancia. Las pruebas crean bases `cpc_test_<aleatorio>` y las eliminan al finalizar. No uses credenciales administrativas para arrancar la aplicación normalmente.

## Si aparece un error

- `.env not found`: crea el archivo dentro de `backend`, no en la raíz ni como `.env.txt`.
- `Access denied`: revisa las credenciales y que `db:user` haya finalizado; no confundas contraseña SQL con la del sitio.
- `global_priv is corrupt`: es corrupción de la tabla interna de permisos de tu instalación MariaDB. Simplificar este proyecto no repara esa tabla. Respalda y repara el servidor antes de intentar crear usuarios SQL nuevamente.
- Base/usuario ya existentes: no los borres automáticamente. Usa una base nueva o configura la conexión existente correctamente.

Esta entrega no modifica el proyecto del hotel: solo lo toma como referencia. No incluye nuevas funciones de negocio ni cambia la interfaz.
