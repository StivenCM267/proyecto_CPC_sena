/**
 * CPC TURISMO — cpc-account.js
 * Pinta el apartado "Mi cuenta" del header (escritorio + menú móvil)
 * según haya o no una sesión activa (ver js/cpc-seed.js), y simula
 * el comportamiento de los 3 roles: Administrador, Estudiante y Cliente.
 *
 * Requiere que js/cpc-seed.js esté cargado antes que este archivo.
 * Requiere en el HTML:
 *   <div id="headerAccountArea"></div>   (dentro de .header-actions)
 *   <div id="mobileAccountArea"></div>   (dentro de .mobile-actions o similar)
 */
(function () {
  'use strict';

  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    return ((parts[0][0] || '') + (parts[1] ? parts[1][0] : '')).toUpperCase();
  }

  function roleMenuItems(role) {
    if (role === 'admin') {
      return `
        <a class="account-menu-item" href="admin.html">
          <i class="ti ti-layout-dashboard"></i>
          <span>Panel de administración<span class="item-sub">Gestiona destinos, catálogo y ventas</span></span>
        </a>`;
    }
    if (role === 'estudiante') {
      return `
        <a class="account-menu-item" href="mi-viaje.html">
          <i class="ti ti-ticket"></i>
          <span>Mi plan y mis boletas<span class="item-sub">Consulta tu viaje de grado</span></span>
        </a>`;
    }
    return `
      <a class="account-menu-item" href="mi-cuenta.html">
        <i class="ti ti-user"></i>
        <span>Mi perfil e historial<span class="item-sub">Consulta tus cotizaciones y reservas</span></span>
      </a>`;
  }

  function mobileRoleLink(role) {
    if (role === 'admin') {
      return `<button class="mobile-account-link" onclick="location.href='admin.html'"><i class="ti ti-layout-dashboard"></i> Panel de administración</button>`;
    }
    if (role === 'estudiante') {
      return `<button class="mobile-account-link" onclick="location.href='mi-viaje.html'"><i class="ti ti-ticket"></i> Mi plan y mis boletas</button>`;
    }
    return `<button class="mobile-account-link" onclick="location.href='mi-cuenta.html'"><i class="ti ti-user"></i> Mi perfil e historial</button>`;
  }

  function loggedOutDesktopHTML() {
    return `<button type="button" class="account-btn" id="btnGoAccount"><i class="ti ti-user-circle"></i> <span>Mi cuenta</span></button>`;
  }
  function loggedOutMobileHTML() {
    return `<button type="button" class="btn-ghost-lg" onclick="location.href='login.html'"><i class="ti ti-user-circle"></i> Mi cuenta</button>`;
  }

  function loggedInDesktopHTML(user, role) {
    return `
      <div class="account-chip-wrap">
        <button type="button" class="account-chip" id="accountChipBtn" aria-haspopup="true" aria-expanded="false">
          <span class="account-chip-avatar">${initials(user.nombres_usuario)}</span>
          <span class="account-chip-text">
            <span class="account-chip-name">${user.nombres_usuario.split(' ')[0]}</span>
            <span class="account-chip-role">${CPC.roleLabel(role)}</span>
          </span>
          <i class="ti ti-chevron-down chip-caret"></i>
        </button>
        <div class="account-menu" id="accountMenu" role="menu">
          <div class="account-menu-head">
            <div class="account-menu-avatar">${initials(user.nombres_usuario)}</div>
            <div>
              <div class="account-menu-name">${user.nombres_usuario}</div>
              <div class="account-menu-email">${user.correo_usuario}</div>
              <span class="account-role-badge account-role-badge--${role}">${CPC.roleLabel(role)}</span>
            </div>
          </div>
          ${roleMenuItems(role)}
          <div class="account-menu-sep"></div>
          <button type="button" class="account-menu-item danger" id="btnAccountLogout">
            <i class="ti ti-logout"></i> Cerrar sesión
          </button>
        </div>
      </div>`;
  }

  function loggedInMobileHTML(user, role) {
    return `
      <div class="mobile-account-card">
        <div class="account-menu-avatar">${initials(user.nombres_usuario)}</div>
        <div>
          <div class="mobile-account-name">${user.nombres_usuario}</div>
          <div class="mobile-account-email">${user.correo_usuario}</div>
          <span class="account-role-badge account-role-badge--${role}" style="margin-top:4px;">${CPC.roleLabel(role)}</span>
        </div>
      </div>
      ${mobileRoleLink(role)}
      <button type="button" class="mobile-account-link danger" id="btnAccountLogoutMobile">
        <i class="ti ti-logout"></i> Cerrar sesión
      </button>`;
  }

  function bindLogout() {
    const desktopBtn = document.getElementById('btnAccountLogout');
    const mobileBtn = document.getElementById('btnAccountLogoutMobile');
    [desktopBtn, mobileBtn].forEach(btn => {
      if (btn) btn.addEventListener('click', () => {
        CPC.clearSession();
        window.location.href = 'index.html';
      });
    });
  }

  function bindDropdown() {
    const chipBtn = document.getElementById('accountChipBtn');
    const menu = document.getElementById('accountMenu');
    if (!chipBtn || !menu) return;

    function close() {
      menu.classList.remove('open');
      chipBtn.classList.remove('open');
      chipBtn.setAttribute('aria-expanded', 'false');
    }
    function toggle(e) {
      e.stopPropagation();
      const willOpen = !menu.classList.contains('open');
      menu.classList.toggle('open', willOpen);
      chipBtn.classList.toggle('open', willOpen);
      chipBtn.setAttribute('aria-expanded', String(willOpen));
    }
    chipBtn.addEventListener('click', toggle);
    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target) && e.target !== chipBtn) close();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  function bindLoggedOutButton() {
    const btn = document.getElementById('btnGoAccount');
    if (btn) btn.addEventListener('click', () => { window.location.href = 'login.html'; });
  }

  async function renderAccountAreas() {
    const desktop = document.getElementById('headerAccountArea');
    const mobile = document.getElementById('mobileAccountArea');
    if (!desktop && !mobile) return;

    // Espera a que cpc-seed.js termine de leer los .json de /data antes de
    // pedir la primera copia de la "BD" compartida (solo importa si hay
    // una sesión activa; sin sesión no se necesita leer la BD).
    if (typeof CPC !== 'undefined' && CPC.getSession()) {
      try { await CPC.ready; } catch (e) { console.error('CPC: no se pudieron cargar los datos iniciales desde /data.', e); }
    }

    const session = typeof CPC !== 'undefined' ? CPC.getSession() : null;

    if (!session) {
      if (desktop) desktop.innerHTML = loggedOutDesktopHTML();
      if (mobile) mobile.innerHTML = loggedOutMobileHTML();
      bindLoggedOutButton();
      return;
    }

    const db = CPC.loadDB();
    const user = db.usuarios.find(u => u.id_usuario === session.id_usuario);

    if (!user) {
      CPC.clearSession();
      if (desktop) desktop.innerHTML = loggedOutDesktopHTML();
      if (mobile) mobile.innerHTML = loggedOutMobileHTML();
      bindLoggedOutButton();
      return;
    }

    const role = CPC.determineRole(user);
    if (desktop) desktop.innerHTML = loggedInDesktopHTML(user, role);
    if (mobile) mobile.innerHTML = loggedInMobileHTML(user, role);
    bindDropdown();
    bindLogout();
  }

  document.addEventListener('DOMContentLoaded', renderAccountAreas);
})();