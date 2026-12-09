/* Valdés & Aldana — movimiento e interacción */
(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);

  if (!hasGsap) { root.classList.remove('js'); }

  /* ---------- scroll suave (Lenis) sincronizado con ScrollTrigger ---------- */
  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);
  if (!reduce && window.Lenis && hasGsap) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* anclas internas con el mismo desplazamiento suave */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      const target = id.length > 1 && document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      if (lenis) lenis.scrollTo(target, { offset: id === '#inicio' ? 0 : -40, duration: 1.4 });
      else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      if (id === '#contacto') setTimeout(() => document.getElementById('f-nombre')?.focus({ preventScroll: true }), reduce ? 0 : 1500);
    });
  });

  /* ---------- navegación: fondo al bajar, se oculta al bajar rápido ---------- */
  const nav = document.getElementById('nav');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    const menuOpen = toggle.getAttribute('aria-expanded') === 'true';
    nav.classList.toggle('is-hidden', !menuOpen && y > 600 && y > lastY + 4);
    if (y < lastY - 4) nav.classList.remove('is-hidden');
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* menú móvil */
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('menu');
  function closeMenu() {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menú');
    menu.hidden = true;
    nav.classList.remove('is-open');
    document.body.style.overflow = '';
    lenis && lenis.start();
  }
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    if (open) return closeMenu();
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Cerrar menú');
    menu.hidden = false;
    nav.classList.add('is-solid', 'is-open');
    nav.classList.remove('is-hidden');
    document.body.style.overflow = 'hidden';
    lenis && lenis.stop();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

  /* enlace activo según la sección visible */
  const links = [...document.querySelectorAll('.nav__links a')];
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((l) => l.classList.toggle('is-current', l.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['firma', 'casos', 'metodo', 'socios'].forEach((id) => { const el = document.getElementById(id); el && io.observe(el); });

  /* ---------- rutas (pestañas accesibles) ---------- */
  const tabs = [...document.querySelectorAll('.route-tab')];
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (on) {
        panel.hidden = false;
        panel.classList.add('is-active');
        if (hasGsap && !reduce) {
          const media = panel.querySelector('.route__media');
          gsap.fromTo(media, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.1, ease: 'power4.inOut' });
          gsap.fromTo(media.querySelector('img'), { scale: 1.18 }, { scale: 1, duration: 1.4, ease: 'power3.out' });
          gsap.fromTo(panel.querySelectorAll('.route__kicker, h3, .route__facts > div, .route__partner'),
            { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: .8, stagger: .07, ease: 'power3.out', delay: .25 });
        }
      } else {
        panel.hidden = true;
        panel.classList.remove('is-active');
      }
    });
    if (focus) tab.focus();
    hasGsap && ScrollTrigger.refresh();
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectTab(tabs[(i + 1) % tabs.length], true); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectTab(tabs[(i - 1 + tabs.length) % tabs.length], true); }
    });
  });

  /* ---------- profundidad 3D al pasar el puntero (retratos) ---------- */
  if (!reduce && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.tilt').forEach((el) => {
      const img = el.querySelector('img');
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        img.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
        img.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { img.style.setProperty('--rx', '0deg'); img.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------- formulario: validación y envío por correo ---------- */
  const form = document.getElementById('form');
  const rules = {
    nombre: (v) => v.trim().length >= 2 || 'Escriba su nombre.',
    empresa: (v) => v.trim().length >= 2 || 'Escriba el nombre de su empresa.',
    correo: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Escriba un correo válido.',
  };
  function check(input) {
    const res = rules[input.name](input.value);
    const field = input.closest('.field');
    const err = document.getElementById('e-' + input.name);
    const ok = res === true;
    field.classList.toggle('has-error', !ok);
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) input.setAttribute('aria-describedby', err.id); else input.removeAttribute('aria-describedby');
    err.textContent = ok ? '' : res;
    return ok;
  }
  form.querySelectorAll('input').forEach((i) => i.addEventListener('blur', () => i.value && check(i)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = [...form.querySelectorAll('input')];
    const results = inputs.map(check);
    const firstBad = inputs[results.indexOf(false)];
    if (firstBad) { firstBad.focus(); return; }
    const d = Object.fromEntries(new FormData(form));
    const body = `Nombre: ${d.nombre}\nEmpresa: ${d.empresa}\nCorreo: ${d.correo}\n\nSolicito una reunión confidencial con un socio.`;
    // Sustituir por el correo real del despacho o por el endpoint del formulario.
    window.location.href = 'mailto:contacto@valdesaldana.example?subject=' + encodeURIComponent('Solicitud de reunión confidencial · ' + d.empresa) + '&body=' + encodeURIComponent(body);
  });

  if (!hasGsap || reduce) return;

  /* =================== ANIMACIONES CON GSAP =================== */

  /* entrada del hero */
  const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
  intro
    .to('.hero__media img', { scale: 1, duration: 2.4, ease: 'power2.out' }, 0)
    .to('.hero__title .line > span', { y: 0, duration: 1.3, stagger: .12 }, .25)
    .to('[data-hero]', { opacity: 1, y: 0, duration: 1.1, stagger: .12 }, .7);

  /* hero: al bajar, la escena se inclina hacia atrás en 3D y se oscurece */
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__stage', { rotateX: 9, scale: .9, yPercent: 6, opacity: .35, ease: 'none' }, 0)
    .to('.hero__content', { yPercent: -18, opacity: 0, ease: 'none' }, 0)
    .to('.hero__facts', { opacity: 0, ease: 'none' }, 0);

  /* titular del origen: palabras que se iluminan al leer */
  document.querySelectorAll('.reveal-words').forEach((h) => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    gsap.to(h.querySelectorAll('.w'), {
      opacity: 1, stagger: .1, ease: 'none',
      scrollTrigger: { trigger: h, start: 'top 80%', end: 'bottom 45%', scrub: true },
    });
  });
  gsap.from('.origin__body > *', {
    y: 28, opacity: 0, duration: 1, stagger: .12, ease: 'power3.out',
    scrollTrigger: { trigger: '.origin__body', start: 'top 82%' },
  });

  /* imagen del origen: profundidad 3D ligada al scroll */
  gsap.fromTo('.depth__inner', { rotateY: -14, rotateX: 6, z: -80 }, {
    rotateY: 6, rotateX: -2, z: 0, ease: 'none',
    scrollTrigger: { trigger: '.origin', start: 'top bottom', end: 'bottom top', scrub: true },
  });
  gsap.fromTo('.depth__inner img', { yPercent: -6 }, {
    yPercent: 6, ease: 'none',
    scrollTrigger: { trigger: '.origin', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  /* encabezados de sección */
  document.querySelectorAll('.section-head, .method__text, .litigation__content, .contact__text').forEach((el) => {
    gsap.from(el.children, {
      y: 36, opacity: 0, duration: 1.1, stagger: .1, ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 80%' },
    });
  });

  /* rutas: la barra de selección se despliega */
  gsap.from('.routes__switch', {
    clipPath: 'inset(0 100% 0 0)', duration: 1.4, ease: 'power4.inOut',
    scrollTrigger: { trigger: '.routes__switch', start: 'top 85%' },
  });
  gsap.from('#panel-ma .route__media', {
    clipPath: 'inset(0 0 100% 0)', duration: 1.4, ease: 'power4.inOut',
    scrollTrigger: { trigger: '.routes__panels', start: 'top 80%' },
  });

  /* método: la hoja se despliega en 3D desde la mesa */
  gsap.fromTo('[data-memo]', { rotateX: 58, y: 60, scale: .92 }, {
    rotateX: 0, y: 0, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.method', start: 'top 85%', end: 'center 55%', scrub: true },
  });
  gsap.from('.method__list li', {
    x: -24, opacity: 0, duration: .9, stagger: .14, ease: 'power3.out',
    scrollTrigger: { trigger: '.method__list', start: 'top 82%' },
  });

  /* litigio: la fotografía se abre hasta cubrir la pantalla */
  gsap.timeline({ scrollTrigger: { trigger: '.litigation', start: 'top 85%', end: 'top 10%', scrub: true } })
    .to('.litigation__media', { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0)
    .to('.litigation__media img', { scale: 1, ease: 'none' }, 0);

  /* clientes: tarjetas que suben alineadas al entrar */
  gsap.from('.client-card', {
    y: 48, opacity: 0, duration: 1.1, stagger: .12, ease: 'power3.out', clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.clients__grid', start: 'top 82%' },
  });

  /* socios: cortina vertical sobre los retratos */
  document.querySelectorAll('.partner').forEach((p, i) => {
    gsap.from(p.querySelector('.partner__photo'), {
      clipPath: 'inset(100% 0 0 0)', duration: 1.5, ease: 'power4.inOut', delay: i * .12,
      scrollTrigger: { trigger: p, start: 'top 80%' },
    });
    gsap.from(p.querySelectorAll('.partner__body > *'), {
      y: 24, opacity: 0, duration: 1, stagger: .1, ease: 'power3.out', delay: .4 + i * .12,
      scrollTrigger: { trigger: p, start: 'top 80%' },
    });
  });

  /* contacto */
  gsap.fromTo('.contact__bg img', { scale: 1.2 }, {
    scale: 1, ease: 'none',
    scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'bottom bottom', scrub: true },
  });
  gsap.from('.form', {
    y: 60, opacity: 0, rotateX: 10, transformPerspective: 1200, duration: 1.3, ease: 'power3.out',
    scrollTrigger: { trigger: '.form', start: 'top 85%' },
  });

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
