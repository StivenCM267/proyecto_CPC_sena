/**
 * CPC TURISMO — script.js
 * Lógica interactiva completa del sitio
 * Incluye: Header sticky, Hero slider, Filtros, Mapa,
 * Calculadora, Animaciones scroll, FAQ, Formularios,
 * Chatbot, Modal, Newsletter
 */

'use strict';

/* ════════════════════════════════════════════════════
   UTILIDADES
════════════════════════════════════════════════════ */

// formatCOP ahora vive en js/main.js (cárgalo antes de este archivo)

/**
 * Verifica si un elemento está visible en el viewport
 * @param {Element} el
 * @param {number} threshold - % del elemento visible (0-1)
 * @returns {boolean}
 */
function isInViewport(el, threshold = 0.15) {
  const rect = el.getBoundingClientRect();
  const windowH = window.innerHeight;
  return rect.top < windowH * (1 - threshold + 1) && rect.bottom > 0;
}

/**
 * Debounce genérico
 */
function debounce(fn, delay = 100) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}


/* ════════════════════════════════════════════════════
   1. HEADER STICKY
════════════════════════════════════════════════════ */
(function initHeader() {
  const header = document.getElementById('siteHeader');
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  const navOverlay = document.getElementById('navOverlay');
  const mobileLinks = document.querySelectorAll('.mobile-link');

  if (!header) return;

  // Scroll: añadir clase scrolled
  const handleScroll = debounce(() => {
    header.classList.toggle('scrolled', window.scrollY > 40);
    updateActiveNavLink();
  }, 30);

  window.addEventListener('scroll', handleScroll, { passive: true });

  // Menú hamburger (móvil)
  function openMenu() {
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    mobileMenu.hidden = false;
    navOverlay.classList.add('visible');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileMenu.hidden = true;
    navOverlay.classList.remove('visible');
    document.body.style.overflow = '';
  }

if (hamburger) {
  hamburger.addEventListener('click', () => {
    if (hamburger.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });
}

if (navOverlay) {
  navOverlay.addEventListener('click', closeMenu);
}

  // Cerrar menú al hacer clic en un enlace del menú móvil
  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Resaltar nav link activo según sección visible
  function updateActiveNavLink() {
    const sections = ['inicio', 'informacion', 'bicilogistica', 'planes', 'contacto'];
    const navLinks = document.querySelectorAll('.nav-link');
    const scrollY = window.scrollY + window.innerHeight * 0.35;

    // Si ninguna de estas secciones existe en la página (p.ej. catalogo.html,
    // que es una página aparte y maneja su propio link activo), no tocar
    // las clases "active" que ya estén puestas en el HTML/otro script.
    const hayAlgunaSeccion = sections.some(id => document.getElementById(id));
    if (!hayAlgunaSeccion) return;

    let active = 'inicio';
    sections.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= scrollY) {
        active = id;
      }
    });

    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.section === active);
    });
  }

  // Scroll suave en enlaces de nav
  document.querySelectorAll('.nav-link, .mobile-link').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        const target = document.querySelector(href);
        if (target) {
          const offset = parseInt(getComputedStyle(document.documentElement)
            .getPropertyValue('--header-h')) || 68;
          const top = target.offsetTop - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }
    });
  });

})();


/* ════════════════════════════════════════════════════
   2. HERO — CARRUSEL (con soporte de video e imagen desde imagenes/)
   ────────────────────────────────────────────────────
   Cómo configurar cada slide en index.html:
     data-video="imagenes/mi_video.mp4"   → usa video (PREFERENCIA)
     data-img="imagenes/mi_foto.jpg"      → usa imagen estática
     data-fallback="URL"                  → imagen de respaldo (Unsplash, etc.)
   Si hay video se muestra video; si no hay video pero hay img se muestra img;
   si ninguno se usa el fallback.
════════════════════════════════════════════════════ */
(function initHeroSlider() {
  const slides    = document.querySelectorAll('.hero-slide');
  const thumbs    = document.querySelectorAll('.slide-thumb');
  const badgeText = document.getElementById('heroBadgeText');
  let current = 0;
  let timer;

  const destinations = [
    'Destino activo: Valledupar',
    'Destino activo: Cartagena',
    'Destino activo: Barranquilla',
    'Destino activo: Santa Marta',
  ];

  if (!slides.length) return;

  /** Ahorro de datos o movimiento reducido → no se cargan videos */
  const REDUCE_MEDIA =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!(navigator.connection && navigator.connection.saveData);

  /** Asigna el src real del video la primera vez que se necesita */
  function loadVideo(vid) {
    if (vid && !vid.getAttribute('src') && vid.dataset.src) {
      vid.preload = 'auto';
      vid.src = vid.dataset.src;
    }
  }

  /**
   * Inicializa el medio (video o imagen) de un slide.
   * Prioridad: video > imagen propia > fallback
   */
  function initSlideMedia(slide) {
    const videoSrc    = (slide.dataset.video || '').trim();
    const imgSrc      = (slide.dataset.img   || '').trim();
    const fallbackSrc = (slide.dataset.fallback || '').trim();

    // Limpiar contenido previo (por si se llama 2 veces)
    const existingVideo = slide.querySelector('video.slide-video');
    if (existingVideo) existingVideo.remove();

    if (videoSrc) {
      // ── VIDEO (carga diferida: solo el slide activo y el siguiente) ──
      // El poster queda de fondo: se ve al instante y sirve de respaldo.
      slide.style.backgroundImage = imgSrc ? `url('${imgSrc}')` : '';
      const isActive = slide.classList.contains('active');
      const vid = document.createElement('video');
      vid.className      = 'slide-video';
      vid.dataset.src    = videoSrc;
      vid.preload        = isActive ? 'auto' : 'none';
      vid.muted          = true;
      vid.loop           = true;
      vid.playsInline    = true;
      if (imgSrc) vid.poster = imgSrc;
      vid.setAttribute('aria-hidden', 'true');
      // Si el video falla cargar, usa imagen/fallback
      vid.addEventListener('error', () => {
        vid.remove();
        const backup = imgSrc || fallbackSrc;
        if (backup) slide.style.backgroundImage = `url('${backup}')`;
      });
      slide.prepend(vid);
      // Ahorro de datos / movimiento reducido: solo imagen
      if (REDUCE_MEDIA) { vid.removeAttribute('src'); vid.remove(); }
      else if (isActive) { loadVideo(vid); vid.play().catch(() => {}); }

    } else if (imgSrc) {
      // ── IMAGEN PROPIA ─────────────────────────────────
      slide.style.backgroundImage = `url('${imgSrc}')`;

    } else if (fallbackSrc) {
      // ── FALLBACK (Unsplash u otra URL) ────────────────
      slide.style.backgroundImage = `url('${fallbackSrc}')`;
    }
  }

  // Inicializar todos los slides al cargar
  slides.forEach(slide => initSlideMedia(slide));

  // Pasados unos segundos, precarga el video del slide siguiente
  if (!REDUCE_MEDIA && slides.length > 1) {
    setTimeout(() => loadVideo(slides[(current + 1) % slides.length].querySelector('video.slide-video')), 2500);
  }

  function goTo(index) {
    // Pausar video del slide actual
    const prevVid = slides[current].querySelector('video.slide-video');
    if (prevVid) prevVid.pause();

    slides[current].classList.remove('active');
    slides[current].setAttribute('aria-hidden', 'true');
    thumbs[current].classList.remove('active');
    thumbs[current].setAttribute('aria-selected', 'false');

    current = (index + slides.length) % slides.length;
    slides[current].classList.add('active');
    slides[current].setAttribute('aria-hidden', 'false');
    thumbs[current].classList.add('active');
    thumbs[current].setAttribute('aria-selected', 'true');

    // Reanudar/reiniciar video del slide nuevo
    const nextVid = slides[current].querySelector('video.slide-video');
    if (nextVid) {
      loadVideo(nextVid);
      nextVid.currentTime = 0;
      nextVid.play().catch(() => {});
    }
    // Precarga el siguiente para que el cambio no se vea cortado
    const upcoming = slides[(current + 1) % slides.length].querySelector('video.slide-video');
    loadVideo(upcoming);

    if (badgeText) badgeText.textContent = destinations[current];
  }

  // Autoplay — si el slide tiene video, esperar su duración (máx. 12s); si no, 5s
  function getSlideDelay() {
    const vid = slides[current].querySelector('video.slide-video');
    if (vid && vid.duration && isFinite(vid.duration)) {
      return Math.min(vid.duration * 1000, 12000);
    }
    return 5000;
  }

  function startTimer() {
    clearTimeout(timer);
    const delay = getSlideDelay();
    timer = setTimeout(() => {
      goTo(current + 1);
      startTimer();
    }, delay);
  }

  // Ajustar delay cuando el video cargue su metadata
  slides.forEach(slide => {
    const vid = slide.querySelector('video.slide-video');
    if (vid) {
      vid.addEventListener('loadedmetadata', () => {
        if (parseInt(slide.dataset.slide) === current) {
          clearTimeout(timer);
          startTimer();
        }
      });
    }
  });

  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('click', () => {
      clearTimeout(timer);
      goTo(i);
      startTimer();
    });
  });

  startTimer();

  // Swipe en móvil
  let touchStartX = 0;
  document.querySelector('.hero-section')?.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  document.querySelector('.hero-section')?.addEventListener('touchend', (e) => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      clearTimeout(timer);
      goTo(diff > 0 ? current + 1 : current - 1);
      startTimer();
    }
  }, { passive: true });

})();












