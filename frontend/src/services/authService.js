// Conexión con el backend de autenticación (Express + MySQL + JWT).
// El token se guarda en sessionStorage, igual que en el proyecto Hotel Paraíso.
export const API = import.meta.env?.VITE_API_URL || "/api";
const CLAVE_SESION = "sesionCPC";

/* ---------- sessionStorage ---------- */
export function leerSesion() {
  try {
    const sesion = JSON.parse(sessionStorage.getItem(CLAVE_SESION) || "null");
    if (!sesion?.token || !sesion?.rol || sesion?.id == null) return null;
    return sesion;
  } catch {
    return null;
  }
}

export function guardarSesion({ rol, id, token }) {
  sessionStorage.setItem(CLAVE_SESION, JSON.stringify({ rol, id, token }));
}

export function borrarSesion() {
  sessionStorage.removeItem(CLAVE_SESION);
}

// Lee la fecha de vencimiento (exp) que trae el JWT
export function sesionExpirada(sesion) {
  try {
    const payload = JSON.parse(
      atob(sesion.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

/* ---------- Forma del usuario que espera el frontend del CPC ---------- */
export function aUsuarioCPC(u) {
  return {
    id: u.id,
    name: u.nombre,
    email: u.correo,
    phone: u.telefono || "",
    role: u.rol,
    permissions: u.permisos || {}, // { sección: ["ver","crear","editar"] }
    profile: {
      documentType: u.tipoDocumento,
      document: u.numeroDocumento,
      schoolId: u.idColegio,
      courseId: u.idCurso,
      registeredAt: u.fechaRegistro,
    },
  };
}

/* ---------- Peticiones ---------- */
export async function peticion(url, { metodo = "GET", datos, token } = {}) {
  let respuesta;
  try {
    respuesta = await fetch(url, {
      method: metodo,
      headers: {
        ...(datos ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: datos ? JSON.stringify(datos) : undefined,
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor.");
  }

  const resultado = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    // Si Zod devolvió errores por campo, se muestra el primero
    const detalle = Object.values(resultado.errores || {})[0]?.[0];
    throw Object.assign(
      new Error(detalle || resultado.mensaje || "Error en la solicitud."),
      { status: respuesta.status },
    );
  }
  return resultado;
}

const enviar = (ruta, opciones) => peticion(`${API}/auth${ruta}`, opciones);

export const iniciarSesionAPI = (correo, password) =>
  enviar("/login", { metodo: "POST", datos: { correo, password } });

export const registrarClienteAPI = (d) =>
  enviar("/registro", {
    metodo: "POST",
    datos: {
      nombre: d.name?.trim(),
      correo: d.email?.trim().toLowerCase(),
      telefono: d.phone?.trim() || "",
      tipoDocumento: d.documentType,
      numeroDocumento: d.document?.trim(),
      password: d.password,
      idColegio: d.schoolId || null,
      idCurso: d.courseId || null,
    },
  });

// Mi cuenta: teléfono o correo (el correo pide la contraseña actual) y cambio de contraseña
export const actualizarPerfilAPI = async (token, datos) =>
  (await peticion(`${API}/auth/me`, { metodo: "PATCH", datos, token })).usuario;

export const cambiarPasswordAPI = (token, datos) =>
  peticion(`${API}/auth/password`, { metodo: "PATCH", datos, token });

// Recuperar contraseña por correo (rutas públicas: no llevan token de sesión)
export const solicitarRecuperacionAPI = (correo) =>
  enviar("/olvide-password", { metodo: "POST", datos: { correo } });

export const restablecerPasswordAPI = (token, contrasenaNueva) =>
  enviar("/restablecer-password", { metodo: "POST", datos: { token, contrasenaNueva } });

export const obtenerPerfilAPI = async (token) =>
  (await enviar("/me", { token })).usuario;
