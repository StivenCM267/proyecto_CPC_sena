/**
 * CPC TURISMO — cpc-afk.js
 * Cierra la sesión automáticamente cuando el usuario logueado
 * queda inactivo (AFK) durante cierto tiempo, en TODAS las páginas
 * del aplicativo (requiere que js/cpc-seed.js esté cargado antes).
 *
 * Funciona:
 *  - Detectando actividad real del usuario (mouse, teclado, scroll, touch).
 *  - Sincronizado entre pestañas: la actividad en una pestaña reinicia
 *    el conteo en todas, y el cierre de sesión en una pestaña cierra
 *    la sesión (y redirige) en todas las demás.
 *  - Mostrando un aviso con cuenta regresiva antes de cerrar la sesión,
 *    para que el usuario pueda seguir conectado con un solo clic.
 *
 * CONFIGURACIÓN:
 *   Para cambiar el tiempo de inactividad permitido, ajusta AFK_MINUTES.
 *   También puede definirse por página ANTES de cargar este script:
 *     <script>window.CPC_AFK_MINUTES = 10;</script>
 *     <script src="js/cpc-seed.js"></script>
 *     <script src="js/cpc-afk.js"></script>
 */
(function (window, document) {
  'use strict';

  // ────────────────────────────────────────
  // CONFIGURACIÓN
  // ────────────────────────────────────────
  // Minutos de inactividad antes de cerrar sesión automáticamente.
  // (El usuario puede sobreescribirlo con window.CPC_AFK_MINUTES antes de este script)
  var AFK_MINUTES = typeof window.CPC_AFK_MINUTES === 'number' ? window.CPC_AFK_MINUTES : 15;
  var AFK_LIMIT_MS = Math.max(AFK_MINUTES, 0.1) * 60 * 1000;

  // Cuánto antes de cerrar sesión se muestra el aviso con cuenta regresiva.
  var WARNING_MS = Math.min(15000, Math.floor(AFK_LIMIT_MS * 0.3));

  var ACTIVITY_KEY = 'cpc_afk_last_activity';
  var LOGOUT_MSG_KEY = 'cpc_afk_logout_msg';
  var CHECK_EVERY_MS = 1000;

  if (typeof window.CPC === 'undefined') {
    // cpc-seed.js no está cargado en esta página: no hay nada que vigilar.
    return;
  }

  var CPC = window.CPC;
  var warningEl = null;
  var countdownEl = null;
  var tickTimer = null;
  var loggedOutAlready = false;

  // ────────────────────────────────────────
  // ESTILOS (inyectados para no depender del CSS de cada página)
  // ────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById('cpcAfkStyles')) return;
    var style = document.createElement('style');
    style.id = 'cpcAfkStyles';
    style.textContent =
      '.cpc-afk-overlay{position:fixed;inset:0;background:rgba(15,23,42,.55);' +
      'display:flex;align-items:center;justify-content:center;z-index:99999;' +
      'padding:16px;font-family:inherit;}' +
      '.cpc-afk-box{background:#fff;border-radius:14px;max-width:360px;width:100%;' +
      'padding:24px 22px;box-shadow:0 20px 50px rgba(0,0,0,.25);text-align:center;' +
      'animation:cpcAfkPop .18s ease-out;}' +
      '@keyframes cpcAfkPop{from{transform:scale(.94);opacity:0}to{transform:scale(1);opacity:1}}' +
      '.cpc-afk-box h3{margin:0 0 8px;font-size:18px;color:#0f172a;}' +
      '.cpc-afk-box p{margin:0 0 18px;font-size:14px;color:#475569;line-height:1.45;}' +
      '.cpc-afk-box strong{color:#0f172a;}' +
      '.cpc-afk-actions{display:flex;gap:10px;justify-content:center;}' +
      '.cpc-afk-btn{border:none;border-radius:8px;padding:10px 16px;font-size:14px;' +
      'font-weight:600;cursor:pointer;}' +
      '.cpc-afk-btn--primary{background:#0e7c66;color:#fff;}' +
      '.cpc-afk-btn--primary:hover{background:#0b6553;}' +
      '.cpc-afk-btn--ghost{background:#f1f5f9;color:#334155;}' +
      '.cpc-afk-btn--ghost:hover{background:#e2e8f0;}' +
      '.cpc-afk-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);' +
      'background:#0f172a;color:#fff;padding:12px 18px;border-radius:10px;' +
      'font-size:14px;z-index:99999;box-shadow:0 10px 30px rgba(0,0,0,.25);' +
      'max-width:90vw;text-align:center;}';
    document.head.appendChild(style);
  }

  // ────────────────────────────────────────
  // ACTIVIDAD DEL USUARIO
  // ────────────────────────────────────────
  function nowMs() { return Date.now(); }

  function getLastActivity() {
    var raw = localStorage.getItem(ACTIVITY_KEY);
    var val = raw ? parseInt(raw, 10) : nowMs();
    return isNaN(val) ? nowMs() : val;
  }

  function markActivity() {
    localStorage.setItem(ACTIVITY_KEY, String(nowMs()));
    hideWarning();
  }

  var activityThrottleTimer = null;
  function onUserActivity() {
    if (activityThrottleTimer) return;
    activityThrottleTimer = setTimeout(function () {
      activityThrottleTimer = null;
    }, 800);
    markActivity();
  }

  function bindActivityListeners() {
    var events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click', 'wheel'];
    events.forEach(function (ev) {
      window.addEventListener(ev, onUserActivity, { passive: true });
    });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) onUserActivity();
    });
  }

  // ────────────────────────────────────────
  // AVISO DE CUENTA REGRESIVA
  // ────────────────────────────────────────
  function showWarning(secondsLeft) {
    injectStyles();
    if (!warningEl) {
      warningEl = document.createElement('div');
      warningEl.className = 'cpc-afk-overlay';
      warningEl.innerHTML =
        '<div class="cpc-afk-box" role="alertdialog" aria-live="assertive">' +
        '  <h3>¿Sigues ahí?</h3>' +
        '  <p>Por seguridad, tu sesión se cerrará por inactividad en ' +
        '  <strong id="cpcAfkCountdown">' + secondsLeft + '</strong> segundos.</p>' +
        '  <div class="cpc-afk-actions">' +
        '    <button type="button" class="cpc-afk-btn cpc-afk-btn--primary" id="cpcAfkStay">Seguir conectado</button>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(warningEl);
      countdownEl = warningEl.querySelector('#cpcAfkCountdown');
      warningEl.querySelector('#cpcAfkStay').addEventListener('click', function () {
        markActivity();
      });
    } else {
      warningEl.style.display = 'flex';
    }
    if (countdownEl) countdownEl.textContent = String(secondsLeft);
  }

  function hideWarning() {
    if (warningEl) warningEl.style.display = 'none';
  }

  // ────────────────────────────────────────
  // TOAST DE MENSAJE (tras redirigir por AFK)
  // ────────────────────────────────────────
  function showPostLogoutMessageIfAny() {
    var msg = sessionStorage.getItem(LOGOUT_MSG_KEY);
    if (!msg) return;
    sessionStorage.removeItem(LOGOUT_MSG_KEY);
    injectStyles();
    var toast = document.createElement('div');
    toast.className = 'cpc-afk-toast';
    toast.setAttribute('role', 'status');
    toast.textContent = msg;
    document.body.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 5000);
  }

  // ────────────────────────────────────────
  // CIERRE DE SESIÓN POR INACTIVIDAD
  // ────────────────────────────────────────
  function doAfkLogout() {
    if (loggedOutAlready) return;
    loggedOutAlready = true;
    hideWarning();
    CPC.clearSession();
    try {
      sessionStorage.setItem(LOGOUT_MSG_KEY, 'Tu sesión se cerró automáticamente por inactividad.');
    } catch (e) { /* noop */ }
    if (tickTimer) clearInterval(tickTimer);
    window.location.href = 'index.html';
  }

  // ────────────────────────────────────────
  // BUCLE DE VIGILANCIA
  // ────────────────────────────────────────
  function tick() {
    var session = CPC.getSession();
    if (!session) {
      hideWarning();
      loggedOutAlready = false;
      return;
    }

    var idle = nowMs() - getLastActivity();

    if (idle >= AFK_LIMIT_MS) {
      doAfkLogout();
      return;
    }

    if (idle >= AFK_LIMIT_MS - WARNING_MS) {
      var secondsLeft = Math.max(1, Math.ceil((AFK_LIMIT_MS - idle) / 1000));
      showWarning(secondsLeft);
    } else {
      hideWarning();
    }
  }

  // ────────────────────────────────────────
  // SINCRONIZACIÓN ENTRE PESTAÑAS
  // ────────────────────────────────────────
  function bindCrossTabSync() {
    window.addEventListener('storage', function (e) {
      if (!e) return;
      if (e.key === ACTIVITY_KEY) {
        hideWarning();
      }
      if (e.key === CPC.SESSION_KEY && !e.newValue) {
        // La sesión se cerró en otra pestaña (AFK o logout manual): reflejarlo aquí también.
        if (!loggedOutAlready) {
          loggedOutAlready = true;
          hideWarning();
          if (tickTimer) clearInterval(tickTimer);
          window.location.href = 'index.html';
        }
      }
    });
  }

  // ────────────────────────────────────────
  // INICIO
  // ────────────────────────────────────────
  function init() {
    showPostLogoutMessageIfAny();

    if (!CPC.getSession()) return; // nada que vigilar si no hay sesión activa

    markActivity();
    bindActivityListeners();
    bindCrossTabSync();
    tickTimer = setInterval(tick, CHECK_EVERY_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})(window, document);