/* ════════════════════════════════════════════════════
   8. FAQ ACORDEÓN — MEJORADO
════════════════════════════════════════════════════ */
(function initFAQ() {
  const faqItems = document.querySelectorAll('.faq-item');
  if (!faqItems.length) return;

  /**
   * Cierra un FAQ item con animación de colapso
   * @param {Element} item
   */
  function closeItem(item) {
    const answerId = item.getAttribute('aria-controls');
    const answer   = answerId ? document.getElementById(answerId) : null;
    item.setAttribute('aria-expanded', 'false');
    if (answer) {
      answer.style.maxHeight = answer.scrollHeight + 'px';
      requestAnimationFrame(() => {
        answer.style.transition = 'max-height 0.28s ease, opacity 0.2s ease';
        answer.style.maxHeight  = '0';
        answer.style.opacity    = '0';
        answer.style.overflow   = 'hidden';
      });
      setTimeout(() => {
        answer.hidden = true;
        answer.style.maxHeight  = '';
        answer.style.opacity    = '';
        answer.style.transition = '';
        answer.style.overflow   = '';
      }, 280);
    }
  }

  /**
   * Abre un FAQ item con animación de expansión
   * @param {Element} item
   */
  function openItem(item) {
    const answerId = item.getAttribute('aria-controls');
    const answer   = answerId ? document.getElementById(answerId) : null;
    item.setAttribute('aria-expanded', 'true');
    if (answer) {
      answer.hidden           = false;
      answer.style.overflow   = 'hidden';
      answer.style.maxHeight  = '0';
      answer.style.opacity    = '0';
      requestAnimationFrame(() => {
        answer.style.transition = 'max-height 0.3s ease, opacity 0.25s ease';
        answer.style.maxHeight  = answer.scrollHeight + 'px';
        answer.style.opacity    = '1';
      });
      setTimeout(() => {
        answer.style.maxHeight  = '';
        answer.style.overflow   = '';
        answer.style.transition = '';
      }, 300);
    }
  }

  faqItems.forEach(item => {
    function toggle() {
      const isOpen = item.getAttribute('aria-expanded') === 'true';
      // Cerrar todos los demás
      faqItems.forEach(other => { if (other !== item) closeItem(other); });
      // Toggle del actual
      if (isOpen) { closeItem(item); } else { openItem(item); }
    }

    item.addEventListener('click', toggle);
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      // Navegación con flechas
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = item.nextElementSibling?.nextElementSibling;
        if (next && next.classList.contains('faq-item')) next.focus();
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        let prev = item.previousElementSibling;
        while (prev && !prev.classList.contains('faq-item')) prev = prev.previousElementSibling;
        if (prev) prev.focus();
      }
    });
  });
})();


/* ════════════════════════════════════════════════════
   9. FORMULARIO DE CONTACTO — MEJORADO
════════════════════════════════════════════════════ */
(function initContactForm() {
  const form            = document.getElementById('contactForm');
  const btnSend         = document.getElementById('btnSend');
  const formSuccess     = document.getElementById('formSuccess');
  const formErrorGlobal = document.getElementById('formErrorGlobal');
  const charCount       = document.getElementById('charCount');
  const msgTextarea     = document.getElementById('contactMsg');

  if (!form) return;

  // ── Validación de email ──
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  // ── Configuración de campos ──
  const fieldRules = [
    {
      id:      'contactNombre',
      errorId: 'nombreError',
      validate: val => val.trim().length >= 2,
      msg:     '⚠ Ingresa tu nombre completo (mínimo 2 caracteres).',
    },
    {
      id:      'contactEmail',
      errorId: 'emailError',
      validate: val => isValidEmail(val.trim()),
      msg:     '⚠ Ingresa un correo electrónico válido (ej: tu@email.com).',
    },
    {
      id:      'contactAsunto',
      errorId: 'asuntoError',
      validate: val => val !== '',
      msg:     '⚠ Selecciona el motivo de contacto.',
    },
    {
      id:      'contactMsg',
      errorId: 'msgError',
      validate: val => val.trim().length >= 10,
      msg:     '⚠ Escribe un mensaje de al menos 10 caracteres.',
    },
  ];

  // ── Contador de caracteres para el textarea ──
  if (msgTextarea && charCount) {
    msgTextarea.addEventListener('input', () => {
      const len = msgTextarea.value.length;
      const max = parseInt(msgTextarea.getAttribute('maxlength'), 10) || 600;
      charCount.textContent = `${len} / ${max}`;
      charCount.style.color = len > max * 0.9 ? 'var(--red)' : 'var(--gray-mid)';
    });
  }

  // ── Marcar campo como válido visualmente ──
  function markValid(input) {
    input.classList.remove('error');
    input.classList.add('valid');
  }

  // ── Marcar campo con error ──
  function markError(input, errorEl, msg) {
    input.classList.remove('valid');
    input.classList.add('error');
    if (errorEl) {
      errorEl.textContent = msg;
      // Pequeño shake en el campo
      input.style.animation = 'none';
      requestAnimationFrame(() => {
        input.style.animation = 'inputShake 0.35s ease';
      });
    }
  }

  // ── Limpiar al escribir en cada campo ──
  fieldRules.forEach(rule => {
    const input   = document.getElementById(rule.id);
    const errorEl = document.getElementById(rule.errorId);
    if (!input) return;

    input.addEventListener('input', () => {
      if (rule.validate(input.value)) {
        markValid(input);
        if (errorEl) errorEl.textContent = '';
      } else {
        input.classList.remove('valid');
      }
      // Ocultar error global al empezar a corregir
      if (formErrorGlobal) formErrorGlobal.hidden = true;
    });

    // Select: validar en change
    if (input.tagName === 'SELECT') {
      input.addEventListener('change', () => {
        if (rule.validate(input.value)) {
          markValid(input);
          if (errorEl) errorEl.textContent = '';
        }
      });
    }
  });

  // ── Validación completa del formulario ──
  function validateAll() {
    let isValid = true;
    fieldRules.forEach(rule => {
      const input   = document.getElementById(rule.id);
      const errorEl = document.getElementById(rule.errorId);
      if (!input) return;

      if (rule.validate(input.value)) {
        markValid(input);
        if (errorEl) errorEl.textContent = '';
      } else {
        markError(input, errorEl, rule.msg);
        isValid = false;
      }
    });
    return isValid;
  }

  // ── Envío del formulario ──
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (formSuccess) formSuccess.hidden = true;
    if (formErrorGlobal) formErrorGlobal.hidden = true;

    if (!validateAll()) {
      // Mostrar error global y enfocar primer campo inválido
      if (formErrorGlobal) formErrorGlobal.hidden = false;
      const firstError = form.querySelector('.error');
      if (firstError) firstError.focus();
      return;
    }

    // ── Estado de carga ──
    btnSend.disabled = true;
    btnSend.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="2.5" stroke-linecap="round" aria-hidden="true"
        style="animation: spin 0.8s linear infinite; flex-shrink:0">
        <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
      </svg>
      Enviando mensaje…`;

    // Simular llamada API (reemplazar con fetch real)
    setTimeout(() => {
      form.reset();
      // Limpiar clases visuales
      fieldRules.forEach(rule => {
        const input = document.getElementById(rule.id);
        if (input) input.classList.remove('valid', 'error');
      });
      if (charCount) charCount.textContent = '0 / 600';

      btnSend.disabled = false;
      btnSend.innerHTML = `<i class="ti ti-send" aria-hidden="true"></i> Enviar mensaje <span class="btn-send-shimmer" aria-hidden="true"></span>`;
      if (formSuccess) {
        formSuccess.hidden = false;
        formSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      // Auto-ocultar después de 8s
      setTimeout(() => { if (formSuccess) formSuccess.hidden = true; }, 8000);
    }, 1800);
  });
})();


/* ════════════════════════════════════════════════════
   10. NEWSLETTER — MEJORADO
════════════════════════════════════════════════════ */
(function initNewsletter() {
  const nlForm    = document.getElementById('nlForm');
  const nlEmailEl = document.getElementById('nlEmail');
  const nlSuccess = document.getElementById('nlSuccess');
  const nlError   = document.getElementById('nlError');
  const nlBtn     = document.querySelector('#nlForm .nl-btn');
  const nlEmailErr= document.getElementById('nlEmailError');

  if (!nlForm) return;

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function showNlError(msg) {
    if (nlEmailErr) {
      nlEmailErr.textContent = msg;
    }
    if (nlError) {
      nlError.hidden = false;
    }
    nlEmailEl.classList.add('error');
    nlEmailEl.focus();
  }

  function clearNlError() {
    if (nlEmailErr) nlEmailErr.textContent = '';
    if (nlError)    nlError.hidden = true;
    nlEmailEl.classList.remove('error');
  }

  // ── Limpiar error al escribir ──
  nlEmailEl.addEventListener('input', () => {
    clearNlError();
    if (isValidEmail(nlEmailEl.value.trim())) {
      nlEmailEl.classList.add('valid');
    } else {
      nlEmailEl.classList.remove('valid');
    }
  });

  // ── Envío ──
  nlForm.addEventListener('submit', e => {
    e.preventDefault();
    const email = nlEmailEl.value.trim();

    if (!isValidEmail(email)) {
      showNlError('⚠ Ingresa un correo electrónico válido.');
      return;
    }

    clearNlError();

    // Estado de carga
    if (nlBtn) {
      nlBtn.disabled = true;
      nlBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="2.5" stroke-linecap="round" aria-hidden="true"
          style="animation: spin 0.8s linear infinite; flex-shrink:0">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        Procesando…`;
    }

    // Simular suscripción (reemplazar con fetch real)
    setTimeout(() => {
      nlForm.hidden   = true;
      if (nlSuccess) {
        nlSuccess.hidden = false;
        nlSuccess.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 900);
  });
})();




