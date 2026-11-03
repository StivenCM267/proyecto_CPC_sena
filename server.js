/**
 * CPC TURISMO — server.js
 * Servidor local mínimo (Node + Express) que:
 *   1) Sirve todo el sitio (index.html, login.html, admin.html, etc.)
 *   2) Expone una API muy simple para leer/guardar la "base de datos"
 *      directamente en los archivos JSON de /data.
 *
 * Con esto, cuando el panel de administración (o cualquier otra página)
 * crea, edita o elimina un registro, el cambio queda escrito en el disco
 * (en los mismos .json de /data), no sólo en localStorage.
 *
 * Cómo usarlo:
 *   1. npm install
 *   2. npm start
 *   3. Abrir http://localhost:3000 en el navegador
 *
 * IMPORTANTE: ya NO se debe abrir el sitio con doble clic (file://) ni con
 * un servidor estático genérico (Live Server, `python -m http.server`),
 * porque esos no pueden escribir de vuelta en los archivos JSON. Hay que
 * usar este server.js para que la persistencia real funcione.
 */
'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
// Copia intacta de los datos "de fábrica", para el botón "restablecer datos".
// Se crea automáticamente la primera vez que arranca el servidor.
const SEED_DIR = path.join(DATA_DIR, '_seed');

// Mismo listado tabla → archivo que usa js/cpc-seed.js en el navegador.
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

app.use(express.json({ limit: '5mb' }));
app.use(express.static(ROOT_DIR));

/** Crea /data/_seed la primera vez, copiando el estado actual de /data.
 *  Si ya existe, no toca nada (así conserva siempre los datos originales,
 *  aunque /data/*.json ya se hayan modificado con el uso del sitio). */
function ensureSeedBackup() {
  if (!fs.existsSync(SEED_DIR)) fs.mkdirSync(SEED_DIR, { recursive: true });
  for (const file of Object.values(DATA_FILES)) {
    const src = path.join(DATA_DIR, file);
    const dst = path.join(SEED_DIR, file);
    if (!fs.existsSync(dst) && fs.existsSync(src)) {
      fs.copyFileSync(src, dst);
    }
  }
}

function readTables(dir) {
  const obj = {};
  for (const [tabla, file] of Object.entries(DATA_FILES)) {
    const p = path.join(dir, file);
    obj[tabla] = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : [];
  }
  return obj;
}

// Estado actual de la "BD" (lo que ve/edita el sitio).
app.get('/api/db', (req, res) => {
  try {
    res.json(readTables(DATA_DIR));
  } catch (err) {
    console.error('CPC: error leyendo /data', err);
    res.status(500).json({ error: 'No se pudieron leer los archivos de /data.' });
  }
});

// Datos "de fábrica" (para el botón "restablecer datos" del admin).
app.get('/api/seed', (req, res) => {
  try {
    ensureSeedBackup();
    res.json(readTables(SEED_DIR));
  } catch (err) {
    console.error('CPC: error preparando/leyendo el respaldo _seed', err);
    res.status(500).json({ error: 'No se pudo preparar el respaldo de datos originales.' });
  }
});

// Guarda la BD completa: sobreescribe cada archivo /data/<tabla>.json.
app.post('/api/db', (req, res) => {
  try {
    ensureSeedBackup(); // por si el server nunca había guardado nada aún
    const body = req.body || {};
    const tablasGuardadas = [];
    for (const [tabla, file] of Object.entries(DATA_FILES)) {
      if (!Object.prototype.hasOwnProperty.call(body, tabla)) continue;
      const valor = body[tabla];
      if (!Array.isArray(valor)) continue; // ignora payloads corruptos/incompletos
      fs.writeFileSync(path.join(DATA_DIR, file), JSON.stringify(valor, null, 2), 'utf8');
      tablasGuardadas.push(tabla);
    }
    res.json({ ok: true, tablas: tablasGuardadas });
  } catch (err) {
    console.error('CPC: error guardando en /data', err);
    res.status(500).json({ error: 'No se pudieron guardar los cambios en /data.' });
  }
});

app.listen(PORT, () => {
  console.log(`CPC Turismo escuchando en http://localhost:${PORT}`);
  console.log('Los cambios (crear/editar/eliminar) se guardan directamente en los archivos JSON de /data.');
});
