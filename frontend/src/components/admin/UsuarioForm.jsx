import { useState } from "react";
import { ENTITIES } from "../../data/adminSchema";

const TIPOS_DOC = ENTITIES.usuarios.fields.find(
  (f) => f.key === "tipo_documento_usuario",
).options;

function Group({ id, label, required, hint, full, children }) {
  return (
    <div className={"form-group" + (full ? " full" : "")}>
      <label className="form-label" htmlFor={id}>
        {label} {required && <span className="form-required">*</span>}
      </label>
      {children}
      {hint && <div className="form-hint">{hint}</div>}
    </div>
  );
}

// Formulario de usuarios. Al editar solo se cambian nombre, correo y rol; si el
// rol es Estudiante aparecen colegio y curso (con otros roles se quitan).
// Al crear se piden además contraseña y documento.
export default function UsuarioForm({ row, model }) {
  const creating = !row;
  const [rolId, setRolId] = useState(String(row?.id_rol_usuario ?? 2));
  const [colegioId, setColegioId] = useState(
    String(row?.id_colegio_usuario ?? ""),
  );
  const esEstudiante = model.getRecord("roles", rolId)?.codigo_rol === "estudiante";
  const id = (key) => `f_usuarios_${key}`;
  const cursos = colegioId
    ? model.fkOptions("curso", null, {
        field: "id_colegio_curso",
        equals: colegioId,
      })
    : [];
  const cursoActual = cursos.some(
    (o) => String(o.value) === String(row?.id_curso_pertenece_usuario),
  )
    ? String(row.id_curso_pertenece_usuario)
    : "";

  return (
    <>
      <Group id={id("nombres_usuario")} label="Nombres completos" required full>
        <input
          id={id("nombres_usuario")}
          name="nombres_usuario"
          className="form-input"
          type="text"
          defaultValue={row?.nombres_usuario ?? ""}
          required
        />
      </Group>
      <Group id={id("correo_usuario")} label="Correo electrónico" required>
        <input
          id={id("correo_usuario")}
          name="correo_usuario"
          className="form-input"
          type="email"
          defaultValue={row?.correo_usuario ?? ""}
          required
        />
      </Group>
      <Group
        id={id("id_rol_usuario")}
        label="Rol"
        required
        hint="Estudiante pide colegio y curso; Cliente y Administrador no."
      >
        <select
          id={id("id_rol_usuario")}
          name="id_rol_usuario"
          className="form-input form-select"
          value={rolId}
          onChange={(e) => setRolId(e.target.value)}
          required
        >
          {model.fkOptions("roles", rolId).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </Group>

      {creating && (
        <>
          <Group
            id={id("contrasena_usuario")}
            label="Contraseña"
            required
            hint="Mínimo 8 caracteres."
          >
            <input
              id={id("contrasena_usuario")}
              name="contrasena_usuario"
              className="form-input"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </Group>
          <Group id={id("telefono_usuario")} label="Teléfono">
            <input
              id={id("telefono_usuario")}
              name="telefono_usuario"
              className="form-input"
              type="text"
            />
          </Group>
          <Group
            id={id("tipo_documento_usuario")}
            label="Tipo de documento"
            required
          >
            <select
              id={id("tipo_documento_usuario")}
              name="tipo_documento_usuario"
              className="form-input form-select"
              defaultValue="CC"
            >
              {TIPOS_DOC.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Group>
          <Group
            id={id("numero_documento_usuario")}
            label="N.º de documento"
            required
          >
            <input
              id={id("numero_documento_usuario")}
              name="numero_documento_usuario"
              className="form-input"
              type="text"
              required
            />
          </Group>
        </>
      )}

      {esEstudiante && (
        <>
          <Group id={id("id_colegio_usuario")} label="Colegio" required>
            <select
              id={id("id_colegio_usuario")}
              name="id_colegio_usuario"
              className="form-input form-select"
              value={colegioId}
              onChange={(e) => setColegioId(e.target.value)}
              required
            >
              <option value="">— Selecciona un colegio —</option>
              {model.fkOptions("colegios", colegioId).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Group>
          <Group id={id("id_curso_pertenece_usuario")} label="Curso" required>
            <select
              key={"curso-" + colegioId}
              id={id("id_curso_pertenece_usuario")}
              name="id_curso_pertenece_usuario"
              className="form-input form-select"
              defaultValue={cursoActual}
              required
            >
              <option value="">
                {colegioId
                  ? "— Selecciona un curso —"
                  : "— Primero elige el colegio —"}
              </option>
              {cursos.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Group>
        </>
      )}
    </>
  );
}
