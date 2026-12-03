# Caminantes por Colombia (CPC)

Plataforma web de turismo: sitio público, cuenta de clientes y estudiantes (Mi cuenta / Mi viaje) y panel de administración. Proyecto académico del SENA (Análisis y Desarrollo de Software).

```
cpc-react/
├── backend/    API (Node.js + Express + MySQL)
├── frontend/   Aplicación (React + Vite)
└── docs/       Reglas de negocio, plan por fases y preguntas y respuestas
```

## Requisitos

- **Node.js 22 o superior**
- **MySQL 8** o **MariaDB 10.5 o superior** (por ejemplo, el que trae XAMPP)

## Puesta en marcha

**1. Base de datos.** Importa `backend/database/cpc_auth.sql` (crea la base `cpc_db` con sus 27 tablas y los datos de ejemplo):

```bash
mysql -u root -p < backend/database/cpc_auth.sql
```

> Si ya tenías una versión anterior, no la borres: aplica en orden las migraciones que te falten (`backend/database/migracion_fase1.sql` … `migracion_fase6.sql`).

**2. Backend.**

```bash
cd backend
npm install
cp .env.example .env      # y completa DB_USER, DB_PASSWORD y JWT_SECRET (y MAIL_USER / MAIL_PASS si quieres enviar correos de verdad: ver abajo).
npm run dev               # http://localhost:3001
```

Comprueba que responde: `http://localhost:3001/api/test-db`.

**3. Frontend.**

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

El frontend redirige `/api` al backend (puerto 3001), así que no hay que configurar nada más.

## Documentación de la API (Swagger / OpenAPI)

Con el backend encendido (`npm run dev` en `backend/`) abre **http://localhost:3001/api/docs**: es Swagger UI, donde puedes ver los 33 endpoints y probarlos desde el navegador. Para los que tienen candado: haz `POST /auth/login`, copia el `token`, pulsa **Authorize** y pégalo.

- La especificación OpenAPI 3.0 está en **http://localhost:3001/api/openapi.json** y exportada en `docs/openapi.json` (se puede importar en Postman o Insomnia). Para regenerarla: `npm run openapi` (en `backend/`).
- No se escribe a mano: los cuerpos de las peticiones salen de los esquemas Zod, los catálogos de `catalogos.config.js` y los permisos de `config/permisos.js`. Una prueba automática falla si agregas una ruta sin documentarla.
- **En producción no se publica** (le daría un mapa de la API a quien quiera atacarla). Para activarla igualmente: `DOCS_ENABLED=true` en el `.env`.

## Recuperación de contraseña por correo (Gmail)

El enlace de "¿Olvidaste tu contraseña?" se envía por SMTP con Gmail. En `backend/.env` completa `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` y `FRONTEND_URL` (ver `.env.example`). `MAIL_PASS` es una **contraseña de aplicación** de 16 caracteres (se crea en https://myaccount.google.com/apppasswords; exige la verificación en dos pasos), no la contraseña normal de Gmail.

Si no configuras el correo (solo en desarrollo), el mensaje con el enlace se imprime en la consola del backend, así puedes probar el flujo sin Gmail. El archivo `.env` está en `.gitignore`: nunca lo subas a GitHub.

## Cuentas de prueba

Contraseña de todas: `Cpc2026*Demo` (cámbiala o bórralas antes de publicar el sistema).

| Rol | Correo |
|---|---|
| Administrador | diego.pena@example.com |
| Empleado | valentina.rios@example.com |
| Cliente | mariana.cardenas@example.com |
| Estudiante | camila.restrepo@example.com |

## Pruebas automáticas

```bash
cd backend  && npm test     # 77 pruebas de integración (usan la base cpc_db_test, que se crea sola)
cd frontend && npm test
```

Las del backend necesitan que el usuario de MySQL del `.env` pueda crear bases de datos (`root` puede). Nunca tocan tu base `cpc_db`.

## Documentación

- [`docs/REGLAS_DE_NEGOCIO.md`](docs/REGLAS_DE_NEGOCIO.md): las reglas del sistema, una por una.
- [`docs/PLAN_DE_FASES.md`](docs/PLAN_DE_FASES.md): cómo se construyó por fases y qué decisiones se tomaron.
- [`docs/PREGUNTAS_Y_RESPUESTAS.md`](docs/PREGUNTAS_Y_RESPUESTAS.md): preguntas frecuentes sobre tecnologías, seguridad y dónde está cada parte del código.

## Trabajo en equipo (ramas)

`main` es lo estable y `develop` es donde se integra el trabajo. Cada tarea va en su rama (`feature/...`, `fix/...`) y se une con un Pull Request hacia `develop`. Mensajes de commit: `tipo(alcance): descripción`, por ejemplo `feat(backend): crear ventas descontando cupos`.

## Seguridad en pocas palabras

Contraseñas con **argon2id**; sesión con **JWT** (2 horas) en `sessionStorage`; **Helmet**, **CORS** y límite de intentos; validación con **Zod** y consultas parametrizadas; los permisos se verifican en el servidor en cada petición.

## Archivos que ya no existen (Fase 5)

La simulación del navegador se retiró. Si vienes de una versión anterior, elimina:

```bash
git rm frontend/src/services/simulation.js frontend/src/data/simulation.json \
       frontend/test/simulation.test.js frontend/test/render.test.js
```
