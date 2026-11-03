/**
 * CPC TURISMO — cpc-seed.js
 * Módulo compartido por TODO el sitio (index, login/registro,
 * panel de administración y portal del estudiante).
 *
 * Contiene:
 *  - La carga de los datos desde el servidor local (server.js), que a su
 *    vez los lee de los archivos JSON en /data (uno por tabla, ver
 *    DATA_FILES más abajo)
 *  - Persistencia real: cuando se crea/edita/elimina algo, el cambio se
 *    guarda de vuelta en esos mismos archivos .json (ya NO en
 *    localStorage)
 *  - Sesión de usuario compartida (para simular los 3 roles: Administrador,
 *    Estudiante y Cliente) — esto sí sigue en localStorage porque es sólo
 *    el "quién tiene la sesión abierta en este navegador", no un dato de
 *    la base de datos.
 *
 * IMPORTANTE: esto sigue siendo una SIMULACIÓN pensada para mostrar cómo
 * se comportaría el sitio con cada rol (a dónde redirige, qué ve cada
 * quien). No hay autenticación segura de contraseñas. Pero a diferencia de
 * antes, los datos (usuarios, ventas, reservas, cotizaciones, etc.) SÍ
 * quedan guardados de verdad en los archivos JSON de /data, porque las
 * lecturas y escrituras pasan por el pequeño servidor de server.js.
 *
 * CÓMO EJECUTAR EL SITIO (obligatorio):
 *   1. npm install
 *   2. npm start
 *   3. Abrir http://localhost:3000
 * Ya no sirve abrir el .html con doble clic ni con un servidor estático
 * genérico (Live Server, `python -m http.server`): esos pueden LEER los
 * .json pero no pueden ESCRIBIR los cambios de vuelta. Se necesita
 * server.js corriendo para que crear/editar/eliminar quede guardado.
 */
