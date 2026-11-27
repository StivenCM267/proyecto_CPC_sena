const test = require("node:test");
const assert = require("node:assert/strict");
const { iniciar, CUENTAS } = require("./helpers");

let api, admin, empleado, cliente;
test.before(async () => {
  api = await iniciar();
  [admin, empleado, cliente] = await Promise.all([CUENTAS.admin, CUENTAS.empleado, CUENTAS.cliente].map((c) => api.login(c)));
});
test.after(async () => { await api.cerrar(); });

const catalogo = (metodo, ruta, token, cuerpo) => api.http(metodo, `/admin/catalogos${ruta}`, token, cuerpo);

test("modelo del panel: el admin ve todo; el empleado, lo que su rol permite; el cliente, nada", async () => {
  const a = await catalogo("GET", "", admin);
  for (const t of ["destinos", "colegios", "curso", "estados_usuario", "estados_colegio", "estados_ventas", "metodos_pagos", "codigos_descuento", "servicios_adicionales", "catalogo_items", "ventas", "abonos"]) {
    assert.ok(Array.isArray(a[t]), t);
  }
  const e = await catalogo("GET", "", empleado);
  assert.ok(e.destinos && e.ventas && e.estados_ventas && e.catalogo_items);
  assert.equal((await catalogo("GET", "", cliente)).http, 403);
  assert.equal((await catalogo("GET", "")).http, 401);
});

test("destinos: crear ignora campos extra y el id; '' se guarda como NULL; duplicado 409; estado inválido 400", async () => {
  const r = await catalogo("POST", "/destinos", admin, { nombre_destino: "Villa de Leyva, Boyacá", descripcion_destino: "Pueblo colonial.", imagen_destino: "", id_destino: 999, hack: "x" });
  assert.equal(r.http, 201);
  assert.equal(r.registro.id_destino, 6);
  assert.equal(r.registro.imagen_destino, null);
  assert.equal(r.registro.estado_destino, "activo");
  assert.equal((await catalogo("POST", "/destinos", admin, { nombre_destino: "Villa de Leyva, Boyacá", descripcion_destino: "otra" })).http, 409);
  assert.equal((await catalogo("POST", "/destinos", admin, { nombre_destino: "X Y", descripcion_destino: "d", estado_destino: "borrado" })).http, 400);
  assert.equal((await catalogo("POST", "/destinos", admin, { nombre_destino: "Otro" })).http, 400);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM destinos")), 6);
});

test("destinos: editar parcial, inexistente 404, sin datos 400, id inválido 400; no existe DELETE", async () => {
  const r = await catalogo("PATCH", "/destinos/6", admin, { estado_destino: "inactivo", imagen_destino: "imagenes/villa.webp" });
  assert.equal(r.http, 200);
  assert.equal(r.registro.estado_destino, "inactivo");
  assert.equal(r.registro.nombre_destino, "Villa de Leyva, Boyacá");
  assert.equal((await catalogo("PATCH", "/destinos/999", admin, { estado_destino: "activo" })).http, 404);
  assert.equal((await catalogo("PATCH", "/destinos/6", admin, {})).http, 400);
  assert.equal((await catalogo("PATCH", "/destinos/abc", admin, { estado_destino: "activo" })).http, 400);
  assert.equal((await catalogo("DELETE", "/destinos/1", admin)).http, 404);
});

test("el empleado puede consultar destinos pero no crearlos ni editarlos", async () => {
  assert.equal((await catalogo("GET", "/destinos", empleado)).http, 200);
  assert.equal((await catalogo("POST", "/destinos", empleado, { nombre_destino: "Hack Town", descripcion_destino: "d" })).http, 403);
  assert.equal((await catalogo("PATCH", "/colegios/1", empleado, { num_estudiantes_colegio: 1 })).http, 403);
  assert.equal((await catalogo("GET", "/destinos", cliente)).http, 403);
});

test("seguridad: secciones inventadas, inyección en el nombre de la sección y valores con comillas", async () => {
  assert.equal((await catalogo("GET", "/usuarios", admin)).http, 404);
  assert.equal((await catalogo("GET", "/constructor", admin)).http, 404);
  assert.equal((await catalogo("GET", "/destinos%3B%20DROP%20TABLE%20usuarios", admin)).http, 404);
  const peligro = "x'; DROP TABLE usuarios;--";
  assert.equal((await catalogo("POST", "/metodos_pagos", admin, { nombre_metodo: peligro })).http, 201);
  assert.equal(await api.escalar("SELECT nombre_metodo FROM metodos_pagos WHERE nombre_metodo LIKE 'x%'"), peligro);
  assert.ok(Number(await api.escalar("SELECT COUNT(*) FROM usuarios")) > 0);
});

