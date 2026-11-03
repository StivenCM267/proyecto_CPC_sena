/* ══════════════════════════════════════════
   CAMINANTES · CO — Auth logic
   Solo front-end por ahora. Los comentarios
   "// TODO backend" marcan los puntos donde se
   debe conectar con la API / base de datos.
   ══════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', async () => {

  // Espera a que cpc-seed.js termine de leer los .json de /data antes de
  // usar CPC.loadDB() (colegios/cursos del formulario de registro, login,
  // registro de usuarios nuevos, etc.).
  try {
    await CPC.ready;
  } catch (e) {
    console.error('CPC: no se pudieron cargar los datos iniciales desde /data.', e);
  }

  /* ────────────────────────────────────────
     1. CAMBIO ENTRE LOGIN Y REGISTRO
  ──────────────────────────────────────── */
  const shell        = document.getElementById('authShell');
  const sideLogin     = document.getElementById('sideLogin');
  const sideRegister  = document.getElementById('sideRegister');
  const sideSwitchTxt = document.getElementById('sideSwitchText');
  const sideSwitchBtn = document.getElementById('sideSwitchBtn');
  const linkToRegister= document.getElementById('linkToRegister');
  const linkToLogin   = document.getElementById('linkToLogin');

  function goToRegister(e) {
    if (e) e.preventDefault();
    shell.classList.add('show-register');
    sideLogin.classList.remove('active');
    sideRegister.classList.add('active');
    sideSwitchTxt.textContent = '¿Ya tienes una cuenta?';
    sideSwitchBtn.textContent = 'Iniciar sesión';
    sideSwitchBtn.dataset.mode = 'login';
    document.title = 'Crear cuenta · Caminantes por Colombia';
  }

  function goToLogin(e) {
    if (e) e.preventDefault();
    shell.classList.remove('show-register');
    sideRegister.classList.remove('active');
    sideLogin.classList.add('active');
    sideSwitchTxt.textContent = '¿Aún no tienes cuenta?';
    sideSwitchBtn.textContent = 'Crear cuenta nueva';
    sideSwitchBtn.dataset.mode = 'register';
    document.title = 'Acceso · Caminantes por Colombia';
  }

  sideSwitchBtn.addEventListener('click', () => {
    if (sideSwitchBtn.dataset.mode === 'login') {
      goToLogin();
    } else {
      goToRegister();
    }
  });
  linkToRegister.addEventListener('click', goToRegister);
  linkToLogin.addEventListener('click', goToLogin);

  // Estado inicial
  sideSwitchBtn.dataset.mode = 'register';
  sideLogin.classList.add('active');

  /* ────────────────────────────────────────
     2. MOSTRAR / OCULTAR CONTRASEÑA
  ──────────────────────────────────────── */
  document.querySelectorAll('.toggle-pass').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      const icon  = btn.querySelector('i');
      const isPass = input.type === 'password';
      input.type = isPass ? 'text' : 'password';
      icon.className = isPass ? 'ti ti-eye-off' : 'ti ti-eye';
    });
  });

  /* ────────────────────────────────────────
     3. UTILIDADES DE VALIDACIÓN / UI
  ──────────────────────────────────────── */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setFieldError(inputId, msg) {
    const input = document.getElementById(inputId);
    const err   = document.getElementById('err_' + inputId);
    if (msg) {
      input.classList.add('field-invalid');
      if (err) err.textContent = msg;
    } else {
      input.classList.remove('field-invalid');
      if (err) err.textContent = '';
    }
  }

  function shakeCard(pane) {
    pane.classList.remove('shake');
    void pane.offsetWidth; // reinicia animación
    pane.classList.add('shake');
  }

  function showToast(msg, icon = 'ti ti-info-circle') {
    const toast = document.getElementById('toast');
    toast.innerHTML = `<i class="${icon}"></i><span>${msg}</span>`;
    toast.classList.add('visible');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  /* ────────────────────────────────────────
     4. LOGIN
     Campos: correo_usuario, contrasena_usuario
     Valida contra la "BD" compartida (js/cpc-seed.js) y redirige
     según el rol simulado: Administrador → admin.html,
     Estudiante (con colegio asignado) → mi-viaje.html,
     Cliente → index.html.
  ──────────────────────────────────────── */
  const formLogin   = document.getElementById('formLogin');
  const btnLogin    = document.getElementById('btnLogin');
  const loginErr    = document.getElementById('loginAlertErr');
  const loginErrMsg = document.getElementById('loginAlertMsg');
  const loginOk     = document.getElementById('loginAlertOk');

  // Cuentas demo: click autocompleta el correo.
  // El correo se busca por id en la "BD" simulada: si el usuario lo cambió desde
  // "Mi cuenta", el botón sigue entrando con el correo vigente (antes quedaba roto).
  function correoDemo(chip) {
    try {
      const u = CPC.loadDB().usuarios.find(x => String(x.id_usuario) === chip.dataset.demoId);
      if (u) return u.correo_usuario;
    } catch (e) { /* sin BD aún: usa el correo original */ }
    return chip.dataset.demoEmail;
  }
  function sincronizarCuentasDemo() {
    document.querySelectorAll('.demo-role-chip').forEach(chip => {
      const actual = correoDemo(chip);
      chip.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && el.textContent.trim() === chip.dataset.demoEmail) el.textContent = actual;
      });
    });
  }
  if (window.CPC && CPC.ready) CPC.ready.then(sincronizarCuentasDemo).catch(() => {});

  document.querySelectorAll('.demo-role-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.getElementById('lg_email').value = correoDemo(chip);
      setFieldError('lg_email', '');
      const passInput = document.getElementById('lg_pass');
      if (!passInput.value) passInput.value = 'demo1234';
      passInput.focus();
    });
  });

  formLogin.addEventListener('submit', e => {
    e.preventDefault();
    loginErr.classList.add('hidden');

    const email = document.getElementById('lg_email').value.trim();
    const pass  = document.getElementById('lg_pass').value;

    let valid = true;
    setFieldError('lg_email', '');
    setFieldError('lg_pass', '');

    if (!email) { setFieldError('lg_email', 'Ingresa tu correo electrónico.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { setFieldError('lg_email', 'Ingresa un correo válido.'); valid = false; }

    if (!pass) { setFieldError('lg_pass', 'Ingresa tu contraseña.'); valid = false; }

    if (!valid) {
      loginErrMsg.textContent = 'Revisa los campos marcados en rojo.';
      loginErr.classList.remove('hidden');
      shakeCard(document.getElementById('paneLogin'));
      return;
    }

    btnLogin.classList.add('loading');

    // TODO backend: reemplazar este bloque por fetch a /api/auth/login
    // fetch('/api/auth/login', { method:'POST', body: JSON.stringify({ correo_usuario: email, contrasena_usuario: pass }) })
    setTimeout(() => {
      btnLogin.classList.remove('loading');

      const db = CPC.loadDB();
      const result = CPC.login(db, email, pass);

      if (!result.ok) {
        loginErrMsg.textContent = result.msg;
        loginErr.classList.remove('hidden');
        shakeCard(document.getElementById('paneLogin'));
        return;
      }

      loginOk.classList.remove('hidden');
      const remember = document.getElementById('lg_remember').checked;
      sessionStorage.setItem('cpc_remember', remember ? '1' : '0');
      // TODO backend: guardar token/sesión real recibido del servidor
      CPC.setSession(result.user.id_usuario);

      setTimeout(() => {
        // ?next=reservar.html devuelve al viajero a lo que estaba haciendo (solo páginas propias)
        const next = new URLSearchParams(location.search).get('next');
        const permitidas = ['reservar.html', 'plan.html', 'armar-plan.html', 'catalogo.html'];
        window.location.href = (next && permitidas.includes(next.split('?')[0]) && result.role !== 'admin')
          ? next : CPC.redirectForRole(result.role);
      }, 1100);
    }, 900);
  });

  /* ────────────────────────────────────────
     5. FUERZA DE CONTRASEÑA (registro)
  ──────────────────────────────────────── */
  const rgPass    = document.getElementById('rg_pass');
  const segs      = ['seg1','seg2','seg3','seg4'].map(id => document.getElementById(id));
  const strengthLabel = document.getElementById('strengthLabel');

  function getStrength(p) {
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 12) score++;
    if (/[A-Z]/.test(p) && /[a-z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^A-Za-z0-9]/.test(p)) score++;
    return Math.min(score, 4);
  }

  rgPass.addEventListener('input', () => {
    const val = rgPass.value;
    const score = val ? getStrength(val) : 0;
    const labels = ['Muy débil', 'Débil', 'Aceptable', 'Buena', 'Fuerte'];
    const classes = ['weak','weak','fair','good','strong'];

    segs.forEach((seg, i) => {
      seg.className = 'strength-seg';
      if (i < score) seg.classList.add(classes[score]);
    });

    strengthLabel.textContent = val ? labels[score] : 'Ingresa una contraseña';
    setFieldError('rg_pass', '');
  });

  /* ────────────────────────────────────────
     6. COLEGIO / CURSO DINÁMICOS
     id_colegio_usuario / id_curso_pertenece_usuario
     Las opciones se generan a partir de la misma "BD" compartida
     (data/colegios.json + data/cursos.json vía js/cpc-seed.js), la
     misma que gestiona el panel de administración.
  ──────────────────────────────────────── */
  const checkColegio  = document.getElementById('rg_es_colegio');
  const schoolFields  = document.getElementById('schoolFields');
  const selColegio    = document.getElementById('rg_colegio');
  const selCurso      = document.getElementById('rg_curso');

  const dbColegios = CPC.loadDB();
  const colegiosActivos = (dbColegios.colegios || []).filter(c => Number(c.id_estado_colegio) === 1);
  colegiosActivos.forEach(c => {
    const opt = document.createElement('option');
    opt.value = String(c.id_colegio);
    opt.textContent = c.nombre_colegio;
    selColegio.appendChild(opt);
  });

  checkColegio.addEventListener('change', () => {
    schoolFields.classList.toggle('hidden', !checkColegio.checked);
    if (!checkColegio.checked) {
      selColegio.value = '';
      selCurso.innerHTML = '<option value="">Selecciona el colegio primero</option>';
      selCurso.disabled = true;
    }
  });

  selColegio.addEventListener('change', () => {
    const db = CPC.loadDB();
    const cursos = (db.curso || []).filter(c => String(c.id_colegio_curso) === selColegio.value);
    if (!selColegio.value || !cursos.length) {
      selCurso.innerHTML = '<option value="">Selecciona el colegio primero</option>';
      selCurso.disabled = true;
      return;
    }
    selCurso.disabled = false;
    selCurso.innerHTML = '<option value="">Selecciona un curso</option>' +
      cursos.map(c => `<option value="${c.id_curso}">${c.nombre_curso}</option>`).join('');
  });

  /* ────────────────────────────────────────
     7. REGISTRO
     Campos → tabla usuarios:
       nombres_usuario, correo_usuario, contrasena_usuario,
       telefono_usuario, tipo_documento_usuario,
       numero_documento_usuario, id_colegio_usuario,
       id_curso_pertenece_usuario
     (id_rol_usuario = 2 "Cliente" e id_estado_usuario = 1
      "Activo" se asignan por defecto en el backend)
  ──────────────────────────────────────── */
  const formRegister = document.getElementById('formRegister');
  const btnRegister  = document.getElementById('btnRegister');
  const regErr       = document.getElementById('regAlertErr');
  const regErrMsg    = document.getElementById('regAlertMsg');

  formRegister.addEventListener('submit', e => {
    e.preventDefault();
    regErr.classList.add('hidden');

    const nombre   = document.getElementById('rg_nombre').value.trim();
    const email    = document.getElementById('rg_email').value.trim();
    const tipoDoc  = document.getElementById('rg_tipo_doc').value;
    const numDoc   = document.getElementById('rg_num_doc').value.trim();
    const tel      = document.getElementById('rg_tel').value.trim();
    const pass     = document.getElementById('rg_pass').value;
    const pass2    = document.getElementById('rg_pass2').value;
    const terms    = document.getElementById('rg_terms').checked;
    const esColegio= checkColegio.checked;
    const colegio  = selColegio.value;
    const curso    = selCurso.value;

    ['rg_nombre','rg_email','rg_tipo_doc','rg_num_doc','rg_tel','rg_pass','rg_pass2']
      .forEach(id => setFieldError(id, ''));
    document.getElementById('err_rg_terms').textContent = '';

    let valid = true;

    if (!nombre || nombre.length < 3) { setFieldError('rg_nombre', 'Ingresa tu nombre completo.'); valid = false; }

    if (!email) { setFieldError('rg_email', 'Ingresa tu correo electrónico.'); valid = false; }
    else if (!EMAIL_RE.test(email)) { setFieldError('rg_email', 'Ingresa un correo válido.'); valid = false; }

    if (!tipoDoc) { setFieldError('rg_tipo_doc', 'Selecciona un tipo.'); valid = false; }

    if (!numDoc || numDoc.length < 5) { setFieldError('rg_num_doc', 'Ingresa un número válido.'); valid = false; }

    if (tel && !/^[0-9+\s-]{7,20}$/.test(tel)) { setFieldError('rg_tel', 'Ingresa un teléfono válido.'); valid = false; }

    if (!pass || pass.length < 8) { setFieldError('rg_pass', 'Mínimo 8 caracteres.'); valid = false; }

    if (pass2 !== pass || !pass2) { setFieldError('rg_pass2', 'Las contraseñas no coinciden.'); valid = false; }

    if (esColegio && !colegio) { setFieldError('rg_colegio' in {} ? '' : '', ''); /* select propio */ }
    if (esColegio && !colegio) {
      selColegio.classList.add('field-invalid');
      valid = false;
    } else {
      selColegio.classList.remove('field-invalid');
    }

    if (!terms) {
      document.getElementById('err_rg_terms').textContent = 'Debes aceptar los términos para continuar.';
      valid = false;
    }

    if (!valid) {
      regErrMsg.textContent = 'Revisa los campos marcados en rojo.';
      regErr.classList.remove('hidden');
      shakeCard(document.getElementById('paneRegister'));
      return;
    }

    btnRegister.classList.add('loading');

    const db = CPC.loadDB();

    // Quien reservó como invitado puede "reclamar" su cuenta registrándose con el mismo correo
    const invitado = db.usuarios.find(u => u.es_invitado && u.correo_usuario.toLowerCase() === email.toLowerCase());
    if (invitado) {
      Object.assign(invitado, { nombres_usuario: nombre, contrasena_usuario: pass, telefono_usuario: tel || invitado.telefono_usuario,
        tipo_documento_usuario: tipoDoc, numero_documento_usuario: numDoc });
      delete invitado.es_invitado;
      CPC.saveDB(db);
      setTimeout(() => {
        btnRegister.classList.remove('loading');
        showToast('Cuenta creada. Tus reservas anteriores ya están en ella. Inicia sesión.', 'ti ti-circle-check');
        formRegister.reset();
        document.getElementById('lg_email').value = email;
        goToLogin();
      }, 800);
      return;
    }

    if (db.usuarios.some(u => u.correo_usuario.toLowerCase() === email.toLowerCase())) {
      btnRegister.classList.remove('loading');
      regErrMsg.textContent = 'Ya existe una cuenta registrada con ese correo.';
      regErr.classList.remove('hidden');
      shakeCard(document.getElementById('paneRegister'));
      return;
    }

    const nextId = db.usuarios.length ? Math.max(...db.usuarios.map(u => u.id_usuario)) + 1 : 1;

    const payload = {
      id_usuario: nextId,
      nombres_usuario: nombre,
      correo_usuario: email,
      contrasena_usuario: pass,               // TODO backend: hashear (bcrypt) en el servidor
      telefono_usuario: tel || null,
      tipo_documento_usuario: tipoDoc,
      numero_documento_usuario: numDoc,
      id_rol_usuario: 2,                      // Cliente
      id_estado_usuario: 1,                   // Activo
      id_colegio_usuario: esColegio ? Number(colegio) : null,
      id_curso_pertenece_usuario: esColegio ? Number(curso) || null : null,
      fecha_registro_usuario: new Date().toISOString().slice(0, 19).replace('T', ' ')
    };

    // TODO backend: reemplazar por fetch a /api/auth/registro
    // fetch('/api/auth/registro', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
    // Simulación: se guarda en la "BD" local compartida para poder iniciar sesión enseguida.
    db.usuarios.push(payload);
    CPC.saveDB(db);

    setTimeout(() => {
      btnRegister.classList.remove('loading');
      showToast(esColegio ? 'Cuenta de estudiante creada. Ahora inicia sesión.' : 'Cuenta creada. Ahora inicia sesión.', 'ti ti-circle-check');
      formRegister.reset();
      segs.forEach(s => s.className = 'strength-seg');
      strengthLabel.textContent = 'Ingresa una contraseña';
      schoolFields.classList.add('hidden');
      selCurso.innerHTML = '<option value="">Selecciona el colegio primero</option>';
      selCurso.disabled = true;
      document.getElementById('lg_email').value = email;
      goToLogin();
    }, 1000);
  });

  /* ────────────────────────────────────────
     8. LIMPIAR ERRORES AL ESCRIBIR
  ──────────────────────────────────────── */
  document.querySelectorAll('.form-input').forEach(input => {
    input.addEventListener('input', () => {
      if (input.id) setFieldError(input.id, '');
    });
  });

  /* ────────────────────────────────────────
     9. BOTONES DE GOOGLE (mock front-end)
     Para producción: integrar Google Identity
     Services (accounts.google.com/gsi/client)
     con un CLIENT_ID real y validar el token
     en el backend antes de crear/loguear al
     usuario en la tabla `usuarios`.
  ──────────────────────────────────────── */
  function handleGoogleClick() {
    showToast('Inicio con Google próximamente disponible.', 'ti ti-brand-google');
    // TODO backend:
    // 1. Cargar el script de Google Identity Services
    // 2. google.accounts.id.initialize({ client_id: 'TU_CLIENT_ID', callback: onGoogleResponse })
    // 3. Enviar el credential (JWT) al backend para verificarlo y
    //    crear/loguear al usuario (correo_usuario vendría del token)
  }
  document.getElementById('btnGoogleLogin').addEventListener('click', handleGoogleClick);
  document.getElementById('btnGoogleRegister').addEventListener('click', handleGoogleClick);

});