/* ════════════════════════════════════════════════════
   12. ANIMACIONES DE SCROLL (AOS MANUAL)
════════════════════════════════════════════════════ */
(function initScrollAnimations() {
  const aosElements = document.querySelectorAll('[data-aos]');
  if (!aosElements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = el.dataset.aosDelay ? parseInt(el.dataset.aosDelay) : 0;

        setTimeout(() => {
          el.classList.add('aos-animate');
        }, delay);

        observer.unobserve(el); // Solo animar una vez
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px',
  });

  aosElements.forEach(el => observer.observe(el));
})();


/* ════════════════════════════════════════════════════
   13. COUNTER ANIMADO (contadores numéricos)
════════════════════════════════════════════════════ */
(function initCounters() {
  const counters = document.querySelectorAll('[data-target]');
  if (!counters.length) return;

  function animateCounter(el) {
    const target = parseInt(el.dataset.target);
    const suffix = el.dataset.suffix || '';
    const duration = 2000;
    const steps    = 60;
    const stepTime  = duration / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += target / steps;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }

      // Formatear según el sufijo
      let display;
      if (suffix === 'k+') {
        display = (current / 1000).toFixed(0) + 'k+';
      } else if (suffix === 'k') {
        display = (current / 1000).toFixed(0) + 'k';
      } else {
        display = Math.round(current) + suffix;
      }
      el.textContent = display;
    }, stepTime);
  }

  // Observar contadores para animarlos al entrar al viewport
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  counters.forEach(counter => observer.observe(counter));
})();


/* ════════════════════════════════════════════════════
   14. SMOOTH SCROLL GENERAL
════════════════════════════════════════════════════ */
(function initSmoothScroll() {
  // Todos los href internos
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const offset = 68;
        window.scrollTo({ top: target.offsetTop - offset, behavior: 'smooth' });
      }
    });
  });
})();


/* ════════════════════════════════════════════════════
   15. BOTÓN VER TODOS LOS PLANES
════════════════════════════════════════════════════ */
(function initVerTodos() {
  const btn = document.querySelector('.section-cta .btn-primary');
  if (!btn) return;

  btn.addEventListener('click', () => {
    // Scroll a la sección de información
    const infoSection = document.getElementById('informacion');
    if (infoSection) {
      const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80;
      window.scrollTo({ top: infoSection.offsetTop - offset, behavior: 'smooth' });
    }
  });
})();


/* ════════════════════════════════════════════════════
   16. FOOTER BACK TO TOP (footer-wa-btn scroll behavior)
════════════════════════════════════════════════════ */
(function initFooter() {
  // Año dinámico en footer si existiera un elemento
  const yearEl = document.querySelector('.footer-copy');
  if (yearEl) {
    const currentYear = new Date().getFullYear();
    yearEl.textContent = yearEl.textContent.replace('2025', currentYear);
  }
})();


/* ════════════════════════════════════════════════════
   INIT — DOMContentLoaded guard
════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  console.log('%cCPC Turismo ✈ Sitio listo!', 'color: #0C3B6E; font-weight: bold; font-size: 14px;');
});

/* initIpcMedia eliminada: las imágenes ahora usan <img> directo en el HTML */

/* ════════════════════════════════════════════════════
   SECCIÓN INFORMACIÓN — Modal de cards
════════════════════════════════════════════════════ */
(function initInfoModal() {

  const infoData = {
    historia: {
      tag: 'Historia',
      title: 'Nuestra Historia',
      imgClass: 'img--blue',
      img: 'imagenes/historia.webp',
      desc: 'CPC Turismo nació en 2005 con la misión de acercar a las personas a la riqueza natural, cultural y turística de Colombia. Lo que comenzó con pequeñas excursiones por los paisajes andinos se ha transformado, a lo largo de los años, en una agencia reconocida por brindar experiencias seguras, educativas y memorables para estudiantes, familias y grupos de viajeros. Durante estos 20 años de trayectoria, hemos acompañado a miles de personas en el descubrimiento de los destinos más emblemáticos del país, promoviendo el turismo responsable y fortaleciendo el amor por nuestra cultura. Cada viaje realizado ha contribuido a construir la historia de CPC Turismo, una historia basada en la confianza, la calidad y el compromiso de crear experiencias inolvidables.',
      facts: [
        { icon: 'ti-calendar', label: '20 años', sub: 'De experiencia' },
        { icon: 'ti-map-pin', label: '48 destinos', sub: 'Por Colombia' },
        { icon: 'ti-users', label: '+12.000', sub: 'Viajeros felices' },
        { icon: 'ti-award', label: 'RNT certificado', sub: 'MinComercio' },
      ]
    },
    mision: {
      tag: 'Misión',
      title: 'Nuestra Misión',
      imgClass: 'img--yellow',
      img: 'imagenes/mision.webp',
      desc: 'Nuestra misión es convertir cada viaje en una experiencia única e inolvidable que inspire, eduque y conecte a las personas con la riqueza natural y cultural de Colombia. Creemos en el turismo responsable como una herramienta de desarrollo social, capaz de fortalecer comunidades, promover la conservación de los ecosistemas y generar experiencias significativas que perduren en el tiempo. Por ello, trabajamos con compromiso y pasión para diseñar planes turísticos seguros, innovadores y de alta calidad, superando las expectativas de nuestros viajeros y contribuyendo al crecimiento sostenible de cada destino que visitamos.',
      facts: [
        { icon: 'ti-leaf', label: 'Turismo sostenible', sub: 'Compromisos verdes' },
        { icon: 'ti-heart', label: 'Atención 24/7', sub: 'Siempre contigo' },
        { icon: 'ti-star', label: '4.9/5 estrellas', sub: 'Google Reviews' },
        { icon: 'ti-shield-check', label: 'Seguro incluido', sub: 'En todos los planes' },
      ]
    },
    equipo: {
      tag: 'Equipo',
      title: 'Nuestro Equipo',
      imgClass: 'img--red',
      img: 'imagenes/equipo.webp',
      desc: 'Nuestro equipo está conformado por profesionales apasionados por el turismo y comprometidos con brindar experiencias de viaje excepcionales. Contamos con guías certificados, expertos en logística turística y especialistas en la planificación de recorridos, quienes trabajan de manera coordinada para garantizar la seguridad, comodidad y satisfacción de cada viajero. La experiencia de nuestro equipo va más allá de la organización de viajes: cada uno de nuestros colaboradores ha explorado personalmente los destinos que ofrecemos, permitiéndonos recomendar con confianza los mejores atractivos, rutas y experiencias que Colombia tiene para ofrecer.',
      facts: [
        { icon: 'ti-certificate', label: 'Guías certificados', sub: 'SENA y universidades' },
        { icon: 'ti-building', label: '280+ colegios', sub: 'Aliados educativos' },
        { icon: 'ti-language', label: 'Bilingüe', sub: 'Español e inglés' },
        { icon: 'ti-headset', label: 'Soporte total', sub: 'Antes y durante el viaje' },
      ]
    },
    valores: {
      tag: 'Valores',
      title: 'Nuestros Valores',
      imgClass: 'img--blue',
      img: 'imagenes/valores.webp',
      desc: 'Nuestros valores son la base de cada experiencia que ofrecemos y la guía de todas nuestras decisiones. Nos caracterizamos por actuar con responsabilidad hacia nuestros viajeros, garantizando seguridad, confianza y acompañamiento en cada etapa del recorrido. Promovemos un profundo respeto por la naturaleza y las comunidades locales, fomentando un turismo sostenible que contribuya al bienestar de los destinos que visitamos. Creemos en la autenticidad, creando experiencias genuinas que permitan a cada viajero conectar con la cultura, las tradiciones y la esencia de cada lugar.',
      facts: [
        { icon: 'ti-heart', label: 'Responsabilidad', sub: 'Con el viajero' },
        { icon: 'ti-leaf', label: 'Respeto', sub: 'Por la naturaleza' },
        { icon: 'ti-star', label: 'Autenticidad', sub: 'En cada experiencia' },
        { icon: 'ti-eye', label: 'Transparencia', sub: 'En precios y procesos' },
      ]
    },
    alianzas: {
      tag: 'Alianzas',
      title: 'Nuestras Alianzas',
      imgClass: 'img--yellow',
      img: 'imagenes/alianza.webp',
      desc: 'A lo largo de nuestra trayectoria, hemos consolidado una amplia red de colaboración integrada por más de 280 instituciones educativas, hoteles certificados, operadores turísticos y comunidades locales en diferentes regiones del país. Gracias a estas alianzas, podemos ofrecer experiencias seguras, auténticas y de alta calidad, garantizando a nuestros viajeros acceso a los mejores destinos, servicios confiables y tarifas competitivas. Además, este trabajo conjunto contribuye al desarrollo de las comunidades locales y promueve un turismo sostenible que beneficia tanto a los visitantes como a los territorios que nos reciben.',
      facts: [
        { icon: 'ti-building', label: '280+ colegios', sub: 'Aliados educativos' },
        { icon: 'ti-home', label: 'Hoteles 3-5★', sub: 'Alojamientos certificados' },
        { icon: 'ti-users', label: 'Comunidades', sub: 'Locales activas' },
        { icon: 'ti-truck', label: 'Transporte', sub: 'Flota propia y aliada' },
      ]
    },
    sostenibilidad: {
      tag: 'Sostenibilidad',
      title: 'Turismo Sostenible',
      imgClass: 'img--red',
      img: 'imagenes/sostenible.webp',
      desc: 'Cada excursión que organizamos incluye prácticas de turismo responsable: reducción de huella de carbono, apoyo a economías locales, cero residuos en parques naturales y educación ambiental para los viajeros. Creemos que el turismo puede ser una fuerza positiva para los ecosistemas colombianos.',
      facts: [
        { icon: 'ti-leaf', label: 'Cero residuos', sub: 'En parques naturales' },
        { icon: 'ti-solar-panel', label: 'Carbono neutro', sub: 'Meta 2030' },
        { icon: 'ti-school', label: 'Edu ambiental', sub: 'En cada excursión' },
        { icon: 'ti-coin', label: 'Economía local', sub: 'Comunidades beneficiadas' },
      ]
    }
  };

  const overlay = document.getElementById('infoModal');
  if (!overlay) return;

  const closeBtn = document.getElementById('infoModalClose');
  const ctaBtn   = document.getElementById('infoModalCta');

  function openModal(key) {
    const data = infoData[key];
    if (!data) return;

    // Populate text
    document.getElementById('infoModalTag').textContent   = data.tag;
    document.getElementById('infoModalTitle').textContent = data.title;
    document.getElementById('infoModalDesc').textContent  = data.desc;

    const imgEl = document.getElementById('infoModalImg');
    imgEl.className = 'info-modal-img ' + data.imgClass;

    // Eliminar video previo si existe
    imgEl.querySelector('video.modal-info-video')?.remove();

    const videoSrc = (data.video || '').trim();
    const imgSrc   = (data.img   || '').trim();

    if (videoSrc) {
      // ── VIDEO en modal ─────────────────────────────
      imgEl.style.backgroundImage = '';
      const vid = document.createElement('video');
      vid.className   = 'modal-info-video';
      vid.src         = videoSrc;
      vid.autoplay    = true;
      vid.muted       = true;
      vid.loop        = true;
      vid.playsInline = true;
      vid.setAttribute('aria-hidden', 'true');
      vid.addEventListener('error', () => {
        vid.remove();
        imgEl.style.backgroundImage = `url('${imgSrc}')`;
        imgEl.textContent = '';
      });
      imgEl.innerHTML = '';
      imgEl.prepend(vid);
      vid.play().catch(() => {});
    } else {
      // ── IMAGEN (propia o fallback) en modal ────────
      imgEl.style.backgroundImage = `url('${imgSrc}')`;
      imgEl.textContent = '';
    }

    const factsEl = document.getElementById('infoModalFacts');
    factsEl.innerHTML = data.facts.map(f => `
      <div class="info-fact">
        <div class="info-fact-icon"><i class="ti ${f.icon}" aria-hidden="true"></i></div>
        <div class="info-fact-text">
          <strong>${f.label}</strong>
          <span>${f.sub}</span>
        </div>
      </div>
    `).join('');

    // Show
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
    });
  }

  function closeModal() {
    overlay.style.opacity = '0';
    // Pausar video del modal al cerrar
    const modalVid = overlay.querySelector('video.modal-info-video');
    if (modalVid) modalVid.pause();
    setTimeout(() => {
      overlay.hidden = true;
      document.body.style.overflow = '';
    }, 350);
  }

  // Attach to info cards
  document.querySelectorAll('.info-photo-card').forEach(card => {
    const key = card.dataset.info;
    card.addEventListener('click', () => openModal(key));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(key); }
    });

    // Also wire the button inside
    const btn = card.querySelector('.ipc-btn');
    if (btn) {
      btn.addEventListener('click', e => { e.stopPropagation(); openModal(key); });
    }
  });

  closeBtn.addEventListener('click', closeModal);
  ctaBtn.addEventListener('click', () => {
    closeModal();
    setTimeout(() => {
      document.getElementById('contacto')?.scrollIntoView({ behavior: 'smooth' });
    }, 400);
  });
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !overlay.hidden) closeModal();
  });

})();