test("colegios y cursos: validaciones, duplicados y referencias", async () => {
  const col = await catalogo("POST", "/colegios", admin, { nombre_colegio: "Colegio Boyacá", correo_colegio: "CONTACTO@boyaca.edu.co", tel_colegio: "3001112222", direccion_colegio: "Calle 1 # 2-3", num_estudiantes_colegio: 30 });
  assert.equal(col.http, 201);
  assert.equal(col.registro.correo_colegio, "contacto@boyaca.edu.co");
  assert.equal(col.registro.id_estado_colegio, 1);
  const base = { tel_colegio: "1", direccion_colegio: "d", num_estudiantes_colegio: 1 };
  assert.equal((await catalogo("POST", "/colegios", admin, { ...base, nombre_colegio: "Colegio Z", id_estado_colegio: 77 })).http, 400);
  assert.equal((await catalogo("POST", "/colegios", admin, { ...base, nombre_colegio: "Colegio Y", num_estudiantes_colegio: -5 })).http, 400);
  assert.equal((await catalogo("POST", "/colegios", admin, { ...base, nombre_colegio: "Colegio San José" })).http, 409);
  const id = col.registro.id_colegio;
  assert.equal((await catalogo("POST", "/curso", admin, { nombre_curso: "10-A", id_colegio_curso: id })).http, 201);
  assert.equal((await catalogo("POST", "/curso", admin, { nombre_curso: "10-A", id_colegio_curso: id })).http, 409);
  assert.equal((await catalogo("POST", "/curso", admin, { nombre_curso: "9-A", id_colegio_curso: 99 })).http, 400);
});

test("un colegio inactivo no acepta inscripciones nuevas (regla 3.3)", async () => {
  const [colegio] = await api.filas("SELECT id_colegio FROM colegios WHERE nombre_colegio = 'Colegio Boyacá'");
  const [curso] = await api.filas("SELECT id_curso FROM curso WHERE id_colegio_curso = ?", [colegio.id_colegio]);
  const registro = { nombre: "Nuevo Alumno", correo: "alumno@example.com", tipoDocumento: "TI", numeroDocumento: "5550001", password: "MiClave2026", idColegio: colegio.id_colegio, idCurso: curso.id_curso };
  await catalogo("PATCH", `/colegios/${colegio.id_colegio}`, admin, { id_estado_colegio: 2 });
  assert.equal((await api.http("POST", "/auth/registro", null, registro)).http, 400);
  await catalogo("PATCH", `/colegios/${colegio.id_colegio}`, admin, { id_estado_colegio: 1 });
  assert.equal((await api.http("POST", "/auth/registro", null, registro)).http, 201);
});

test("estados y métodos de pago: renombrar y duplicados", async () => {
  assert.equal((await catalogo("PATCH", "/estados_ventas/3", admin, { descripcion_estado: "Pagado total" })).http, 200);
  assert.equal((await catalogo("PATCH", "/estados_ventas/2", admin, { descripcion_estado: "Pagado total" })).http, 409);
  assert.equal((await catalogo("POST", "/metodos_pagos", admin, { nombre_metodo: "Daviplata" })).http, 201);
  assert.equal((await catalogo("POST", "/metodos_pagos", admin, { nombre_metodo: "Daviplata" })).http, 409);
});

test("códigos de descuento: mayúsculas, rango del porcentaje y formato; el empleado solo los ve", async () => {
  const r = await catalogo("POST", "/codigos_descuento", admin, { codigo: " verano25 ", porcentaje_descuento: 0.15 });
  assert.equal(r.http, 201);
  assert.equal(r.registro.codigo, "VERANO25");
  assert.equal(r.registro.estado_codigo, "activo");
  assert.equal((await catalogo("POST", "/codigos_descuento", admin, { codigo: "PROM11", porcentaje_descuento: 0.2 })).http, 409);
  const mal = await catalogo("POST", "/codigos_descuento", admin, { codigo: "MALO1", porcentaje_descuento: 10 });
  assert.equal(mal.http, 400);
  assert.match(mal.mensaje, /no puede superar 1/);
  for (const cuerpo of [{ codigo: "MALO2", porcentaje_descuento: 0 }, { codigo: "MAL O!", porcentaje_descuento: 0.1 }, { codigo: "AB", porcentaje_descuento: 0.1 }]) {
    assert.equal((await catalogo("POST", "/codigos_descuento", admin, cuerpo)).http, 400, JSON.stringify(cuerpo));
  }
  assert.ok((await catalogo("GET", "", empleado)).codigos_descuento.length >= 3);
  assert.equal((await catalogo("POST", "/codigos_descuento", empleado, { codigo: "HACK10", porcentaje_descuento: 0.5 })).http, 403);
});

