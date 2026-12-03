// Salud del servidor, autenticación y recuperación de contraseña.
const { ref, respuesta, SESION, cuerpo, ok } = require("../ayudas");

const usuarioEjemplo = {
  id: 3, nombre: "Mariana Cárdenas", correo: "mariana.cardenas@example.com", telefono: "3001234567", rol: "cliente",
  tipoDocumento: "CC", numeroDocumento: "1020304050", idColegio: null, idCurso: null, fechaRegistro: "2026-11-01T10:00:00.000Z", permisos: {}
};

module.exports = () => ({
  "/": {
    get: {
      tags: ["Salud"], summary: "¿El servidor está vivo?", operationId: "estadoApi",
      description: "No necesita token. Si responde, Express está arriba.",
      responses: { 200: ok("Servidor funcionando", ref("Mensaje"), { mensaje: "API Caminantes por Colombia funcionando" }) }
    }
  },
  "/test-db": {
    get: {
      tags: ["Salud"], summary: "¿Conecta con MySQL?", operationId: "estadoBaseDeDatos",
      description: "Hace una consulta simple al pool de conexiones para comprobar que la base de datos responde.",
      responses: {
        200: ok("Conexión exitosa", { type: "object", properties: { mensaje: { type: "string" }, baseDatos: { type: "string", example: "cpc_db" } } }, { mensaje: "Conexión exitosa con MySQL", baseDatos: "cpc_db" }),
        500: respuesta("ErrorServidor")
      }
    }
  },

  "/auth/registro": {
    post: {
      tags: ["Autenticación"], summary: "Registrar una cuenta", operationId: "registro", security: [],
      description:
        "Crea una cuenta nueva. **El rol lo decide el servidor, nunca el cliente**: se crea como `cliente`, o como `estudiante` si se envían `idColegio` e `idCurso` juntos. " +
        "Cualquier campo `rol` que llegue se descarta (Zod).\n\nLímite de intentos por IP.",
      requestBody: cuerpo(ref("Registro"), {
        nombre: "Laura Gómez", correo: "laura.gomez@example.com", telefono: "3001234567", tipoDocumento: "CC", numeroDocumento: "1090123456", password: "MiClave2026"
      }),
      responses: {
        201: ok("Cuenta creada", ref("RespuestaUsuario"), { mensaje: "Cuenta creada correctamente", usuario: usuarioEjemplo }),
        400: respuesta("Invalido"), 409: respuesta("Conflicto"), 429: respuesta("DemasiadosIntentos")
      }
    }
  },
  "/auth/login": {
    post: {
      tags: ["Autenticación"], summary: "Iniciar sesión", operationId: "login", security: [],
      description:
        "Devuelve un **JWT** firmado que dura 2 horas. Cópialo y pulsa **Authorize** (arriba a la derecha) para probar los endpoints protegidos.\n\n" +
        "El mensaje de error es siempre el mismo (“Correo o contraseña incorrectos”) exista o no el correo, para no revelar qué cuentas hay. " +
        "Solo los intentos **fallidos** cuentan para el límite (`429`).",
      requestBody: cuerpo(ref("Login"), { correo: "mariana.cardenas@example.com", password: "Cpc2026*Demo" }),
      responses: {
        200: ok("Sesión iniciada", ref("RespuestaSesion"), { mensaje: "Sesión iniciada correctamente", token: "eyJhbGciOiJIUzI1NiIs...", usuario: usuarioEjemplo }),
        400: respuesta("Invalido"),
        401: { description: "Credenciales incorrectas o cuenta inactiva.", content: { "application/json": { schema: ref("Mensaje"), example: { mensaje: "Correo o contraseña incorrectos" } } } },
        429: respuesta("DemasiadosIntentos")
      }
    }
  },
  "/auth/me": {
    get: {
      tags: ["Autenticación"], summary: "¿Quién soy? (sesión actual)", operationId: "perfil", security: SESION,
      description: "Devuelve el usuario del token, con su rol y su matriz de permisos. El frontend lo llama al abrir la aplicación.",
      responses: { 200: ok("Usuario de la sesión", ref("RespuestaUsuario")), 401: respuesta("NoAutenticado") }
    },
    patch: {
      tags: ["Autenticación"], summary: "Cambiar correo o teléfono (Mi cuenta)", operationId: "perfilEditar", security: SESION,
      description: "Cambiar el **correo** exige confirmar la contraseña actual (`contrasenaActual`). Cambiar solo el teléfono no la pide.",
      requestBody: cuerpo(ref("PerfilEditar"), { telefono: "3009998877" }),
      responses: { 200: ok("Perfil actualizado", ref("RespuestaUsuario"), { mensaje: "Datos actualizados correctamente" }), 400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 409: respuesta("Conflicto"), 429: respuesta("DemasiadosIntentos") }
    }
  },
  "/auth/password": {
    patch: {
      tags: ["Autenticación"], summary: "Cambiar la contraseña (con sesión)", operationId: "cambiarPassword", security: SESION,
      description: "Pide la contraseña actual. La nueva debe tener mínimo 8 caracteres y ser distinta. Se guarda con argon2id.",
      requestBody: cuerpo(ref("CambioPassword"), { contrasenaActual: "Cpc2026*Demo", contrasenaNueva: "NuevaClave2026" }),
      responses: { 200: ok("Contraseña actualizada", ref("Mensaje"), { mensaje: "Contraseña actualizada correctamente" }), 400: respuesta("Invalido"), 401: respuesta("NoAutenticado"), 429: respuesta("DemasiadosIntentos") }
    }
  },

  "/auth/olvide-password": {
    post: {
      tags: ["Recuperar contraseña"], summary: "Paso 1: pedir el enlace por correo", operationId: "olvidePassword", security: [],
      description:
        "Si el correo es de una cuenta **activa**, se envía un enlace con un token aleatorio de 64 caracteres (vale **30 minutos** y se usa **una sola vez**; en la base solo se guarda su hash SHA-256).\n\n" +
        "**Siempre responde lo mismo, exista o no la cuenta**, para no revelar qué correos están registrados. Solo se envía un correo por minuto por cuenta.\n\n" +
        "En desarrollo, sin Gmail configurado, el enlace se imprime en la consola del backend.",
      requestBody: cuerpo(ref("OlvidePassword"), { correo: "mariana.cardenas@example.com" }),
      responses: {
        200: ok("Solicitud recibida", ref("Mensaje"), { mensaje: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Revisa también la carpeta de spam." }),
        400: respuesta("Invalido"), 429: respuesta("DemasiadosIntentos")
      }
    }
  },
  "/auth/restablecer-password": {
    post: {
      tags: ["Recuperar contraseña"], summary: "Paso 2: crear la contraseña nueva con el token", operationId: "restablecerPassword", security: [],
      description: "Valida el token (que exista, no haya vencido y no se haya usado), guarda la contraseña nueva, invalida los demás enlaces de la cuenta y envía un aviso por correo.",
      requestBody: cuerpo(ref("RestablecerPassword"), { token: "a".repeat(64), contrasenaNueva: "NuevaClave2026" }),
      responses: {
        200: ok("Contraseña actualizada", ref("Mensaje"), { mensaje: "Contraseña actualizada correctamente. Ya puedes iniciar sesión." }),
        400: { description: "Datos inválidos, o el enlace no es válido / ya venció / ya se usó.", content: { "application/json": { schema: ref("ErrorValidacion"), example: { mensaje: "El enlace no es válido o ya venció. Solicita uno nuevo." } } } },
        429: respuesta("DemasiadosIntentos")
      }
    }
  }
});
