import initial from '../data/simulation.json' with { type: 'json' };

// Maqueta local. Ninguna operación de este módulo realiza peticiones HTTP.
// El JSON es la semilla; las modificaciones se guardan como JSON en el navegador.
const KEY = 'cpc-simulation-auth-only-v1';
const copy = value => JSON.parse(JSON.stringify(value));
const keys = {
  usuarios: 'id_usuario',
  colegios: 'id_colegio',
  curso: 'id_curso',
  destinos: 'id_destino',
  catalogo_items: 'id_item',
  roles: 'id_rol',
  estados_usuario: 'id_estado_usuario',
  estados_colegio: 'id_estado_colegio',
  estados_ventas: 'id_estado_venta',
  metodos_pagos: 'id_metodo_pago',
  servicios_adicionales: 'id_servicio',
  cotizaciones: 'id_cotizacion',
  ventas: 'id_venta',
  detalles_ventas: 'id_detalle_venta',
  reservas: 'id_reserva',
  abonos: 'id_abono',
  boletas: 'id_boleta'
};
// Tablas que ya viven en MySQL: la simulación guarda una copia para que sus relaciones sigan siendo consistentes.
// IVA en puntos porcentuales (5 = 5 %). Debe ser igual a backend/src/config/negocio.js
const IVA_PORCENTAJE = 5;
const SYNC_TABLES = ['destinos', 'colegios', 'curso', 'estados_usuario', 'estados_colegio', 'estados_ventas', 'metodos_pagos', 'catalogo_items', 'servicios_adicionales', 'codigos_descuento'];
const failure = (message, status = 400) => {
  throw Object.assign(new Error(message), {
    status
  });
};
const money = value => Math.round(value * 100) / 100;
const now = () => new Date().toISOString();
function fresh() {
  const db = copy(initial);
  // Separar IDs de demostración de los IDs de cuentas reales.
  for (const rows of Object.values(db)) for (const row of rows) for (const key of Object.keys(row)) if (/^id_usuario(?:_|$)/.test(key) && row[key] != null) row[key] = Number(row[key]) + 1000000000;
  for (const sale of db.ventas) {
    db.detalles_ventas.filter(d => d.id_cotizacion_detalle === sale.id_cotizacion_venta).forEach((d, i) => {
      const old = d.id_detalle_venta;
      d.id_detalle_venta = sale.id_venta * 10000 + i + 1;
      for (const r of db.reservas) if (r.id_detalle_venta_reserva === old) {
        r.id_detalle_venta_reserva = d.id_detalle_venta;
        r.id_reserva = d.id_detalle_venta;
      }
    });
  }
  return {
    ...db,
    _pricing: {},
    _dates: {},
    _guest: null,
    _contacts: [],
    _subscribers: [],
    _realUsers: []
  };
}
export function createSimulation(storage) {
  let actor = null;
  const read = () => {
    const raw = storage.getItem(KEY);
    return raw ? JSON.parse(raw) : fresh();
  };
  const write = db => storage.setItem(KEY, JSON.stringify(db));
  const next = (db, key) => Math.max(0, ...db[key].map(r => Number(r[keys[key]]) || 0)) + 1;
  function syncUser(user) {
    actor = user ? copy(user) : null;
    if (!user) return;
    const db = read(),
      profile = user.profile || {};
    const sample = db.usuarios.find(u => u.correo_usuario === user.email && u.id_usuario >= 1000000000);
    if (sample) {
      const old = sample.id_usuario;
      for (const rows of Object.values(db).filter(Array.isArray)) for (const row of rows) if (row && typeof row === 'object') for (const key of Object.keys(row)) if (/^id_usuario(?:_|$)/.test(key) && row[key] === old) row[key] = user.id;
    }
    const projection = {
      id_usuario: user.id,
      nombres_usuario: user.name,
      correo_usuario: user.email,
      telefono_usuario: user.phone || '',
      tipo_documento_usuario: profile.documentType || 'CC',
      numero_documento_usuario: profile.document || '',
      id_rol_usuario: user.role === 'admin' ? 1 : 2,
      id_estado_usuario: 1,
      id_colegio_usuario: profile.schoolId || null,
      id_curso_pertenece_usuario: profile.courseId || null,
      fecha_registro_usuario: profile.registeredAt || now()
    };
    db.usuarios = db.usuarios.filter(u => u.id_usuario !== user.id);
    db.usuarios.push(projection);
    if (!db._realUsers.includes(user.id)) db._realUsers.push(user.id);
    write(db);
  }
  function requireUser() {
    if (!actor) failure('Inicia sesión para continuar.', 401);
  }
  function price(db, lines, code = '') {
    if (!Array.isArray(lines) || !lines.length || lines.length > 50) failure('Selecciona entre 1 y 50 servicios.');
    const seen = new Set(),
      items = lines.map(line => {
        const item = db.catalogo_items.find(i => i.id_item === Number(line.id)),
          quantity = Number(line.quantity);
        if (!item || item.estado_item !== 'activo' || seen.has(item.id_item) || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) failure('Selección inválida.');
        seen.add(item.id_item);
        if (item.tipo_item === 'PLAN' && quantity > Number(item.ext_cupos_plan)) failure('No hay cupos simulados suficientes.', 409);
        return {
          id: item.id_item,
          name: item.nombre_item,
          type: item.tipo_item,
          quantity,
          price: Number(item.precio_base_item),
          total: money(Number(item.precio_base_item) * quantity),
          unit: item.unidad_venta_item,
          destination: item.id_destino_item,
          note: line.note || ''
        };
      });
    const normalized = String(code || '').trim().toUpperCase(),
      coupon = db.codigos_descuento.find(c => c.codigo === normalized);
    if (normalized && !coupon) failure('Código de descuento inválido.');
    const subtotal = money(items.reduce((n, i) => n + i.total, 0)),
      discount = money(subtotal * Number(coupon?.porcentaje_descuento || 0)),
      tax = money((subtotal - discount) * (IVA_PORCENTAJE / 100));
    return {
      items,
      subtotal,
      discount,
      tax,
      total: money(subtotal - discount + tax),
      code: normalized
    };
  }
  function details(db, qid) {
    return db.detalles_ventas.filter(d => d.id_cotizacion_detalle === qid).map(d => {
      const item = db.catalogo_items.find(i => i.id_item === d.id_item_detalle);
      return {
        id: d.id_item_detalle,
        name: item?.nombre_item || 'Servicio',
        type: item?.tipo_item,
        quantity: Number(d.cantidad_detalle),
        price: Number(d.precio_unitario_detalle),
        discount: Number(d.descuento_detalle || 0),
        total: money(d.cantidad_detalle * d.precio_unitario_detalle - Number(d.descuento_detalle || 0)),
        note: d.observaciones_detalle || '',
        destination: item?.id_destino_item
      };
    });
  }
  function booking(db, sale) {
    const q = db.cotizaciones.find(q => q.id_cotizacion === sale.id_cotizacion_venta),
      items = details(db, q.id_cotizacion);
    return {
      id: sale.id_venta,
      user_id: sale.id_usuario_venta,
      date: db._dates[q.id_cotizacion] || db.reservas.find(r => Math.floor(r.id_detalle_venta_reserva / 10000) === sale.id_venta)?.fecha_inicio_reserva || '',
      created_at: sale.fecha_venta,
      total: q.total_cotizacion,
      items,
      status: {
        1: 'pendiente',
        2: 'parcial',
        3: 'pagada',
        4: 'cancelada'
      }[sale.id_estado_venta],
      pricing: db._pricing[q.id_cotizacion] || {
        subtotal: q.subtotal_cotizacion,
        discount: q.descuento_cotizacion,
        tax: q.impuesto_cotizacion,
        total: q.total_cotizacion
      },
      payments: db.abonos.filter(a => a.id_venta_abono === sale.id_venta).map(a => ({
        id: a.id_abono,
        amount: Number(a.valor_abono),
        created_at: a.fecha_abono,
        reference: a.reference || 'Abono simulado'
      }))
    };
  }
  function cancel(db, id) {
    const sale = db.ventas.find(v => v.id_venta === id);
    if (!sale || actor?.role !== 'admin' && sale.id_usuario_venta !== actor?.id) failure('Reserva no encontrada.', 404);
    if (sale.id_estado_venta === 4) failure('La reserva ya está cancelada.', 409);
    if (db.abonos.some(a => a.id_venta_abono === id)) failure('La reserva tiene abonos simulados.', 409);
    for (const line of details(db, sale.id_cotizacion_venta)) {
      const i = db.catalogo_items.find(i => i.id_item === line.id);
      if (i?.tipo_item === 'PLAN') i.ext_cupos_plan = Number(i.ext_cupos_plan) + line.quantity;
    }
    sale.id_estado_venta = 4;
    for (const r of db.reservas) if (Math.floor(r.id_detalle_venta_reserva / 10000) === id) r.estado_reserva = 'cancelada';
  }
  function payment(db, body) {
    const sale = db.ventas.find(v => v.id_venta === Number(body.id_venta_abono));
    if (!sale || sale.id_estado_venta === 4) failure('Venta no disponible.');
    const b = booking(db, sale),
      paid = b.payments.reduce((n, a) => n + a.amount, 0),
      amount = Number(body.valor_abono);
    if (!Number.isFinite(amount) || amount <= 0 || money(paid + amount) > b.total) failure('Monto de abono inválido.');
    db.abonos.push({
      ...body,
      id_abono: next(db, 'abonos'),
      id_venta_abono: sale.id_venta,
      id_usuario_abono: sale.id_usuario_venta,
      valor_abono: amount,
      fecha_abono: body.fecha_abono || now()
    });
    sale.id_estado_venta = money(paid + amount) >= b.total ? 3 : 2;
  }
  function setLines(db, sale, lines) {
    const qid = sale.id_cotizacion_venta,
      old = db.detalles_ventas.filter(d => d.id_cotizacion_detalle === qid),
      ids = new Set(old.map(d => d.id_detalle_venta));
    for (const d of old) {
      const i = db.catalogo_items.find(i => i.id_item === d.id_item_detalle);
      if (i?.tipo_item === 'PLAN') i.ext_cupos_plan = Number(i.ext_cupos_plan) + Number(d.cantidad_detalle);
    }
    db.detalles_ventas = db.detalles_ventas.filter(d => !ids.has(d.id_detalle_venta));
    db.reservas = db.reservas.filter(r => !ids.has(r.id_detalle_venta_reserva));
    lines.forEach((line, index) => {
      const item = db.catalogo_items.find(i => i.id_item === line.id);
      if (item?.tipo_item === 'PLAN') {
        if (item.ext_cupos_plan < line.quantity) failure('Cupos insuficientes.');
        item.ext_cupos_plan -= line.quantity;
      }
      const id = sale.id_venta * 10000 + index + 1;
      db.detalles_ventas.push({
        id_detalle_venta: id,
        id_cotizacion_detalle: qid,
        id_item_detalle: line.id,
        cantidad_detalle: line.quantity,
        precio_unitario_detalle: line.price,
        descuento_detalle: line.discount || 0,
        observaciones_detalle: line.note || ''
      });
      db.reservas.push({
        id_reserva: id,
        id_detalle_venta_reserva: id,
        fecha_inicio_reserva: db._dates[qid] || now().slice(0, 10),
        fecha_fin_reserva: db._dates[qid] || now().slice(0, 10),
        estado_reserva: 'confirmada'
      });
    });
    const q = db.cotizaciones.find(q => q.id_cotizacion === qid),
      subtotal = money(lines.reduce((n, i) => n + i.quantity * i.price, 0)),
      discount = money(lines.reduce((n, i) => n + (i.discount || 0), 0)),
      // Cada cotización conserva SU porcentaje de IVA (el de cuando se hizo)
      tax = money((subtotal - discount) * ((Number(q.porcentaje_impuesto_cotizacion) || IVA_PORCENTAJE) / 100)),
      total = money(subtotal - discount + tax);
    const paid = db.abonos.filter(a => a.id_venta_abono === sale.id_venta).reduce((n, a) => n + Number(a.valor_abono), 0);
    if (paid > total) failure('El total no puede ser menor que los abonos.');
    Object.assign(q, {
      subtotal_cotizacion: subtotal,
      descuento_cotizacion: discount,
      impuesto_cotizacion: tax,
      total_cotizacion: total
    });
    db._pricing[qid] = {
      ...db._pricing[qid],
      subtotal,
      discount,
      tax,
      total
    };
    sale.id_estado_venta = paid === 0 ? 1 : paid === total ? 3 : 2;
  }
  function handle(db, path, method, body) {
    if (path === '/catalog') return {
      items: db.catalogo_items.filter(i => i.estado_item === 'activo'),
      destinations: db.destinos,
      schools: db.colegios,
      courses: db.curso,
      paymentMethods: db.metodos_pagos
    };
    if (path === '/quotes') return price(db, body.items, body.code);
    if (path === '/contact') {
      db._contacts.push({
        ...body,
        id: db._contacts.length + 1
      });
      return {
        message: 'Mensaje guardado en la simulación local.'
      };
    }
    if (path === '/newsletter') {
      if (!db._subscribers.some(s => s.email === body.email)) db._subscribers.push(body);
      return {
        message: 'Suscripción simulada guardada.'
      };
    }
    if (['/bookings', '/bookings/guest', '/saved-quotes'].includes(path) && method === 'POST') {
      if (path === '/bookings') requireUser();
      const quoted = price(db, body.items, body.code),
        {
          items,
          ...pricing
        } = quoted,
        quoteOnly = path === '/saved-quotes';
      if (!quoteOnly && (!/^\d{4}-\d{2}-\d{2}$/.test(body.date) || body.date <= now().slice(0, 10))) failure('Selecciona una fecha futura.');
      let uid = actor?.id;
      const guest = body.guest || {};
      if (!uid) {
        if (!guest.name || !guest.email || !guest.phone) failure('Completa los datos del invitado.');
        uid = next(db, 'usuarios');
        db.usuarios.push({
          id_usuario: uid,
          nombres_usuario: guest.name,
          correo_usuario: guest.email,
          telefono_usuario: guest.phone,
          id_rol_usuario: 2,
          id_estado_usuario: 1
        });
      }
      const qid = next(db, 'cotizaciones');
      pricing.paymentPreference = {
        mode: body.paymentMode || 'despues',
        method: body.paymentMethod || '',
        requestedAmount: body.paymentMode === 'total' ? pricing.total : body.paymentMode === 'abono' ? Math.round(pricing.total * .3) : 0
      };
      db.cotizaciones.push({
        id_cotizacion: qid,
        id_usuario_cotizacion: uid,
        id_destino_principal_cotizacion: items[0]?.destination,
        estado_cotizacion: quoteOnly ? 'abierto' : 'confirmado',
        porcentaje_impuesto_cotizacion: IVA_PORCENTAJE,
        subtotal_cotizacion: pricing.subtotal,
        descuento_cotizacion: pricing.discount,
        impuesto_cotizacion: pricing.tax,
        total_cotizacion: pricing.total,
        fecha_creacion_cotizacion: now()
      });
      db._pricing[qid] = pricing;
      db._dates[qid] = body.date || null;
      const id = quoteOnly ? qid : next(db, 'ventas');
      if (quoteOnly) {
        for (const line of items) db.detalles_ventas.push({
          id_detalle_venta: next(db, 'detalles_ventas'),
          id_cotizacion_detalle: qid,
          id_item_detalle: line.id,
          cantidad_detalle: line.quantity,
          precio_unitario_detalle: line.price,
          descuento_detalle: 0
        });
      } else {
        const sale = {
          id_venta: id,
          id_cotizacion_venta: qid,
          id_usuario_venta: uid,
          fecha_venta: now(),
          id_estado_venta: 1,
          id_metodo_pago_venta: db.metodos_pagos.find(m => m.nombre_metodo === body.paymentMethod)?.id_metodo_pago || null
        };
        db.ventas.push(sale);
        const allocations = items.map(line => ({
          ...line,
          discount: pricing.subtotal ? money(pricing.discount * line.total / pricing.subtotal) : 0
        }));
        if (allocations.length) allocations.at(-1).discount = money(pricing.discount - allocations.slice(0, -1).reduce((n, i) => n + i.discount, 0));
        setLines(db, sale, allocations);
      }
      if (!actor) db._guest = {
        contact: guest,
        userId: uid,
        expires: Date.now() + 3600000
      };
      return {
        id,
        date: body.date,
        total: pricing.total,
        items,
        pricing,
        kind: quoteOnly ? 'quote' : 'booking',
        status: 'pendiente',
        payments: []
      };
    }
    requireUser();
    if (path.startsWith('/admin/') && !['admin', 'empleado'].includes(actor.role)) failure('Se requiere personal del panel.', 403);
    if (path === '/bookings') return db.ventas.filter(v => actor.role === 'admin' || v.id_usuario_venta === actor.id).map(v => booking(db, v));
    if (path === '/saved-quotes') return db.cotizaciones.filter(q => q.estado_cotizacion === 'abierto' && (actor.role === 'admin' || q.id_usuario_cotizacion === actor.id)).map(q => ({
      id: q.id_cotizacion,
      user_id: q.id_usuario_cotizacion,
      created_at: q.fecha_creacion_cotizacion,
      total: q.total_cotizacion,
      date: db._dates[q.id_cotizacion],
      items: details(db, q.id_cotizacion),
      pricing: db._pricing[q.id_cotizacion] || {},
      contact: {}
    }));
    if (/^\/bookings\/\d+\/cancel$/.test(path)) {
      cancel(db, Number(path.split('/')[2]));
      return {
        ok: true
      };
    }
    if (path === '/tickets') {
      if (method === 'POST') {
        const code = String(body.code || '').trim().toUpperCase();
        if (!/^[A-Z0-9-]{4,40}$/.test(code)) failure('Código inválido.');
        if (db.boletas.some(b => b.num_boleta === code)) failure('Esta boleta ya existe.', 409);
        db.boletas.push({
          id_boleta: next(db, 'boletas'),
          num_boleta: code,
          id_usuario_boleta: actor.id
        });
        return {
          ok: true
        };
      }
      return db.boletas.filter(b => b.id_usuario_boleta === actor.id).map(b => ({
        id: b.id_boleta,
        code: b.num_boleta,
        status: 'pendiente de verificación'
      }));
    }
    if (path === '/admin/model') return Object.fromEntries(Object.entries(db).filter(([k]) => !k.startsWith('_')));
    if (path === '/portal/model') {
      const model = copy(db),
        id = actor.id;
      model.usuarios = model.usuarios.filter(u => u.id_usuario === id);
      model.cotizaciones = model.cotizaciones.filter(q => q.id_usuario_cotizacion === id);
      model.ventas = model.ventas.filter(v => v.id_usuario_venta === id);
      const quotes = new Set(model.cotizaciones.map(q => q.id_cotizacion)),
        sales = new Set(model.ventas.map(v => v.id_venta));
      model.detalles_ventas = model.detalles_ventas.filter(d => quotes.has(d.id_cotizacion_detalle));
      const details = new Set(model.detalles_ventas.map(d => d.id_detalle_venta));
      model.reservas = model.reservas.filter(r => details.has(r.id_detalle_venta_reserva));
      model.abonos = model.abonos.filter(a => sales.has(a.id_venta_abono));
      model.boletas = model.boletas.filter(b => b.id_usuario_boleta === id);
      return Object.fromEntries(Object.entries(model).filter(([k]) => !k.startsWith('_')));
    }
    if (path === '/admin/reset-catalog') {
      for (const key of ['catalogo_items', 'destinos', 'colegios', 'curso', 'roles', 'estados_usuario', 'estados_colegio', 'estados_ventas', 'metodos_pagos', 'servicios_adicionales']) db[key] = copy(initial[key]);
      return {
        ok: true
      };
    }
    const lineRoute = path.match(/^\/admin\/bookings\/(\d+)\/items(?:\/(\d+))?$/);
    if (lineRoute) {
      const sale = db.ventas.find(v => v.id_venta === Number(lineRoute[1]));
      if (!sale || sale.id_estado_venta === 4) failure('Venta no disponible.');
      const lines = details(db, sale.id_cotizacion_venta),
        index = lineRoute[2] === undefined ? null : Number(lineRoute[2]);
      if (index !== null && !lines[index]) failure('Servicio no encontrado.');
      if (method === 'DELETE') lines.splice(index, 1);else {
        const row = {
          id: Number(body.id),
          quantity: Number(body.quantity),
          price: Number(body.price),
          discount: Number(body.discount || 0),
          note: body.note || ''
        };
        if (!db.catalogo_items.some(i => i.id_item === row.id) || !Number.isInteger(row.quantity) || row.quantity < 1 || !Number.isFinite(row.price) || row.price < 0 || !Number.isFinite(row.discount) || row.discount < 0 || row.discount > row.quantity * row.price) failure('Servicio o importes inválidos.');
        if (index === null) lines.push(row);else lines[index] = row;
      }
      setLines(db, sale, lines);
      return {
        ok: true
      };
    }
    const entityRoute = path.match(/^\/admin\/model\/([a-z_]+)(?:\/(\d+))?$/);
    if (entityRoute) {
      const key = entityRoute[1],
        pk = keys[key],
        id = Number(entityRoute[2]) || null;
      if (!pk) failure('Colección no disponible.');
      const existing = db[key].find(r => r[pk] === id);
      if (id && !existing) failure('Registro no encontrado.', 404);
      if (method === 'DELETE') {
        if (key === 'ventas') {
          cancel(db, id);
          return {
            ok: true
          };
        }
        if (key === 'abonos') failure('Los abonos simulados se conservan en el historial.');
        db[key] = db[key].filter(r => r[pk] !== id);
        return {
          ok: true
        };
      }
      if (key === 'abonos') {
        payment(db, body);
        return {
          ok: true
        };
      }
      if (key === 'ventas') {
        if (id) {
          if (Number(body.id_estado_venta) === 4) cancel(db, id);
          return {
            ok: true
          };
        }
        const q = db.cotizaciones.find(q => q.id_cotizacion === Number(body.id_cotizacion_venta));
        if (!q || db.ventas.some(v => v.id_cotizacion_venta === q.id_cotizacion)) failure('Selecciona una cotización abierta.');
        const lines = details(db, q.id_cotizacion),
          sale = {
            ...body,
            id_venta: next(db, 'ventas'),
            id_cotizacion_venta: q.id_cotizacion,
            id_usuario_venta: Number(body.id_usuario_venta),
            fecha_venta: now(),
            id_estado_venta: 1
          };
        // Las cotizaciones todavía no consumen cupos.
        db.detalles_ventas = db.detalles_ventas.filter(d => d.id_cotizacion_detalle !== q.id_cotizacion);
        db.ventas.push(sale);
        q.estado_cotizacion = 'confirmado';
        setLines(db, sale, lines);
        return {
          ok: true
        };
      }
      const clean = Object.fromEntries(Object.entries(body).filter(([k]) => !/(password|contrasena|token)/i.test(k)));
      const row = {
        ...existing,
        ...clean,
        [pk]: id || next(db, key)
      };
      if (key === 'cotizaciones' && !id) Object.assign(row, {
        subtotal_cotizacion: 0,
        descuento_cotizacion: 0,
        impuesto_cotizacion: 0,
        total_cotizacion: 0,
        porcentaje_impuesto_cotizacion: IVA_PORCENTAJE,
        estado_cotizacion: 'abierto',
        fecha_creacion_cotizacion: now()
      });
      if (id) db[key] = db[key].map(r => r[pk] === id ? row : r);else db[key].push(row);
      return {
        ok: true
      };
    }
    failure('Operación no incluida en la simulación.', 404);
  }
  return {
    syncUser,
    // Reemplaza en la simulación las tablas que vienen del backend (solo las de SYNC_TABLES).
    syncTables(tables) {
      const db = read();
      for (const key of SYNC_TABLES) if (Array.isArray(tables?.[key])) db[key] = copy(tables[key]);
      write(db);
    },
    request(path, options = {}) {
      const db = read(),
        result = handle(db, path, options.method || 'GET', options.body || {});
      if (options.method && options.method !== 'GET') write(db);
      return copy(result);
    },
    guestRegistration(password) {
      const g = read()._guest;
      if (!g || g.expires <= Date.now()) failure('La simulación de invitado venció.');
      return {
        name: g.contact.name,
        email: g.contact.email,
        phone: g.contact.phone,
        password
      };
    },
    attachGuest(user) {
      const db = read(),
        guest = db._guest;
      if (guest) {
        for (const rows of Object.values(db).filter(Array.isArray)) for (const row of rows) if (row && typeof row === 'object') for (const key of Object.keys(row)) if (/^id_usuario(?:_|$)/.test(key) && row[key] === guest.userId) row[key] = user.id;
        db._guest = null;
        write(db);
      }
      syncUser(user);
    }
  };
}
let simulation;
export const localSimulation = () => simulation ||= createSimulation(localStorage);