test("el endpoint público NO publica los códigos de descuento", async () => {
  const r = await api.http("GET", "/catalogo/publico");
  assert.equal(r.http, 200);
  assert.deepEqual(Object.keys(r).filter((k) => k !== "http").sort(), ["catalogo_items", "colegios", "curso", "destinos", "estados_ventas", "metodos_pagos"]);
});

/* ---------------- Servicios (catalogo_items) ---------------- */
const servicios = (metodo, ruta, token, cuerpo) => catalogo(metodo, `/catalogo_items${ruta}`, token, cuerpo);

test("servicios: lectura con los campos de su tipo, precios como número y fechas como texto", async () => {
  const r = await servicios("GET", "", admin);
  assert.equal(r.registros.length, 23);
  const plan = r.registros.find((i) => i.tipo_item === "PLAN");
  const hotel = r.registros.find((i) => i.tipo_item === "HOTEL");
  assert.equal(typeof plan.precio_base_item, "number");
  assert.ok("ext_cupos_plan" in plan && !("ext_precio_noche_hotel" in plan));
  assert.ok("ext_precio_noche_hotel" in hotel && !("ext_cupos_plan" in hotel));
  assert.match(plan.fecha_creacion_item, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  assert.equal(typeof plan.ext_ids_actividades_plan, "string");
});

test("servicios: crear uno de cada tipo; ignora id y fecha enviados; precios a 2 decimales", async () => {
  const act = await servicios("POST", "", admin, { tipo_item: "ACTIVIDAD", nombre_item: "Cabalgata", precio_base_item: 85000.551, unidad_venta_item: "por_persona", id_destino_item: 1, ext_duracion_actividad: "3 horas", ext_video_actividad: "", fecha_creacion_item: "1999-01-01", id_item: 777 });
  assert.equal(act.http, 201);
  assert.equal(act.registro.precio_base_item, 85000.55);
  assert.notEqual(act.registro.id_item, 777);
  assert.notEqual(act.registro.fecha_creacion_item.slice(0, 4), "1999");
  const hotel = await servicios("POST", "", admin, { tipo_item: "HOTEL", nombre_item: "Hotel Colonial", precio_base_item: 200000, id_destino_item: 2, ext_categoria_estrellas_hotel: 3, ext_precio_noche_hotel: 200000, ext_precio_persona_hotel: null, ext_tipo_habitacion_hotel: "Sencilla" });
  const bus = await servicios("POST", "", admin, { tipo_item: "TRANSPORTE", nombre_item: "Bus a Villa", precio_base_item: 60000, id_destino_item: 1, ext_tipo_transporte: "Bus", ext_capacidad_pasajeros_transporte: 40 });
  const extra = await servicios("POST", "", admin, { tipo_item: "EXTRA", nombre_item: "Guía privado", precio_base_item: 150000, id_destino_item: null, ext_categoria_extra: "guia", ext_dias_vigencia_extra: "" });
  assert.deepEqual([hotel.http, bus.http, extra.http], [201, 201, 201]);
  assert.equal(extra.registro.id_destino_item, null);
  const plan = await servicios("POST", "", admin, { tipo_item: "PLAN", nombre_item: "Villa Colonial", precio_base_item: 420000, id_destino_item: 1, ext_duracion_dias_plan: 2, ext_cupos_plan: 15, ext_medio_transporte_plan: "Bus", ext_id_hotel_incluido_plan: hotel.registro.id_item, ext_id_transporte_incluido_plan: bus.registro.id_item, ext_ids_actividades_plan: `${act.registro.id_item}, 3` });
  assert.equal(plan.http, 201);
  assert.equal(plan.registro.ext_ids_actividades_plan, `${act.registro.id_item},3`, "las actividades conservan su orden");
});

test("servicios: validaciones por tipo y duplicados", async () => {
  const base = { tipo_item: "HOTEL", nombre_item: "H Prueba", precio_base_item: 1, ext_categoria_estrellas_hotel: 3, ext_precio_noche_hotel: 1, ext_tipo_habitacion_hotel: "x" };
  const caso = async (extra, estado, texto) => {
    const r = await servicios("POST", "", admin, { ...base, ...extra });
    assert.equal(r.http, estado, JSON.stringify(extra));
    if (texto) assert.match(r.mensaje, texto);
  };
  await caso({ ext_tipo_habitacion_hotel: undefined }, 400);
  await caso({ ext_categoria_estrellas_hotel: 6 }, 400, /no puede ser mayor que 5/);
  await caso({ precio_base_item: -5 }, 400);
  await caso({ tipo_item: "CASA" }, 400, /Tipo de servicio inválido/);
  await caso({ id_destino_item: 99 }, 400);
  await caso({ nombre_item: "Cabalgata", tipo_item: "ACTIVIDAD", ext_duracion_actividad: "1h" }, 409);
});

test("servicios: un plan solo referencia hotel, transporte y actividades del tipo correcto; nada queda a medias", async () => {
  const plan = { tipo_item: "PLAN", precio_base_item: 1, ext_duracion_dias_plan: 1, ext_cupos_plan: 1, ext_medio_transporte_plan: "Bus" };
  const antes = Number(await api.escalar("SELECT COUNT(*) FROM catalogo_items"));
  assert.match((await servicios("POST", "", admin, { ...plan, nombre_item: "P1", ext_id_hotel_incluido_plan: 3 })).mensaje, /tipo HOTEL/);
  assert.match((await servicios("POST", "", admin, { ...plan, nombre_item: "P2", ext_ids_actividades_plan: "1" })).mensaje, /no es una actividad/);
  assert.equal((await servicios("POST", "", admin, { ...plan, nombre_item: "P3", ext_ids_actividades_plan: "4;5" })).http, 400);
  assert.equal((await servicios("POST", "", admin, { ...plan, nombre_item: "P4", ext_ids_actividades_plan: "999" })).http, 400);
  assert.equal(Number(await api.escalar("SELECT COUNT(*) FROM catalogo_items")), antes);
});

test("servicios: editar precio, cupos y actividades; el tipo no cambia; campos de otro tipo se ignoran", async () => {
  assert.equal((await servicios("PATCH", "/2", admin, { precio_base_item: 560000, ext_cupos_plan: 18 })).http, 200);
  assert.equal(await api.escalar("SELECT cupos_plan FROM items_plan WHERE id_item = 2"), 18);
  const orden = await servicios("PATCH", "/2", admin, { ext_ids_actividades_plan: "5,3" });
  assert.equal(orden.registro.ext_ids_actividades_plan, "5,3");
  assert.equal((await servicios("PATCH", "/8", admin, { ext_ids_actividades_plan: "" })).registro.ext_ids_actividades_plan, "");
  const tipo = await servicios("PATCH", "/3", admin, { tipo_item: "HOTEL" });
  assert.equal(tipo.http, 400);
  assert.match(tipo.mensaje, /no se puede cambiar/);
  assert.equal((await servicios("PATCH", "/3", admin, { ext_cupos_plan: 5, ext_duracion_actividad: "Medio día" })).registro.ext_duracion_actividad, "Medio día");
  assert.equal((await servicios("PATCH", "/999", admin, { estado_item: "activo" })).http, 404);
  assert.equal((await servicios("PATCH", "/3", admin, {})).http, 400);
  assert.equal((await servicios("DELETE", "/2", admin)).http, 404);
});

test("servicios: el empleado los consulta pero no los modifica; servicios adicionales como lista", async () => {
  assert.equal((await servicios("GET", "", empleado)).http, 200);
  assert.equal((await servicios("POST", "", empleado, { tipo_item: "EXTRA", nombre_item: "Hack", precio_base_item: 1, ext_categoria_extra: "x" })).http, 403);
  assert.equal((await servicios("PATCH", "/2", empleado, { ext_cupos_plan: 9999 })).http, 403);
  assert.equal((await catalogo("POST", "/servicios_adicionales", admin, { nombre_servicio: "Aire acondicionado" })).http, 201);
  assert.equal((await catalogo("POST", "/servicios_adicionales", admin, { nombre_servicio: "Wifi" })).http, 409);
});