/* ════════════════════════════════════════════════════
   18. CARRUSEL DE INFORMACIÓN (MEJORADO CON DRAG & DROP)
════════════════════════════════════════════════════ */
(function initInfoCarousel() {
  const track    = document.getElementById('infoCarouselTrack');
  const viewport = document.getElementById('infoCarouselViewport');
  const btnPrev  = document.getElementById('infoCarouselPrev');
  const btnNext  = document.getElementById('infoCarouselNext');
  const dotsWrap = document.getElementById('infoCarouselDots');

  if (!track || !btnPrev || !btnNext) return;

  const cards = track.querySelectorAll('.info-photo-card');
  const total = cards.length;
  let current = 0;
  let visibleCount = getVisibleCount();
  let maxIndex = Math.max(0, total - visibleCount);

  // Variables para drag
  let isDragging = false;
  let startX = 0;
  let startTranslate = 0;
  let currentTranslate = 0;
  let prevTranslate = 0;
  let velocity = 0;
  let lastTime = 0;
  let lastX = 0;

  /** Cuántas tarjetas caben según el ancho de pantalla */
  function getVisibleCount() {
    if (window.innerWidth <= 600) return 1;
    if (window.innerWidth <= 900) return 2;
    return 3;
  }

  /** Genera los dots de paginación */
  function buildDots() {
    dotsWrap.innerHTML = '';
    const pages = Math.ceil(total / visibleCount);
    for (let i = 0; i < pages; i++) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'info-carousel-dot' + (i === 0 ? ' active' : '');
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Página ${i + 1} de ${pages}`);
      dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      dot.addEventListener('click', () => goTo(i * visibleCount));
      dotsWrap.appendChild(dot);
    }
  }

  /** Actualiza los dots activos */
  function updateDots() {
    const dots = dotsWrap.querySelectorAll('.info-carousel-dot');
    const activePage = Math.round(current / visibleCount);
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === activePage);
      dot.setAttribute('aria-selected', i === activePage ? 'true' : 'false');
    });
  }

  /** Calcula el offset en píxeles para una posición */
  function calculateOffset(index) {
    const gap = 32; // 2rem en px
    const cardW = (viewport.offsetWidth - gap * (visibleCount - 1)) / visibleCount;
    return index * (cardW + gap);
  }

  /** Navega a un índice específico */
  function goTo(index) {
    current = Math.max(0, Math.min(index, maxIndex));
    const offset = calculateOffset(current);
    track.style.transform = `translateX(-${offset}px)`;

    btnPrev.disabled = current === 0;
    btnNext.disabled = current >= maxIndex;

    updateDots();
  }

  /** Maneja el inicio del drag */
  function handleDragStart(e) {
    isDragging = true;
    startX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
    lastX = startX;
    lastTime = Date.now();
    startTranslate = calculateOffset(current);
    viewport.classList.add('dragging');
  }

  /** Maneja el movimiento durante el drag */
  function handleDragMove(e) {
    if (!isDragging) return;

    const currentX = e.type.includes('touch') ? e.touches[0].clientX : e.clientX;
    const diff = currentX - startX;
    const offset = startTranslate - diff;

    // Velocidad y tiempo para momentum
    const now = Date.now();
    const timeDiff = Math.max(now - lastTime, 1);
    velocity = (lastX - currentX) / timeDiff;
    lastX = currentX;
    lastTime = now;

    track.style.transform = `translateX(-${Math.max(0, Math.min(offset, calculateOffset(maxIndex)))}px)`;
    track.style.transition = 'none';
  }

  /** Maneja el final del drag */
  function handleDragEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    viewport.classList.remove('dragging');
    track.style.transition = '';   // antes quedaba en "none" y los botones dejaban de animar

    const diff = (e.type.includes('touch') ? e.changedTouches[0].clientX : e.clientX) - startX;
    const threshold = 50;
    const gap = 32;
    const cardW = (viewport.offsetWidth - gap * (visibleCount - 1)) / visibleCount;

    let newIndex = current;

    // Si se arrastró lo suficiente O hay suficiente momentum
    if (Math.abs(diff) > threshold || Math.abs(velocity) > 0.5) {
      if (diff > 0) {
        newIndex = Math.max(0, current - visibleCount);
      } else {
        newIndex = Math.min(maxIndex, current + visibleCount);
      }
    }

    goTo(newIndex);
  }

  /** Recalcula todo al cambiar tamaño de ventana */
  function onResize() {
    const newVisible = getVisibleCount();
    if (newVisible !== visibleCount) {
      visibleCount = newVisible;
      maxIndex = Math.max(0, total - visibleCount);
      current = Math.min(current, maxIndex);
      buildDots();
    }
    goTo(current);
  }

  // Inicializar
  buildDots();
  goTo(0);

  // Event listeners para botones
  btnPrev.addEventListener('click', () => goTo(current - visibleCount));
  btnNext.addEventListener('click', () => goTo(current + visibleCount));

  // Event listeners para drag con mouse
  viewport.addEventListener('mousedown', handleDragStart);
  document.addEventListener('mousemove', handleDragMove);
  document.addEventListener('mouseup', handleDragEnd);

  // Event listeners para touch (móvil)
  viewport.addEventListener('touchstart', handleDragStart, { passive: true });
  viewport.addEventListener('touchmove', handleDragMove, { passive: true });
  viewport.addEventListener('touchend', handleDragEnd, { passive: true });

  // Evita el arrastre nativo de imágenes (dejaba el carrusel "pegado")
  viewport.addEventListener('dragstart', (e) => e.preventDefault());

  // Teclado: flechas izquierda/derecha cuando el carrusel tiene foco
  viewport.setAttribute('tabindex', '0');
  viewport.setAttribute('role', 'region');
  viewport.setAttribute('aria-roledescription', 'carrusel');
  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(current + visibleCount); }
    if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(current - visibleCount); }
  });

  // Prevent text selection while dragging
  viewport.addEventListener('selectstart', (e) => {
    if (isDragging) e.preventDefault();
  });

  window.addEventListener('resize', debounce(onResize, 150));

})();

/* ════════════════════════════════════════════════════
   17. BOTONES FALTANTES — Agendar asesoría, Iniciar sesión, Registrarse
════════════════════════════════════════════════════ */
(function initMissingButtons() {
        setTimeout(() => {
          const msgArea = document.getElementById('contactMsg');
          if (msgArea) {
            msgArea.value = 'Hola, quiero agendar una asesoría para planificar la excursión de Prom 11 de mi institución educativa. Por favor contáctenme. Gracias.';
            msgArea.focus();
          }
        }, 700);
      }
);

  // Botones "Iniciar sesión" (header desktop + mobile)
  document.querySelectorAll('.btn-ghost, .btn-ghost-lg').forEach(btn => {
    btn.addEventListener('click', () => {
      window.location.href = 'login.html';
    });
  });

  // Botones "Registrarse" (header desktop + mobile)
  document.querySelectorAll('.btn-cta, .btn-cta-lg').forEach(btn => {
    // Solo los del header (no otros .btn-cta del sitio)
    if (btn.closest('.header-actions, .mobile-actions')) {
      btn.addEventListener('click', () => {
        window.location.href = 'registro.html';
      });
    }
  });

  // Toast de notificación simple
  function showToast(msg) {
    // Evitar múltiples toasts
    const existing = document.getElementById('cpc-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'cpc-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = msg;
    toast.style.cssText = `
      position: fixed;
      bottom: 90px;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: #0C1E3E;
      color: #fff;
      padding: 12px 24px;
      border-radius: 50px;
      font-size: 0.85rem;
      font-family: inherit;
      box-shadow: 0 8px 30px rgba(0,0,0,0.25);
      z-index: 9999;
      opacity: 0;
      transition: opacity 0.3s ease, transform 0.3s ease;
      white-space: nowrap;
      border-left: 4px solid #F5A623;
    `;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(-50%) translateY(0)';
    });

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(20px)';
      setTimeout(() => toast.remove(), 350);
    }, 3500);
  };

/* ══════════════════════════════════════════════════
   BICILOGÍSTICA — LÓGICA COMPLETA
══════════════════════════════════════════════════ */

(function () {

  /* ── COORDENADAS SVG MINI MAPA ── */
  const CITY_COORDS = {
    bogota:        { cx: 108, cy: 148 },
    medellin:      { cx: 90,  cy: 120 },
    cali:          { cx: 78,  cy: 170 },
    cartagena:     { cx: 85,  cy: 55  },
    barranquilla:  { cx: 95,  cy: 45  },
    bucaramanga:   { cx: 142, cy: 108 },
    pereira:       { cx: 82,  cy: 135 },
    manizales:     { cx: 86,  cy: 130 },
    cucuta:        { cx: 155, cy: 98  },
    ibague:        { cx: 100, cy: 152 },
    villavicencio: { cx: 135, cy: 148 },
    pasto:         { cx: 72,  cy: 208 },
    santamarta:    { cx: 108, cy: 40  },
    monteria:      { cx: 80,  cy: 80  },
  };

  /* ── DATOS DEMO SEGUIMIENTO ── */
  const TRACK_DATA = {
    'BCI-2025-4892': {
      status: 'transit',
      statusLabel: 'En tránsito',
      origen: 'Bogotá', destino: 'Medellín',
      driver: 'Carlos Mendoza', vehicle: 'Camión GPS-447',
      eta: 'Hoy 18:30', bikes: '2 bicicletas',
      timeline: [
        { label: 'Solicitud recibida',  time: 'Jun 3 · 08:00', state: 'done' },
        { label: 'Embalaje completado', time: 'Jun 3 · 10:15', state: 'done' },
        { label: 'En camino',           time: 'Jun 3 · 11:40', state: 'current' },
        { label: 'Entrega estimada',    time: 'Jun 3 · 18:30', state: 'pending' },
      ]
    },
    'BCI-2025-3710': {
      status: 'delivered',
      statusLabel: 'Entregado',
      origen: 'Cali', destino: 'Bogotá',
      driver: 'Luis Pedraza', vehicle: 'Camión GPS-221',
      eta: 'Entregado Jun 2 · 14:20', bikes: '1 bicicleta',
      timeline: [
        { label: 'Solicitud recibida',  time: 'Jun 1 · 09:00', state: 'done' },
        { label: 'Embalaje completado', time: 'Jun 1 · 11:30', state: 'done' },
        { label: 'En camino',           time: 'Jun 1 · 13:00', state: 'done' },
        { label: 'Entregado',           time: 'Jun 2 · 14:20', state: 'done' },
      ]
    },
    'BCI-2025-5531': {
      status: 'pickup',
      statusLabel: 'Recogida programada',
      origen: 'Barranquilla', destino: 'Cartagena',
      driver: 'Andrés Torres', vehicle: 'Camión GPS-389',
      eta: 'Mañana 09:00 – 11:00', bikes: '3 bicicletas',
      timeline: [
        { label: 'Solicitud recibida',  time: 'Jun 3 · 16:00', state: 'done' },
        { label: 'Recogida programada', time: 'Jun 4 · 09:00', state: 'current' },
        { label: 'En camino',           time: 'Pendiente', state: 'pending' },
        { label: 'Entrega estimada',    time: 'Jun 4 · 15:00', state: 'pending' },
      ]
    }
  };

  /* ════════════════
     TABS BICILOGÍSTICA
  ════════════════ */
  const biciTabBtns  = document.querySelectorAll('.bici-tab-btn');
  const biciTabPanels = document.querySelectorAll('.bici-tab-panel');

  biciTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.btab;
      biciTabBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      biciTabPanels.forEach(p => { p.classList.remove('active'); p.hidden = true; });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const panel = document.getElementById('btab-' + target);
      if (panel) { panel.classList.add('active'); panel.hidden = false; }
    });
  });

  /* ════════════════
     COTIZACIÓN — CALCULAR
  ════════════════ */
  const btnCalc = document.getElementById('btnBiciCalc');
  if (btnCalc) {
    btnCalc.addEventListener('click', calcularBici);
  }

  function parseCity(val) {
    if (!val) return null;
    const parts = val.split('|');
    return { name: parts[0], dist: parseInt(parts[1]) || 0, lat: parseFloat(parts[2]), lng: parseFloat(parts[3]) };
  }

  function calcularBici() {
    const origenVal  = document.getElementById('biciOrigen')?.value;
    const destinoVal = document.getElementById('biciDestino')?.value;
    const cantidad   = parseInt(document.getElementById('biciCantidad')?.value) || 1;
    const tipo       = document.getElementById('biciTipo')?.value || 'estandar';

    if (!origenVal || !destinoVal) {
      alert('Por favor selecciona ciudad de origen y destino.'); return;
    }
    if (origenVal === destinoVal) {
      alert('El origen y el destino deben ser ciudades diferentes.'); return;
    }

    const origen  = parseCity(origenVal);
    const destino = parseCity(destinoVal);

    // Calcular distancia aproximada usando diferencia de coordenadas (simplificado)
    const latDiff = Math.abs(origen.lat - destino.lat);
    const lngDiff = Math.abs(origen.lng - destino.lng);
    const distKm  = Math.round(Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111);

    const tiempo = Math.round(distKm / 60 * 10) / 10;

    // Tarifa base
    const BASE_KM   = 195;  // COP por km
    const EMB       = 25000; // embalaje por bici
    const SEG_RATE  = 0.008; // seguro sobre valor estimado
    const BICI_VAL  = 800000;

    let multiplicador = 1;
    if (tipo === 'expreso') multiplicador = 1.3;
    if (tipo === 'premium') multiplicador = 1.6;

    const costoKm  = Math.round(distKm * BASE_KM * multiplicador);
    const costoEmb = EMB * cantidad;
    const costoSeg = Math.round(BICI_VAL * SEG_RATE * cantidad);
    const total    = (costoKm + costoEmb + costoSeg) * cantidad;

    const fmt = n => '$' + n.toLocaleString('es-CO');
    const mods = { estandar: 'Estándar', expreso: 'Expreso', premium: 'Premium' };

    document.getElementById('biciResultRuta').textContent  = origen.name + ' → ' + destino.name;
    document.getElementById('biciResultDist').textContent  = distKm + ' km';
    document.getElementById('biciResultTime').textContent  = tiempo + ' horas';
    document.getElementById('biciResultQty').textContent   = cantidad + (cantidad === 1 ? ' unidad' : ' unidades');
    document.getElementById('biciResultMod').textContent   = mods[tipo];
    document.getElementById('biciResultPrice').textContent = fmt(total);
    document.getElementById('brKm').textContent  = fmt(costoKm);
    document.getElementById('brEmb').textContent = fmt(costoEmb);
    document.getElementById('brSeg').textContent = fmt(costoSeg);

    const breakdown = document.getElementById('biciResultBreakdown');
    if (breakdown) breakdown.hidden = false;

    // Actualizar mini mapa
    actualizarMiniMapa(origen.name.toLowerCase().replace(/\s/g,'').replace('é','e').replace('ú','u').replace('á','a').replace('ó','o'),
                       destino.name.toLowerCase().replace(/\s/g,'').replace('é','e').replace('ú','u').replace('á','a').replace('ó','o'));
  }

  function actualizarMiniMapa(origenKey, destinoKey) {
    const origCoords = CITY_COORDS[origenKey];
    const destCoords = CITY_COORDS[destinoKey];
    const routeLine  = document.getElementById('biciRouteLine');
    const origMarker = document.getElementById('biciOriginMarker');
    const destMarker = document.getElementById('biciDestMarker');

    // Limpiar clases
    document.querySelectorAll('.bici-city-dot').forEach(d => {
      d.classList.remove('active-origin', 'active-dest');
      d.setAttribute('r', d.dataset.city === 'bogota' ? '4' : '3');
    });

    if (origCoords && destCoords && routeLine) {
      routeLine.setAttribute('x1', origCoords.cx);
      routeLine.setAttribute('y1', origCoords.cy);
      routeLine.setAttribute('x2', destCoords.cx);
      routeLine.setAttribute('y2', destCoords.cy);
      routeLine.setAttribute('stroke', 'rgba(56,178,172,0.7)');

      origMarker.setAttribute('cx', origCoords.cx);
      origMarker.setAttribute('cy', origCoords.cy);
      origMarker.setAttribute('r',  '6');

      destMarker.setAttribute('cx', destCoords.cx);
      destMarker.setAttribute('cy', destCoords.cy);
      destMarker.setAttribute('r',  '6');
    }

    // Activar puntos
    document.querySelectorAll('.bici-city-dot').forEach(d => {
      if (d.dataset.city === origenKey) { d.classList.add('active-origin'); d.setAttribute('r','5'); }
      if (d.dataset.city === destinoKey){ d.classList.add('active-dest');   d.setAttribute('r','5'); }
    });
  }

  /* Botón solicitar desde cotización → cambiar a tab solicitar */
  const btnSolicitar = document.getElementById('btnBiciSolicitar');
  if (btnSolicitar) {
    btnSolicitar.addEventListener('click', () => {
      const tabBtn = document.querySelector('[data-btab="solicitar"]');
      if (tabBtn) tabBtn.click();
    });
  }

  /* ════════════════
     FORMULARIO SOLICITUD
  ════════════════ */
  const biciForm = document.getElementById('biciSolicitudForm');
  if (biciForm) {
    biciForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = 'BCI-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
      document.getElementById('biciTrackCode').textContent = code;
      const successEl = document.getElementById('biciFormSuccess');
      if (successEl) { successEl.hidden = false; }
      biciForm.reset();
    });
  }

  /* ════════════════
     SEGUIMIENTO
  ════════════════ */
  const btnTrack = document.getElementById('btnBiciTrack');
  if (btnTrack) {
    btnTrack.addEventListener('click', consultarSeguimiento);
  }
  const trackInput = document.getElementById('biciTrackInput');
  if (trackInput) {
    trackInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') consultarSeguimiento(); });
  }

  // Botones demo
  document.querySelectorAll('.bici-demo-code').forEach(btn => {
    btn.addEventListener('click', () => {
      const code = btn.dataset.code;
      if (trackInput) trackInput.value = code;
      consultarSeguimiento();
    });
  });

  function consultarSeguimiento() {
    const code = (document.getElementById('biciTrackInput')?.value || '').trim().toUpperCase();
    const result = document.getElementById('biciTrackResult');
    if (!result) return;

    const data = TRACK_DATA[code];
    if (!data) {
      result.hidden = true;
      alert('Código no encontrado. Prueba con los códigos de demostración.');
      return;
    }

    document.getElementById('biciTrackCodeDisplay').textContent = code;

    const badge = document.getElementById('biciTrackBadge');
    badge.textContent = data.statusLabel;
    badge.className = 'bici-track-status-badge status--' + data.status;

    document.getElementById('biciTrackOrigen').textContent  = data.origen;
    document.getElementById('biciTrackDestino').textContent = data.destino;
    document.getElementById('biciTrackDriver').textContent  = data.driver;
    document.getElementById('biciTrackVehicle').textContent = data.vehicle;
    document.getElementById('biciTrackETA').textContent     = data.eta;
    document.getElementById('biciTrackBikes').textContent   = data.bikes;

    // Timeline
    const tl = document.getElementById('biciTimeline');
    if (tl) {
      tl.innerHTML = data.timeline.map(item => `
        <div class="bici-tl-item ${item.state}">
          <div class="bici-tl-dot ${item.state}">
            ${item.state === 'done' ? '<i class="ti ti-check"></i>' :
              item.state === 'current' ? '<i class="ti ti-loader"></i>' :
              '<i class="ti ti-clock"></i>'}
          </div>
          <div class="bici-tl-content">
            <div class="bici-tl-title">${item.label}</div>
            <div class="bici-tl-time">${item.time}</div>
          </div>
        </div>
      `).join('');
    }

    result.hidden = false;
  }

  /* ════════════════
     FILTROS MAPA RUTAS
  ════════════════ */
  document.querySelectorAll('.bici-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.bici-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.routeFilter;
      document.querySelectorAll('.bici-route-svg').forEach(line => {
        if (filter === 'all') {
          line.classList.add('active-route');
        } else {
          if (line.dataset.region === filter) line.classList.add('active-route');
          else line.classList.remove('active-route');
        }
      });
    });
  });

})();
/* ════════════════════════════════════════════════════
   LEO — Mascota Asistente Virtual CPC Turismo
   Pegar al FINAL de script.js
════════════════════════════════════════════════════ */




(function initLeoAsistente() {

  /* ─ Elementos ─────────────────────────────────────── */
  const figure      = document.getElementById('leoFigure');
  const figureInner = document.getElementById('leoFigureInner');
  const panel       = document.getElementById('leoPanel');
  const cerrar      = document.getElementById('leoCerrar');
  const burbuja     = document.getElementById('leoBurbuja');
  const body        = document.getElementById('leoBody');
  const input       = document.getElementById('leoInput');
  const sendBtn     = document.getElementById('leoSend');
  const badge       = document.getElementById('leoBadge');
  const pulse       = document.getElementById('leoPulse');
  const avatarMini  = document.getElementById('leoAvatarMini');
  const chips       = document.querySelectorAll('.leo-chip');

  if (!figure || !panel) return;

  /* ─ Estado ─────────────────────────────────────────── */
  let panelAbierto   = false;
  let burbujaVista   = false;
  let atencionTimer  = null;
  let primerMensaje  = true;
  let defaultIdx     = 0;

  /* ─ Respuestas ─────────────────────────────────────── */
  const respuestas = [
    {
      keywords: ['hola', 'buenas', 'hey', 'saludos', 'buenos dias', 'buenas tardes', 'buenas noches'],
      respuesta: '¡Hola! 👋 Bienvenido a <strong>CPC Turismo</strong>. Soy Leo, tu guía de viajes. Llevamos más de 15 años ayudando a colombianos a explorar su país. ¿A dónde sueñas viajar?',
    },
    {
      keywords: ['san andres', 'san andrés', 'isla', 'caribe', 'playa', 'mar'],
      respuesta: '¡Excelente elección! 🏖️ San Andrés es nuestro destino estrella. El plan <strong>"Paraíso Caribeño 5D"</strong> incluye tiquetes, hotel 4★, tour en lancha y guía especializado. Desde <strong>$1.850.000/persona</strong>. ¿Te gustaría reservar?',
      card: { emoji: '🏖️', nombre: 'San Andrés 5D', precio: 'Desde $1.850.000' },
    },
    {
      keywords: ['amazonas', 'leticia', 'selva', 'amazonia', 'amazon'],
      respuesta: '¡La Amazonia te espera! 🌿 El plan <strong>"Selva Amazónica 7D"</strong>: eco-lodge, río Amazonas, comunidades indígenas y avistamiento de fauna única. Desde <strong>$2.200.000/persona</strong>.',
      card: { emoji: '🌿', nombre: 'Amazonas 7D', precio: 'Desde $2.200.000' },
    },
    {
      keywords: ['cartagena', 'amurallada', 'historica', 'histórica', 'rosario'],
      respuesta: '¡Cartagena siempre enamora! 🏰 Planes con hotel boutique en el centro histórico, tour nocturno y noche en Islas del Rosario. Desde <strong>$1.650.000/persona</strong>.',
      card: { emoji: '🏰', nombre: 'Cartagena 5D', precio: 'Desde $1.650.000' },
    },
    {
      keywords: ['prom 11', 'prom11', 'prom', 'grado', 'estudiante', 'colegio', 'promocion', 'promoción', 'once'],
      respuesta: '¡Para Prom 11 somos los mejores! 🎓 Trabajamos con más de 200 instituciones. Tenemos <strong>Plan Padrino</strong> (pago en cuotas), coordinador exclusivo para el grupo, y destinos como San Andrés o Cartagena. ¿Cuántos estudiantes son aproximadamente?',
    },
    {
      keywords: ['precio', 'costo', 'vale', 'cuanto', 'cuánto', 'valor', 'economico', 'económico', 'barato', 'cuotas'],
      respuesta: '💰 Nuestros planes van desde <strong>$750.000</strong> (aventura 2 días) hasta <strong>$2.500.000</strong> (destinos premium). Todos incluyen seguro de viajero.<br>Para Prom 11 tenemos <strong>Plan Padrino</strong> con cuotas desde $120.000/mes. ¿Cuál es tu presupuesto?',
    },
    {
      keywords: ['contacto', 'whatsapp', 'telefono', 'teléfono', 'correo', 'email', 'llamar', 'hablar'],
      respuesta: '¡Claro! Contáctanos por:<br>📱 <strong>WhatsApp:</strong> +57 300 000 0000<br>📧 <strong>Email:</strong> info@cpcturismo.com<br>📝 O usa el <a href="#contacto">formulario de contacto</a> en nuestra página.',
    },
    {
      keywords: ['plan', 'planes', 'destino', 'destinos', 'viaje', 'viajar', 'opciones', 'donde', 'dónde'],
      respuesta: '¡Tenemos destinos increíbles en toda Colombia! 🗺️<br><br>🏖️ San Andrés &nbsp;·&nbsp; 🌿 Amazonas &nbsp;·&nbsp; 🏰 Cartagena<br>🌊 Pacífico &nbsp;·&nbsp; 🏕️ Llanos &nbsp;·&nbsp; 🌊 San Gil<br><br>¿Alguno te llama la atención? ¿O prefieres que te recomiende según tu presupuesto?',
    },
    {
      keywords: ['santa marta', 'sierra nevada', 'ciudad perdida', 'tayrona'],
      respuesta: '🏔️ ¡Santa Marta es mágica! Paquetes que incluyen Tayrona y opcionalmente la Ciudad Perdida. Desde <strong>$1.400.000/persona</strong>. ¿Buscas aventura o descanso en la playa?',
      card: { emoji: '🏔️', nombre: 'Santa Marta', precio: 'Desde $1.400.000' },
    },
    {
      keywords: ['gracias', 'ok', 'genial', 'perfecto', 'excelente', 'chevere', 'chévere', 'listo'],
      respuesta: '¡Con mucho gusto! 🦁 Estoy aquí para lo que necesites. También puedes ver todos nuestros planes en la sección <a href="#informacion">Información</a>. ¡Buen viaje!',
    },
  ];

  const defaults = [
    '¡Interesante! 🤔 Cuéntame más. ¿Prefieres playa, selva, ciudad histórica o aventura extrema?',
    '¡Puedo ayudarte! Para darte la mejor opción, ¿cuántos días tienes disponibles para el viaje?',
    'Hmm, déjame entender mejor. 🦁 ¿Buscas un plan para familia, pareja o grupo de amigos?',
  ];

  /* ─ Normalizar texto (quitar tildes) ──────────────── */
  function normalizar(txt) {
    return txt.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  /* ─ Obtener respuesta ─────────────────────────────── */
  function getResponse(texto) {
    const n = normalizar(texto);
    for (const r of respuestas) {
      if (r.keywords.some(k => n.includes(normalizar(k)))) return r;
    }
    return { respuesta: defaults[defaultIdx++ % defaults.length] };
  }

  /* ─ Agregar mensaje ───────────────────────────────── */
  function addMsg(html, tipo = 'bot', card = null) {
    const wrap = document.createElement('div');
    wrap.className = `leo-msg${tipo === 'usuario' ? ' usuario' : ''}`;

    if (tipo === 'bot') {
      const av = document.createElement('div');
      av.className = 'leo-msg-avatar';
      const img = document.createElement('img');
      img.src = 'imagenes/Mascota_CPC.webp';
      img.alt = '';
      av.appendChild(img);
      wrap.appendChild(av);
    }

    const bubble = document.createElement('div');
    bubble.className = 'leo-bubble';
    bubble.innerHTML = html;
    wrap.appendChild(bubble);

    // Enlace en el chat hace scroll suave
    bubble.querySelectorAll('a[href^="#"]').forEach(a => {
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = document.querySelector(a.getAttribute('href'));
        if (target) window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
        cerrarPanel();
      });
    });

    if (card) {
      const cardEl = document.createElement('div');
      cardEl.className = 'leo-card-destino';
      cardEl.innerHTML = `
        <div class="leo-card-destino-emoji">${card.emoji}</div>
        <div class="leo-card-destino-info">
          <div class="leo-card-destino-nombre">${card.nombre}</div>
          <div class="leo-card-destino-precio">${card.precio}</div>
        </div>`;
      cardEl.addEventListener('click', () => {
        const sec = document.getElementById('informacion');
        if (sec) window.scrollTo({ top: sec.offsetTop - 80, behavior: 'smooth' });
        cerrarPanel();
      });
      wrap.appendChild(cardEl);
    }

    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
    return wrap;
  }

  /* ─ Typing indicator ──────────────────────────────── */
  function showTyping() {
    const wrap = document.createElement('div');
    wrap.className = 'leo-msg';
    wrap.id = 'leoTyping';

    const av = document.createElement('div');
    av.className = 'leo-msg-avatar';
    const img = document.createElement('img');
    img.src = 'imagenes/Mascota_CPC.webp';
    img.alt = '';
    av.appendChild(img);
    wrap.appendChild(av);

    const bubble = document.createElement('div');
    bubble.className = 'leo-bubble leo-typing';
    bubble.innerHTML = '<span></span><span></span><span></span>';
    wrap.appendChild(bubble);

    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
    return wrap;
  }

  /* ─ Enviar mensaje ────────────────────────────────── */
  function enviar() {
    const texto = input.value.trim();
    if (!texto) return;

    addMsg(texto, 'usuario');
    input.value = '';

    // Ocultar chips después del primer mensaje
    if (primerMensaje) {
      const sugs = document.getElementById('leoSugerencias');
      if (sugs) sugs.style.display = 'none';
      primerMensaje = false;
    }

    const typingEl = showTyping();

    // Animar avatar
    if (avatarMini) {
      avatarMini.classList.add('hablando');
      setTimeout(() => avatarMini.classList.remove('hablando'), 600);
    }

    const delay = 750 + Math.random() * 550;
    setTimeout(() => {
      typingEl.remove();
      const data = getResponse(texto);
      addMsg(data.respuesta, 'bot', data.card || null);
    }, delay);
  }

  /* ─ Abrir panel ───────────────────────────────────── */
  function abrirPanel() {
    panelAbierto = true;
    panel.classList.add('abierto');
    figure.setAttribute('aria-expanded', 'true');
    badge.classList.remove('visible');
    pulse.classList.remove('activo');
    ocultarBurbuja();
    clearTimeout(atencionTimer);

    // Animación de click en el inner (sin tocar la figura padre)
    if (figureInner) {
      figureInner.classList.add('clicking');
      figureInner.addEventListener('animationend', () => {
        figureInner.classList.remove('clicking');
      }, { once: true });
    }

    if (body.children.length === 0) {
      setTimeout(() => {
        addMsg('¡Hola! 🦁 Soy <strong>Leo</strong>, el León de CPC Turismo. ¿En qué destino sueñas hoy?', 'bot');
      }, 280);
    }

    setTimeout(() => input.focus(), 380);
  }

  /* ─ Cerrar panel ──────────────────────────────────── */
  function cerrarPanel() {
    panelAbierto = false;
    panel.classList.remove('abierto');
    figure.setAttribute('aria-expanded', 'false');
    programarAtencion();
  }

  /* ─ Burbuja de saludo ─────────────────────────────── */
  function mostrarBurbuja() {
    if (burbujaVista || panelAbierto) return;
    burbujaVista = true;
    burbuja.classList.add('visible');
    burbuja.setAttribute('aria-hidden', 'false');
    badge.classList.add('visible');
    pulse.classList.add('activo');

    // Desvanece la burbuja a los 7s si no han abierto el panel
    setTimeout(() => {
      if (!panelAbierto) {
        burbuja.style.transition = 'opacity 0.6s ease';
        burbuja.style.opacity = '0';
      }
    }, 7000);
  }

  function ocultarBurbuja() {
    burbuja.style.transition = '';
    burbuja.style.opacity = '';
    burbuja.classList.remove('visible');
    burbuja.setAttribute('aria-hidden', 'true');
  }

  /* ─ Atención periódica ────────────────────────────── */
  function programarAtencion() {
    clearTimeout(atencionTimer);
    atencionTimer = setTimeout(() => {
      if (!panelAbierto && figureInner) {
        figureInner.classList.add('atencion');
        pulse.classList.add('activo');
        figureInner.addEventListener('animationend', () => {
          figureInner.classList.remove('atencion');
          if (!panelAbierto) pulse.classList.remove('activo');
        }, { once: true });
      }
      programarAtencion();
    }, 40000);
  }

  /* ─ Event listeners ───────────────────────────────── */
  figure.addEventListener('click', () => {
    panelAbierto ? cerrarPanel() : abrirPanel();
  });

  figure.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      panelAbierto ? cerrarPanel() : abrirPanel();
    }
  });

  cerrar.addEventListener('click', cerrarPanel);
  sendBtn.addEventListener('click', enviar);

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enviar();
  });

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.msg || '';
      enviar();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && panelAbierto) cerrarPanel();
  });

  document.addEventListener('click', (e) => {
    if (panelAbierto &&
        !panel.contains(e.target) &&
        !figure.contains(e.target)) {
      cerrarPanel();
    }
  });

  /* ─ Iniciar ───────────────────────────────────────── */
  setTimeout(mostrarBurbuja, 3500);
  programarAtencion();

})();

/* ════════════════════════════════════════════════════
   PLANES DESTACADOS (home) — selector "spotlight" dinámico
   Antes esta sección tenía tarjetas de planes escritas a mano en el
   HTML, con precios y descripciones inventadas sin relación con el
   catálogo real (el que se edita desde el panel de administración).
   Ahora se arma en JS a partir de la misma "BD" que usa admin.html y
   catalogo.html (window.CPC): se toman los mejores ítems del catálogo
   real (con prioridad a los de tipo PLAN) y se muestran como una lista
   interactiva — no un carrusel — donde TODAS las opciones están
   visibles a la vez a la izquierda, y elegir una hace un cross-fade
   en el panel grande de la derecha. Nada de autoplay ni flechas.
════════════════════════════════════════════════════ */
(function initPlanesDestacados() {
  const wrap = document.getElementById('planesDestacadosWrap');
  if (!wrap || !window.CPC) return;

  const TIPO_LABEL = { PLAN: 'Plan', HOTEL: 'Hotel', ACTIVIDAD: 'Actividad', TRANSPORTE: 'Transporte', EXTRA: 'Extra' };
  const TIPO_ARTICULO = { PLAN: 'este', HOTEL: 'este', ACTIVIDAD: 'esta', TRANSPORTE: 'este', EXTRA: 'este' };
  const TIPO_ICON  = { PLAN: 'ti-map-2', HOTEL: 'ti-building', ACTIVIDAD: 'ti-trekking', TRANSPORTE: 'ti-car', EXTRA: 'ti-shield-check' };
  const UNIDAD_SUFIJO = { unico: '', por_persona: '/persona', por_noche: '/noche', por_dia: '/día' };

  // Imágenes de referencia ya disponibles en /imagenes, elegidas por
  // coincidencia con el nombre del destino (los ítems de ejemplo del
  // catálogo no traen foto propia).
  const IMG_POR_DESTINO = [
    [/cartagena/i, 'imagenes/cartagena.jfif'],
    [/guajira/i, 'imagenes/guajira.jpg'],
    [/amazonas/i, 'imagenes/amazonas.webp'],
    [/eje cafetero|cafeter/i, 'imagenes/cafetero.webp'],
    [/pac[ií]fico/i, 'imagenes/pacifico.jfif'],
    [/sierra nevada|nevada/i, 'imagenes/nevada.webp'],
    [/san andr[eé]s/i, 'imagenes/sandres.webp']
  ];
  function imagenPara(nombreDestino) {
    if (!nombreDestino) return 'imagenes/cartagena.jfif';
    const match = IMG_POR_DESTINO.find(([re]) => re.test(nombreDestino));
    return match ? match[1] : 'imagenes/cartagena.jfif';
  }

  function formatCOP(valor) {
    return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(valor);
  }

  // Meta corta (2-3 datos) según el tipo de ítem, para el panel grande.
  function metaHTML(item) {
    switch (item.tipo_item) {
      case 'PLAN':
        return [
          item.ext_duracion_dias_plan ? `<span><i class="ti ti-clock" aria-hidden="true"></i> ${item.ext_duracion_dias_plan} días</span>` : '',
          item.ext_medio_transporte_plan ? `<span><i class="ti ti-plane" aria-hidden="true"></i> ${item.ext_medio_transporte_plan}</span>` : '',
          item.ext_alimentacion_plan ? `<span><i class="ti ti-tools-kitchen-2" aria-hidden="true"></i> ${item.ext_alimentacion_plan}</span>` : ''
        ].join('');
      case 'HOTEL':
        return [
          item.ext_categoria_estrellas_hotel ? `<span><i class="ti ti-star" aria-hidden="true"></i> ${item.ext_categoria_estrellas_hotel} estrellas</span>` : '',
          item.ext_tipo_habitacion_hotel ? `<span><i class="ti ti-bed" aria-hidden="true"></i> Hab. ${item.ext_tipo_habitacion_hotel}</span>` : ''
        ].join('');
      case 'ACTIVIDAD':
        return item.ext_duracion_actividad ? `<span><i class="ti ti-clock" aria-hidden="true"></i> ${item.ext_duracion_actividad}</span>` : '';
      case 'TRANSPORTE':
        return [
          (item.ext_origen_transporte && item.ext_destino_transporte) ? `<span><i class="ti ti-route" aria-hidden="true"></i> ${item.ext_origen_transporte} → ${item.ext_destino_transporte}</span>` : '',
          item.ext_capacidad_pasajeros_transporte ? `<span><i class="ti ti-users" aria-hidden="true"></i> Hasta ${item.ext_capacidad_pasajeros_transporte} pax</span>` : ''
        ].join('');
      default:
        return '';
    }
  }

  function render() {
    let db;
    try { db = CPC.loadDB(); } catch (e) { return; }

    const destinosPorId = {};
    (db.destinos || []).forEach(d => { destinosPorId[d.id_destino] = d; });

    // Prioridad: primero los PLAN (lo que más queremos vender), luego
    // se completa con lo mejor de las demás categorías para que la
    // vitrina se vea variada incluso si aún hay pocos planes cargados.
    const activos = (db.catalogo_items || []).filter(i => i.estado_item === 'activo');
    const planes = activos.filter(i => i.tipo_item === 'PLAN').sort((a, b) => b.precio_base_item - a.precio_base_item);
    const otros = activos.filter(i => i.tipo_item !== 'PLAN' && i.tipo_item !== 'EXTRA').sort((a, b) => b.precio_base_item - a.precio_base_item);
    const destacados = [...planes, ...otros].slice(0, 5);

    if (!destacados.length) {
      wrap.innerHTML = `
        <div style="text-align:center;padding:3rem 1rem;color:var(--gray-mid);">
          <i class="ti ti-map-off" style="font-size:2rem;display:block;margin-bottom:.5rem;" aria-hidden="true"></i>
          Muy pronto vas a encontrar aquí nuestros planes destacados.
        </div>`;
      return;
    }

    wrap.innerHTML = `
      <div class="planes-catalogo">
        <div class="spotlight">
          <div class="spotlight-list" role="tablist" aria-label="Planes y servicios destacados">
            ${destacados.map((item, i) => `
              <button type="button" class="spotlight-item${i === 0 ? ' active' : ''}" role="tab"
                      aria-selected="${i === 0 ? 'true' : 'false'}" data-idx="${i}">
                <span class="spotlight-item-icon"><i class="ti ${TIPO_ICON[item.tipo_item]}" aria-hidden="true"></i></span>
                <span class="spotlight-item-info">
                  <span class="spotlight-item-name">${item.nombre_item}</span>
                  <span class="spotlight-item-price">${formatCOP(item.precio_base_item)}${UNIDAD_SUFIJO[item.unidad_venta_item] || ''}</span>
                </span>
                <i class="ti ti-chevron-right spotlight-item-arrow" aria-hidden="true"></i>
              </button>
            `).join('')}
          </div>
          <div class="spotlight-stage" id="spotlightStage"></div>
        </div>
      </div>`;

    const stage = document.getElementById('spotlightStage');
    const items = wrap.querySelectorAll('.spotlight-item');

    function stageHTML(item) {
      const destino = destinosPorId[item.id_destino_item];
      const img = imagenPara(destino && destino.nombre_destino);
      return `
        <div class="spotlight-stage-media">
          <img src="${img}" alt="${item.nombre_item}" loading="lazy">
          <div class="spotlight-stage-price-tag">
            <span class="spotlight-stage-desde">Desde</span>
            <span class="spotlight-stage-precio">${formatCOP(item.precio_base_item)}</span>
            <span class="spotlight-stage-unit">${UNIDAD_SUFIJO[item.unidad_venta_item] || ''}</span>
          </div>
        </div>
        <div class="spotlight-stage-content">
          <div class="spotlight-tags">
            <span class="plan-cat-tag plan-cat-tag--cat"><i class="ti ${TIPO_ICON[item.tipo_item]}" aria-hidden="true"></i> ${TIPO_LABEL[item.tipo_item]}</span>
            ${destino ? `<span class="plan-cat-tag plan-cat-tag--hot"><i class="ti ti-map-pin" aria-hidden="true"></i> ${destino.nombre_destino}</span>` : ''}
          </div>
          <h3 class="spotlight-stage-title">${item.nombre_item}</h3>
          <p class="spotlight-stage-desc">${item.descripcion_item}</p>
          <div class="spotlight-stage-meta">${metaHTML(item)}</div>
          <button class="spotlight-stage-cta" type="button" onclick="location.href='catalogo.html?item=${item.id_item}'">
            Ver ${TIPO_ARTICULO[item.tipo_item]} ${TIPO_LABEL[item.tipo_item].toLowerCase()} <i class="ti ti-arrow-right" aria-hidden="true"></i>
          </button>
        </div>`;
    }

    function selecciona(idx, { animar = true } = {}) {
      items.forEach((el, i) => {
        el.classList.toggle('active', i === idx);
        el.setAttribute('aria-selected', i === idx ? 'true' : 'false');
      });
      const item = destacados[idx];
      if (!animar) { stage.innerHTML = stageHTML(item); return; }
      stage.classList.add('is-swapping');
      setTimeout(() => {
        stage.innerHTML = stageHTML(item);
        // Fuerza un reflow antes de quitar la clase para que la
        // transición de entrada sí se dispare (si no, el navegador
        // podría fusionar ambos cambios en un solo frame).
        void stage.offsetWidth;
        stage.classList.remove('is-swapping');
      }, 180);
    }

    items.forEach(btn => {
      btn.addEventListener('click', () => selecciona(Number(btn.dataset.idx)));
    });

    selecciona(0, { animar: false });
  }

  // Espera a que cpc-seed.js termine de leer los .json de /data antes de
  // pintar los planes destacados con datos reales. Si la carga falla,
  // igual se llama a render(): CPC.loadDB() ya sabe devolver una BD vacía
  // sin romper la página.
  Promise.resolve(window.CPC && CPC.ready).then(render, render);
})();
