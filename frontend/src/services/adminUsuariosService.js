// Gestión de usuarios del panel de administración (backend real).
import { API, peticion } from "./authService.js";

const BASE = `${API}/admin/usuarios`;

export const listarUsuariosAPI = (token) => peticion(BASE, { token });
// Lista mínima (id, nombre, correo) para mostrar compradores: también la ve el empleado
export const listarDirectorioAPI = (token) =>
  peticion(`${BASE}/directorio`, { token });
export const crearUsuarioAPI = (token, datos) =>
  peticion(BASE, { metodo: "POST", datos, token });
export const editarUsuarioAPI = (token, id, datos) =>
  peticion(`${BASE}/${id}`, { metodo: "PATCH", datos, token });

// Backend -> filas con los nombres de columna que usa la tabla del panel
export const aFilaUsuario = (u) => ({
  id_usuario: u.id,
  nombres_usuario: u.nombre,
  correo_usuario: u.correo,
  telefono_usuario: u.telefono || "",
  tipo_documento_usuario: u.tipoDocumento,
  numero_documento_usuario: u.numeroDocumento,
  id_rol_usuario: u.idRol,
  id_estado_usuario: u.idEstado,
  id_colegio_usuario: u.idColegio,
  id_curso_pertenece_usuario: u.idCurso,
  fecha_registro_usuario: u.fechaRegistro,
});

export const aFilaDirectorio = (u) => ({
  id_usuario: u.id,
  nombres_usuario: u.nombre,
  correo_usuario: u.correo,
  id_estado_usuario: u.idEstado,
});

export const aFilaRol = (r) => ({
  id_rol: r.id,
  nombre_rol: r.nombre,
  codigo_rol: r.codigo,
});

const num = (v) =>
  v === null || v === undefined || v === "" || !Number.isFinite(Number(v))
    ? null
    : Number(v);

// Formulario del panel -> cuerpo que espera el backend
export function aCuerpoUsuario(f, crear) {
  const cuerpo = {
    nombre: f.nombres_usuario,
    correo: f.correo_usuario,
    idRol: num(f.id_rol_usuario),
    idColegio: num(f.id_colegio_usuario),
    idCurso: num(f.id_curso_pertenece_usuario),
  };
  if (!crear) return cuerpo;
  return {
    ...cuerpo,
    password: f.contrasena_usuario,
    telefono: f.telefono_usuario || "",
    tipoDocumento: f.tipo_documento_usuario,
    numeroDocumento: f.numero_documento_usuario,
  };
}