(function (window) {
  'use strict';

  /* ────────────────────────────────────────
     ARCHIVOS DE DATOS — un JSON por tabla, dentro de /data
     (mismo listado de tablas que usa server.js en el backend)
  ──────────────────────────────────────── */
  const DATA_BASE = 'data/';
  const DATA_FILES = {
    destinos: 'destinos.json',
    colegios: 'colegios.json',
    curso: 'cursos.json',
    roles: 'roles.json',
    estados_usuario: 'estados_usuario.json',
    estados_colegio: 'estados_colegio.json',
    estados_ventas: 'estados_ventas.json',
    metodos_pagos: 'metodos_pagos.json',
    servicios_adicionales: 'servicios_adicionales.json',
    usuarios: 'usuarios.json',
    catalogo_items: 'catalogo_items.json',
    cotizaciones: 'cotizaciones.json',
    detalles_ventas: 'detalles_ventas.json',
    ventas: 'ventas.json',
    reservas: 'reservas.json',
    abonos: 'abonos.json',
    boletas: 'boletas.json',
    codigos_descuento: 'codigos_descuento.json'
  };

  const API_DB = 'api/db';     // GET = estado actual · POST = guardar cambios
  const API_SEED = 'api/seed'; // GET = copia "de fábrica" (para restablecer)

  // ¿Está corriendo server.js? Si no, se usa un modo de respaldo de solo
  // lectura (lee los .json directo con fetch, pero avisa que no se podrá
  // guardar nada, para que no parezca que los cambios se guardaron cuando
  // en realidad no hay backend escuchando).
  let API_AVAILABLE = false;

  // Copia en memoria de los datos "de fábrica" (para el botón "restablecer
  // datos" del panel de administración) y del estado ACTUAL de la BD (lo
  // que ve/edita el sitio). Se llenan de forma asíncrona (ver loadSeed) y
  // quedan disponibles vía CPC.getSeedCopy() / CPC.loadDB().
  let SEED = null;
  let CURRENT_DB = null;

  async function fetchJSON(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`No se pudo cargar ${path} (HTTP ${res.status})`);
    return res.json();
  }

  /** Lee cada archivo /data/<tabla>.json directamente (sin pasar por la
   *  API). Sólo se usa como respaldo si server.js no está corriendo. */
  async function loadTablesDirectFromDataFolder() {
    const entries = Object.entries(DATA_FILES);
    const valores = await Promise.all(entries.map(([, archivo]) => fetchJSON(DATA_BASE + archivo)));
    const obj = {};
    entries.forEach(([tabla], i) => { obj[tabla] = valores[i]; });
    return obj;
  }

  async function loadSeed() {
    let seed, current;
    try {
      [seed, current] = await Promise.all([fetchJSON(API_SEED), fetchJSON(API_DB)]);
      API_AVAILABLE = true;
    } catch (err) {
      console.warn(
        'CPC: no se encontró la API de server.js (api/db, api/seed). ' +
        'Los datos se leerán directamente de /data, pero los cambios (crear/' +
        'editar/eliminar) NO se podrán guardar en los archivos JSON durante ' +
        'esta sesión — sólo quedarán en memoria mientras la pestaña siga ' +
        'abierta. Ejecuta "npm install" y luego "npm start" en la carpeta ' +
        'del proyecto, y abre http://localhost:3000 para habilitar la ' +
        'persistencia real en los .json. Detalle del error:',
        err
      );
      API_AVAILABLE = false;
      current = await loadTablesDirectFromDataFolder();
      seed = JSON.parse(JSON.stringify(current));
    }
    SEED = seed;
    CURRENT_DB = current;
    return current;
  }

  // Promesa pública: toda página/script que vaya a usar CPC.loadDB() por
  // primera vez debe hacer `await CPC.ready;` antes, para garantizar que
  // los datos ya se leyeron (o que el error ya fue reportado).
  const ready = loadSeed().catch((err) => {
    console.error(
      'CPC: no se pudieron cargar los datos iniciales. ¿Está corriendo ' +
      '"npm start" y abriste el sitio en http://localhost:3000?',
      err
    );
    throw err;
  });

  /* ────────────────────────────────────────
     PERSISTENCIA — misma "base de datos" para todas las páginas del
     sitio (index, login, admin, portal), respaldada en los .json reales
     a través de server.js
  ──────────────────────────────────────── */

  /** Devuelve una copia en memoria del estado actual de la BD. Es
   *  síncrona (igual que antes) porque usa la copia que ya se cargó
   *  durante `ready`; por eso todo el código que la llama debe hacer
   *  `await CPC.ready;` la primera vez. */
  function loadDB() {
    if (!CURRENT_DB) {
      console.warn('CPC: loadDB() se llamó antes de que "CPC.ready" terminara de cargar los datos. Usa "await CPC.ready;" primero.');
      const vacio = {};
      Object.keys(DATA_FILES).forEach((tabla) => { vacio[tabla] = []; });
      return vacio;
    }
    return JSON.parse(JSON.stringify(CURRENT_DB));
  }

  /** Guarda la BD completa: actualiza la copia en memoria al instante
   *  (para que loadDB() ya la vea en esta misma sesión) y, si server.js
   *  está disponible, envía el cambio al backend para que quede escrito
   *  de verdad en los archivos JSON de /data. */
  function saveDB(db) {
    CURRENT_DB = JSON.parse(JSON.stringify(db));

    if (!API_AVAILABLE) {
      console.warn(
        'CPC: cambio guardado sólo en memoria (no hay servidor). Ejecuta ' +
        '"npm start" y abre http://localhost:3000 para que esto se guarde ' +
        'en los archivos JSON de /data.'
      );
      return Promise.resolve({ ok: false, offline: true });
    }

    return fetch(API_DB, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db)
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((err) => {
        console.error('CPC: no se pudo guardar el cambio en los archivos JSON del servidor.', err);
        return { ok: false, error: err };
      });
  }

  /** Devuelve una copia fresca de los datos "de fábrica" (para el botón
   *  "restablecer datos" del panel de administración). */
  async function getSeedCopy() {
    await ready;
    return JSON.parse(JSON.stringify(SEED));
  }

  /* ────────────────────────────────────────
     SESIÓN — compartida por todo el sitio. Se queda en localStorage a
     propósito: es sólo "quién tiene sesión abierta en este navegador",
     no un dato de la base de datos que deba vivir en los .json.
  ──────────────────────────────────────── */
  const SESSION_KEY = 'cpc_session';

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function setSession(id_usuario) {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id_usuario, ts: Date.now() }));
  }
  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
  }

  /* ────────────────────────────────────────
     ROLES — determina el "rol simulado" de un usuario
     admin      → id_rol_usuario = 1
     estudiante → id_rol_usuario = 2 con colegio/curso asignado (viaje de grado)
     cliente    → id_rol_usuario = 2 sin colegio asignado
  ──────────────────────────────────────── */
  function determineRole(user) {
    if (!user) return null;
    if (Number(user.id_rol_usuario) === 1) return 'admin';
    if (user.id_colegio_usuario) return 'estudiante';
    return 'cliente';
  }
  function roleLabel(role) {
    return { admin: 'Administrador', estudiante: 'Estudiante', cliente: 'Cliente' }[role] || 'Usuario';
  }

  /* ────────────────────────────────────────
     LOGIN (demo) — valida contra la "BD" actual (JSON reales vía server.js)
     Nota: las contraseñas del dump están hasheadas (bcrypt) y no se
     pueden verificar de forma segura sólo en el navegador. Esta demo
     simula el acceso: exige que el correo exista y una contraseña de
     mínimo 4 caracteres. En producción esto se valida en el backend.
  ──────────────────────────────────────── */
  function login(db, correo, clave) {
    const user = db.usuarios.find(u => u.correo_usuario.toLowerCase() === String(correo).toLowerCase());
    if (!user) return { ok: false, msg: 'No existe ninguna cuenta con ese correo.' };
    if (Number(user.id_estado_usuario) !== 1) return { ok: false, msg: 'Esta cuenta no está activa. Contacta a soporte.' };
    if (!clave || clave.length < 4) return { ok: false, msg: 'Ingresa una contraseña de al menos 4 caracteres.' };
    return { ok: true, user, role: determineRole(user) };
  }

  function redirectForRole(role) {
    if (role === 'admin') return 'admin.html';
    if (role === 'estudiante') return 'mi-viaje.html';
    if (role === 'cliente') return 'mi-cuenta.html';
    return 'index.html';
  }

  window.CPC = {
    ready, getSeedCopy, loadDB, saveDB,
    // DB_KEY ya no controla nada (los datos ya no viven en localStorage);
    // se conserva sólo para no romper código existente que lo referencia.
    DB_KEY: 'cpc_admin_db_v1',
    SESSION_KEY, getSession, setSession, clearSession,
    determineRole, roleLabel, login, redirectForRole,
    isApiAvailable: () => API_AVAILABLE
  };

})(window);
