/**
 * CPC TURISMO — tutorial.js
 * ══════════════════════════════════════════════════════════════
 * Tutorial interactivo con mascota Leo.
 * - Solo aparece automáticamente la 1ª vez (LocalStorage).
 * - Sin botón flotante permanente.
 * - Flecha animada apunta al elemento resaltado.
 * - Overlay semitransparente (se ve la página debajo).
 * ══════════════════════════════════════════════════════════════
 */

(function initTutorial() {
  'use strict';

  /* ════════════════════════════════════════════════════════════
     CONFIGURACIÓN
  ════════════════════════════════════════════════════════════ */

  const STORAGE_KEY = 'cpc_tutorial_done_v2';

  /**
   * Imágenes de la mascota por estado.
   * Reemplaza las rutas cuando tengas imágenes separadas por pose.
   */
const MASCOT_STATES = {
  wave:      'mascota/mascota_saludando.png',
  jump:      'mascota/mascota_saltando.png',
  point:     'mascota/mascota_senalando.png',
  think:     'mascota/mascota_pensando.png',
  celebrate: 'mascota/mascota_celebrando.png',
  surprise:  'mascota/mascota_sorprendido.png',
  bye:       'mascota/mascota_despedida.png',
  idle:      'imagenes/Mascota_CPC.webp',
};

  /**
   * Pasos del tutorial.
   * targetId    → ID del elemento a resaltar (null = sin spotlight/flecha)
   * arrowLabel  → texto que aparece en la flecha apuntadora
   * arrowSide   → 'top'|'bottom'|'left'|'right' — desde dónde apunta la flecha
   * message     → texto de la burbuja (admite HTML básico)
   * mascotState → animación de la mascota
   * scrollTo    → true = hace scroll al elemento antes de mostrarlo
   * spotPadding → px de margen alrededor del spotlight
   */
  const STEPS = [
    {
      targetId:    'siteHeader',
      arrowLabel:  '¡Menú principal!',
      arrowSide:   'bottom',
      message:     '¡Bienvenido! 🗺️ Esta es la <strong>barra de navegación</strong>. Desde aquí puedes ir a <strong>Inicio, Información, BiciLogística, Nuestro Catalogo de planes y Contacto</strong>. También están los botones para iniciar sesión o registrarte.',
      mascotState: 'wave',
      scrollTo:    false,
      spotPadding: 0,
    },
    {
      targetId:    'informacion',
      arrowLabel:  '¡Servicios aquí!',
      arrowSide:   'top',
      message:     'En la sección de <strong>Información</strong> encontrarás todos nuestros servicios turísticos 🏔️. Excursiones, deportes extremos y los mejores destinos de Colombia al alcance de un clic.',
      mascotState: 'point',
      scrollTo:    true,
      spotPadding: 16,
    },
    {
      targetId:    'bicilogistica',
      arrowLabel:  '¡BiciLogística!',
      arrowSide:   'top',
      message:     '¿Viajas en bici? 🚴 Nuestro servicio de <strong>BiciLogística</strong> te permite transportar tu bicicleta de forma segura a cualquier destino. Calcula rutas, tiempos y costos directamente desde aquí.',
      mascotState: 'surprise',
      scrollTo:    true,
      spotPadding: 16,
    },
    {
      targetId:    'planes',
      arrowLabel:  '¡Planes destacados!',
      arrowSide:   'top',
      message:     'Aquí están nuestros <strong>Planes Destacados</strong> 🎒. Puedes filtrarlos por categoría, ver los detalles de cada plan y calcular el precio según el número de viajeros. ¡Hay planes para todos!',
      mascotState: 'think',
      scrollTo:    true,
      spotPadding: 16,
    },
    {
      targetId:    'contacto',
      arrowLabel:  '¡Escríbenos aquí!',
      arrowSide:   'top',
      message:     '¿Tienes preguntas o quieres reservar? <strong>Contáctanos directamente</strong> 📬 usando este formulario. Nuestro equipo te responderá lo antes posible. ¡Estamos para ti!',
      mascotState: 'point',
      scrollTo:    true,
      spotPadding: 16,
    },
    {
      targetId:    'leoWrapper',
      arrowLabel:  '¡Soy Leo, pregúntame!',
      arrowSide:   'top',
      message:     '¿Ves este botón aquí abajo? 🦁 ¡Soy <strong>Leo</strong>, tu asistente virtual! Puedes preguntarme sobre destinos, precios, planes, BiciLogística y todo lo que necesites de <strong>CPC Turismo</strong>.',
      mascotState: 'celebrate',
      scrollTo:    false,
      spotPadding: 10,
    },
    {
      targetId:    null,
      arrowLabel:  null,
      arrowSide:   null,
      message:     'Y no olvides seguirnos en <strong>redes sociales</strong> 📱 para enterarte de ofertas exclusivas, nuevos destinos y aventuras increíbles. ¡Nos encontrarás en Instagram, Facebook, TikTok y WhatsApp! 🌟',
      mascotState: 'wave',
      scrollTo:    false,
      spotPadding: 12,
    },
  ];

  /* ════════════════════════════════════════════════════════════
     ESTADO INTERNO
  ════════════════════════════════════════════════════════════ */

  let currentStep = 0;
  let isRunning   = false;
  let spotEl      = null;

  /* ════════════════════════════════════════════════════════════
     CONSTRUCCIÓN DEL DOM
  ════════════════════════════════════════════════════════════ */

  function buildDOM() {
    // 1. Overlay
    const overlay = mkEl('div', 'tutOverlay');
    document.body.appendChild(overlay);

    // 2. Spotlight
    const spotlight = mkEl('div', 'tutSpotlight');
    document.body.appendChild(spotlight);

    // 3. Flecha apuntadora
    const arrow = mkEl('div', 'tutArrow');
    arrow.innerHTML = `
      <div class="tut-arrow-label" id="tutArrowLabel"></div>
      <div class="tut-arrow-shaft"></div>
      <div class="tut-arrow-head"></div>`;
    document.body.appendChild(arrow);

    // 4. Mascota
    const mascot = mkEl('div', 'tutMascot');
    mascot.setAttribute('aria-hidden', 'true');
    const mImg = document.createElement('img');
    mImg.src = MASCOT_STATES.idle;
    mImg.alt = 'Leo, mascota de CPC Turismo';
    mImg.draggable = false;
    mascot.appendChild(mImg);
    document.body.appendChild(mascot);

    // 5. Burbuja
    const bubble = mkEl('div', 'tutBubble');
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-label', 'Tutorial de CPC Turismo');
    bubble.innerHTML = `
      <div class="tut-bubble-header">
        <div class="tut-bubble-icon">🦁</div>
        <div class="tut-bubble-name">Leo — Tu guía CPC</div>
        <div class="tut-bubble-step" id="tutStepCounter">Paso 1 de ${STEPS.length}</div>
      </div>
      <div class="tut-progress-bar">
        <div class="tut-progress-fill" id="tutProgress" style="width:0%"></div>
      </div>
      <div class="tut-bubble-text" id="tutMessage"></div>
      <div class="tut-controls">
        <button class="tut-btn tut-btn-skip" id="tutBtnSkip">Omitir</button>
        <button class="tut-btn tut-btn-prev" id="tutBtnPrev" disabled>← Ant.</button>
        <button class="tut-btn tut-btn-next" id="tutBtnNext">Siguiente →</button>
      </div>`;
    document.body.appendChild(bubble);

    // 6. Pantalla de bienvenida
    const welcome = mkEl('div', 'tutWelcome');
    welcome.innerHTML = `
      <div class="tut-welcome-card" role="dialog" aria-modal="true" aria-label="Bienvenida">
        <div class="tut-welcome-mascot">
          <img src="${MASCOT_STATES.wave}" alt="Leo saluda">
        </div>
        <div class="tut-welcome-title">¡Hola! 👋 Soy <span>Leo</span></div>
        <div class="tut-welcome-text">
          Bienvenido a <strong>CPC Turismo</strong>. Soy tu guía virtual y en
          menos de un minuto te mostraré todo lo que puedes hacer aquí. 🗺️🦁
        </div>
        <div class="tut-welcome-btns">
          <button class="tut-welcome-start" id="tutWelcomeStart">¡Vamos! 🚀</button>
          <button class="tut-welcome-skip"  id="tutWelcomeSkip">Omitir tour</button>
        </div>
      </div>`;
    document.body.appendChild(welcome);

    // 7. Pantalla de finalización
    const finish = mkEl('div', 'tutFinish');
    finish.innerHTML = `
      <div class="tut-finish-card" role="dialog" aria-modal="true" aria-label="Tutorial completado">
        <span class="tut-finish-emoji">🎉</span>
        <div class="tut-finish-title">¡Ya eres todo un explorador!</div>
        <div class="tut-finish-text">
          Has completado el tour por <strong>CPC Turismo</strong>.
          Ahora estás listo para descubrir los mejores destinos de Colombia.
          ¡Nos vemos en la aventura! 🦁✈️
        </div>
        <button class="tut-finish-btn" id="tutFinishClose">¡A explorar! 🗺️</button>
      </div>`;
    document.body.appendChild(finish);

    // 8. Botón temporal "Repetir tutorial"
    const repeatBtn = mkEl('button', 'tutRepeatBtn');
    repeatBtn.setAttribute('aria-label', 'Repetir el tour guiado');
    repeatBtn.innerHTML = `
      <span class="tut-repeat-icon">🦁</span>
      Repetir tour`;
    document.body.appendChild(repeatBtn);
  }

  /* ════════════════════════════════════════════════════════════
     LÓGICA PRINCIPAL
  ════════════════════════════════════════════════════════════ */

  function showWelcome() {
    $('tutOverlay').classList.add('active');
    $('tutWelcome').classList.add('active');
    setTimeout(() => {
      $('tutMascot').classList.add('visible');
      setMascotState('wave');
    }, 300);
  }

  function startTour() {
    $('tutWelcome').classList.remove('active');
    currentStep = 0;
    isRunning   = true;
    setTimeout(() => goToStep(0), 300);
  }

  function goToStep(index) {
    if (index < 0 || index >= STEPS.length) return;
    currentStep = index;
    const step  = STEPS[index];

    setMascotState(step.mascotState || 'idle');

    if (step.targetId) {
      const target = document.getElementById(step.targetId);
      if (target) {
        if (step.scrollTo) {
          scrollToElement(target, () => {
            positionSpotlight(target, step.spotPadding || 12);
            positionArrow(target, step);
          });
        } else {
          positionSpotlight(target, step.spotPadding || 12);
          positionArrow(target, step);
        }
        spotEl = target;
      } else {
        hideSpotlight();
        hideArrow();
      }
    } else {
      hideSpotlight();
      hideArrow();
    }

    updateBubble(step, index);
  }

  function updateBubble(step, index) {
    const bubble = $('tutBubble');
    bubble.classList.remove('active');

    setTimeout(() => {
      $('tutMessage').innerHTML   = step.message;
      $('tutStepCounter').textContent = `Paso ${index + 1} de ${STEPS.length}`;
      $('tutProgress').style.width   = `${((index + 1) / STEPS.length) * 100}%`;
      $('tutBtnPrev').disabled = (index === 0);

      const btnNext = $('tutBtnNext');
      if (index === STEPS.length - 1) {
        btnNext.textContent = '¡Finalizar! 🎉';
        btnNext.className   = 'tut-btn tut-btn-finish';
      } else {
        btnNext.textContent = 'Siguiente →';
        btnNext.className   = 'tut-btn tut-btn-next';
      }

      bubble.classList.add('active');
    }, 200);
  }

  /* ── Spotlight ─────────────────────────────────────────────── */
  function positionSpotlight(target, pad) {
    const s    = $('tutSpotlight');
    const rect = target.getBoundingClientRect();
    s.style.top    = (rect.top  - pad) + 'px';
    s.style.left   = (rect.left - pad) + 'px';
    s.style.width  = (rect.width  + pad * 2) + 'px';
    s.style.height = (rect.height + pad * 2) + 'px';
    s.classList.add('active');
  }

  function hideSpotlight() {
    $('tutSpotlight').classList.remove('active');
    spotEl = null;
  }

  /* ── Flecha apuntadora ─────────────────────────────────────── */
  function positionArrow(target, step) {
    if (!step.arrowLabel) { hideArrow(); return; }

    const arrow = $('tutArrow');
    const label = $('tutArrowLabel');
    const rect  = target.getBoundingClientRect();
    const pad   = step.spotPadding || 12;

    label.textContent = step.arrowLabel;

    // Posicionar encima del elemento, centrado horizontalmente
    const arrowX = rect.left + rect.width / 2;
    const arrowY = rect.top - pad - 60; // 60px sobre el borde superior del spotlight

    arrow.style.left = arrowX + 'px';
    arrow.style.top  = Math.max(10, arrowY) + 'px';
    arrow.classList.add('active');
  }

  function hideArrow() {
    $('tutArrow').classList.remove('active');
  }

  /* ── Scroll suave ──────────────────────────────────────────── */
  function scrollToElement(el, callback) {
    const headerH = parseInt(
      getComputedStyle(document.documentElement).getPropertyValue('--header-h')
    ) || 72;
    const top = window.scrollY + el.getBoundingClientRect().top - headerH - 40;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    // Esperar scroll + re-posicionar spotlight y flecha
    setTimeout(() => {
      if (callback) callback();
    }, 650);
  }

  /* ── Mascota ───────────────────────────────────────────────── */
  function setMascotState(state) {
    const mascot = $('tutMascot');
    const img    = mascot.querySelector('img');
    mascot.className = 'visible';            // quitar estados anteriores
    if (MASCOT_STATES[state]) img.src = MASCOT_STATES[state];
    void mascot.offsetWidth;                 // forzar reflow
    mascot.classList.add(`state-${state}`);
  }

  /* ── Navegación ────────────────────────────────────────────── */
  function nextStep() {
    if (currentStep < STEPS.length - 1) goToStep(currentStep + 1);
    else completeTutorial();
  }

  function prevStep() {
    if (currentStep > 0) goToStep(currentStep - 1);
  }

  /* ── Finalizar ─────────────────────────────────────────────── */
  function completeTutorial() {
    closeTutorialUI();
    $('tutOverlay').classList.add('active');
    $('tutFinish').classList.add('active');
    setMascotState('celebrate');
    $('tutMascot').classList.add('visible');
    spawnConfetti();
    localStorage.setItem(STORAGE_KEY, 'done');
    isRunning = false;
    setTimeout(showRepeatButton, 1200); // aparece tras el confeti
  }

  function skipTutorial() {
    closeTutorialUI();
    hideMascot();
    localStorage.setItem(STORAGE_KEY, 'done');
    isRunning = false;
    setTimeout(showRepeatButton, 800);
  }

  function closeTutorialUI() {
    $('tutOverlay').classList.remove('active');
    $('tutBubble').classList.remove('active');
    $('tutWelcome').classList.remove('active');
    hideSpotlight();
    hideArrow();
  }

  function closeAll() {
    closeTutorialUI();
    hideMascot();
    $('tutFinish').classList.remove('active');
    $('tutOverlay').classList.remove('active');
    isRunning = false;
    setTimeout(showRepeatButton, 700);
  }

  function hideMascot() {
    setMascotState('bye');
    setTimeout(() => $('tutMascot').classList.remove('visible'), 900);
  }

  /* ── Botón permanente "Repetir tutorial" ──────────────────────── */
  function showRepeatButton() {
    $('tutRepeatBtn').classList.add('tut-repeat-visible');
  }

  function hideRepeatButton() {
    $('tutRepeatBtn').classList.remove('tut-repeat-visible');
  }

  function repeatTutorial() {
    hideRepeatButton();
    localStorage.removeItem(STORAGE_KEY);
    closeAll();
    setTimeout(showWelcome, 300);
  }

  /* ════════════════════════════════════════════════════════════
     CONFETI
  ════════════════════════════════════════════════════════════ */
  const CONFETTI_COLORS = ['#f5a800','#e63946','#2a9d8f','#457b9d','#ffffff','#f4a261'];

  function spawnConfetti() {
    const mascot = $('tutMascot');
    const rect   = mascot.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top;

    for (let i = 0; i < 26; i++) {
      const p     = document.createElement('div');
      p.className = 'tut-particle';
      const angle = (Math.random() * 220 - 110) * (Math.PI / 180);
      const speed = 80 + Math.random() * 130;
      p.style.cssText = `
        left:${cx}px; top:${cy}px;
        background:${CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)]};
        --dx:${Math.sin(angle) * speed}px;
        --dy:${-(Math.cos(angle) * speed + 40)}px;
        animation-delay:${Math.random() * 0.3}s;
        width:${6 + Math.random() * 9}px;
        height:${6 + Math.random() * 9}px;
        border-radius:${Math.random() > 0.5 ? '50%' : '3px'};`;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1600);
    }
  }

  /* ════════════════════════════════════════════════════════════
     RE-POSICIONAR AL SCROLL / RESIZE
  ════════════════════════════════════════════════════════════ */
  function onScrollResize() {
    if (!isRunning || !spotEl) return;
    const step = STEPS[currentStep];
    positionSpotlight(spotEl, step.spotPadding || 12);
    positionArrow(spotEl, step);
  }

  window.addEventListener('scroll', onScrollResize, { passive: true });
  window.addEventListener('resize', onScrollResize, { passive: true });

  /* ════════════════════════════════════════════════════════════
     EVENTOS
  ════════════════════════════════════════════════════════════ */
  function bindEvents() {
    $('tutWelcomeStart').addEventListener('click', startTour);
    $('tutWelcomeSkip').addEventListener('click', skipTutorial);
    $('tutBtnNext').addEventListener('click', nextStep);
    $('tutBtnPrev').addEventListener('click', prevStep);
    $('tutBtnSkip').addEventListener('click', skipTutorial);
    $('tutFinishClose').addEventListener('click', closeAll);
    $('tutRepeatBtn').addEventListener('click', repeatTutorial);

    document.addEventListener('keydown', (e) => {
      if (!isRunning) return;
      if (e.key === 'Escape')     skipTutorial();
      if (e.key === 'ArrowRight') nextStep();
      if (e.key === 'ArrowLeft')  prevStep();
    });
  }

  /* ════════════════════════════════════════════════════════════
     UTILIDADES
  ════════════════════════════════════════════════════════════ */
  function mkEl(tag, id) {
    const n = document.createElement(tag);
    if (id) n.id = id;
    return n;
  }
  function $(id) { return document.getElementById(id); }

  /* ════════════════════════════════════════════════════════════
     INICIALIZACIÓN
  ════════════════════════════════════════════════════════════ */
  function init() {
    buildDOM();
    bindEvents();

    if (!localStorage.getItem(STORAGE_KEY)) {
      setTimeout(showWelcome, 1800);
    } else {
      // Ya vio el tutorial antes — mostrar botón de repetir
      showRepeatButton();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();