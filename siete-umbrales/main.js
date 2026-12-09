/* Siete Umbrales Viajes — movimiento y escenas */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const IW = 1672, IH = 941; // tamaño de las fotografías
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Scroll suave ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = (target) => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 2.2, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    e.preventDefault();
    if (a.dataset.dest) pickDest(a.dataset.dest);
    goTo(id);
  });

  /* ---------- Geometría "cover" ---------- */
  function cover(W, H, px = 0.5, py = 0.5) {
    const s = Math.max(W / IW, H / IH);
    const dw = IW * s, dh = IH * s;
    return { s, dw, dh, ox: (W - dw) * px, oy: (H - dh) * py };
  }
  // Punto de la foto (fracción 0–1) a porcentaje del escenario
  function imgPos(sec) {
    const im = sec.querySelector('.photo img');
    if (!im) return [0.5, 0.5];
    return getComputedStyle(im).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
  }
  function toStage(el, fx, fy, px, py) {
    if (px === undefined) [px, py] = imgPos(el);
    const W = el.clientWidth, H = el.clientHeight, c = cover(W, H, px, py);
    return [((c.ox + fx * c.dw) / W) * 100, ((c.oy + fy * c.dh) / H) * 100];
  }

  /* ---------- Boceto a partir de la foto (bordes Sobel) ---------- */
  const sketchCache = new Map();
  function loadImg(src) {
    return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  async function sketch(src, canvas, rgb = [242, 233, 219], strength = 1) {
    const key = src + rgb.join();
    let data = sketchCache.get(key);
    const w = 960, h = Math.round(w * IH / IW);
    if (!data) {
      const img = await loadImg(src);
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.filter = 'blur(1.1px)';
      x.drawImage(img, 0, 0, w, h);
      let px;
      try { px = x.getImageData(0, 0, w, h).data; } catch (err) { return false; }
      const g = new Float32Array(w * h);
      for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = px[j] * 0.3 + px[j + 1] * 0.59 + px[j + 2] * 0.11;
      data = new ImageData(w, h);
      const o = data.data;
      for (let y = 1; y < h - 1; y++) {
        for (let x2 = 1; x2 < w - 1; x2++) {
          const i = y * w + x2;
          const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
          const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
          const m = Math.sqrt(gx * gx + gy * gy);
          const a = clamp((m - 26) / 90) * 255 * strength;
          const k = i * 4;
          o[k] = rgb[0]; o[k + 1] = rgb[1]; o[k + 2] = rgb[2]; o[k + 3] = a;
        }
      }
      sketchCache.set(key, data);
    }
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').putImageData(data, 0, 0);
    return true;
  }

  /* ---------- Nombres gigantes: ajuste y alineación con la foto ---------- */
  function fitNames() {
    $$('.wonder').forEach((sec) => {
      const h2 = $('.w-name', sec), span = $('span', h2), stage = $('.stage', sec);
      const W = stage.clientWidth, H = stage.clientHeight;
      h2.style.setProperty('--fs', '100px');
      const ls = span.style.letterSpacing; span.style.letterSpacing = '0px';
      const w100 = span.offsetWidth;
      span.style.letterSpacing = ls;
      const fs = Math.min((100 * W * 0.92) / w100, H * (W < 700 ? 0.2 : 0.36));
      h2.style.setProperty('--fs', fs.toFixed(1) + 'px');
      const [px, py] = imgPos(sec);
      const c = cover(W, H, px, py);
      span.style.backgroundSize = `100% 100%, ${c.dw}px ${c.dh}px`;
      span.style.backgroundPosition = `0 0, ${c.ox - span.offsetLeft}px ${c.oy - span.offsetTop}px`;
    });
  }

  /* ---------- Palabras que se encienden ---------- */
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(document.createTextNode(t));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
    return $$('.w', el);
  }

  /* ---------- Entrada: el telón se abre ---------- */
  function intro() {
    const tl = gsap.timeline({ defaults: { ease: 'expo.inOut' }, onComplete: () => document.documentElement.classList.add('is-ready') });
    if (reduce) { document.documentElement.classList.add('is-ready'); return; }
    gsap.set('.hero-title .ln > span', { yPercent: 110, rotateX: -70, opacity: 0 });
    gsap.set(['.hero-eyebrow', '.hero-lead', '.hero-actions', '.nav'], { opacity: 0, y: 24 });
    gsap.set('.hero-media', { scale: 1.25 });
    tl.to('.curtain-line', { height: '64vh', duration: 1.1 })
      .to('.curtain-l', { xPercent: -100, duration: 1.5 }, '+=0.05')
      .to('.curtain-r', { xPercent: 100, duration: 1.5 }, '<')
      .to('.curtain-line', { opacity: 0, duration: 0.6 }, '<')
      .to('.hero-media', { scale: 1, duration: 2.6, ease: 'expo.out' }, '<')
      .to('.hero-title .ln > span', { yPercent: 0, rotateX: 0, opacity: 1, duration: 1.4, stagger: 0.12, ease: 'expo.out' }, '<0.45')
      .to(['.hero-eyebrow', '.nav', '.hero-lead', '.hero-actions'], { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: 'expo.out' }, '<0.4');
  }

  /* ---------- Hero: cruzar el umbral ---------- */
  function heroScene() {
    const hero = $('.hero'), media = $('.hero-media'), img = $('img', media);
    const fade = document.createElement('div');
    fade.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle at var(--dx) var(--dy), #ffd9a0 0%, #e0a35b 18%, #0c0a08 60%);opacity:0;pointer-events:none;z-index:2';
    hero.appendChild(fade);
    const shift = { x: 0, y: 0 };
    const setOrigin = () => {
      const pos = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const [x, y] = toStage(hero, 0.772, 0.69, pos[0], pos[1]);
      media.style.transformOrigin = `${x}% ${y}%`;
      shift.x = hero.clientWidth * (0.5 - x / 100); shift.y = hero.clientHeight * (0.5 - y / 100);
      fade.style.setProperty('--dx', x + '%'); fade.style.setProperty('--dy', y + '%');
    };
    setOrigin();
    ScrollTrigger.addEventListener('refreshInit', setOrigin);
    if (reduce) return;
    // Paralaje del puntero (capa de imagen y título a distinta profundidad)
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      gsap.to(img, { x: nx * -24, y: ny * -16, duration: 1.4, ease: 'power3.out' });
      gsap.to('.hero-title', { x: nx * 18, y: ny * 10, duration: 1.4, ease: 'power3.out' });
    });
    const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: '+=140%', pin: true, scrub: 1, invalidateOnRefresh: true } });
    const ir = { immediateRender: false };
    tl.fromTo(media, { scale: 1, x: 0, y: 0 }, { scale: 9, x: () => shift.x, y: () => shift.y, ease: 'power2.in', duration: 1, ...ir }, 0)
      // El scroll mueve los contenedores (.ln, .hero-eb, .hero-foot); la entrada mueve lo de dentro.
      // Así nunca animan la misma propiedad del mismo elemento y no se pisan.
      .fromTo('.hero-title .ln', { yPercent: 0, opacity: 1, filter: 'blur(0px)' }, { yPercent: -60, opacity: 0, filter: 'blur(14px)', stagger: 0.04, duration: 0.35, ease: 'power1.in', ...ir }, 0)
      .fromTo(['.hero-eb', '.hero-foot', '.scroll-cue'], { opacity: 1, y: 0 }, { opacity: 0, y: -30, duration: 0.25, ...ir }, 0)
      .fromTo('.hero-shade', { opacity: 1 }, { opacity: 0, duration: 0.4, ...ir }, 0.1)
      .fromTo(fade, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: 'none', ...ir }, 0.7);
  }

  /* ---------- Historia ---------- */
  function storyScene() {
    const words = $$('[data-words]').flatMap(splitWords);
    const nb = $('.notebook-sketch');
    sketch('img/petra.jpg', nb, [60, 38, 22], 1.25);
    if (reduce) return;
    gsap.to(words, {
      opacity: 1, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.story', start: 'top 65%', end: 'bottom 75%', scrub: 1 },
    });
    gsap.fromTo(nb, { clipPath: 'inset(0 100% 0 0)' }, {
      clipPath: 'inset(0 0% 0 0)', ease: 'none',
      scrollTrigger: { trigger: '.notebook', start: 'top 80%', end: 'bottom 40%', scrub: 1 },
    });
    gsap.fromTo('.notebook', { rotate: 6, y: 80 }, { rotate: -2, y: 0, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'center center', scrub: 1 } });
  }

  /* ---------- Globo ---------- */
  async function globeScene() {
    const canvas = $('.globe'), label = $('.globe-label');
    const links = $$('.globe-list a');
    const W = window.WONDERS;
    const ctx = canvas.getContext('2d');
    let land = null, size = 0, dpr = 1, prog = 0, drag = 0, t0 = performance.now();
    const proj = d3.geoOrthographic().clipAngle(90);
    const path = d3.geoPath(proj, ctx);
    const grat = d3.geoGraticule10();
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      size = canvas.clientWidth;
      canvas.width = canvas.height = size * dpr;
      proj.scale(size * 0.47).translate([size / 2, size / 2]);
      draw();
    };
    let active = -1;
    function draw() {
      if (!size) return;
      const f = prog * (W.length - 1);
      const i = Math.min(W.length - 2, Math.floor(f)), t = f - i;
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const c = d3.geoInterpolate([W[i].lon, W[i].lat], [W[i + 1].lon, W[i + 1].lat])(ease);
      proj.rotate([-c[0] + drag, -c[1] * 0.75, 0]);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      // Océano
      const r = proj.scale(), cx = size / 2, cy = size / 2;
      const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
      g.addColorStop(0, '#2b2117'); g.addColorStop(1, '#0f0c09');
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); path(grat); ctx.strokeStyle = 'rgba(242,233,219,.07)'; ctx.lineWidth = 0.7; ctx.stroke();
      if (land) {
        ctx.beginPath(); path(land); ctx.fillStyle = 'rgba(242,233,219,.13)'; ctx.fill();
        ctx.strokeStyle = 'rgba(224,163,91,.45)'; ctx.lineWidth = 0.8; ctx.stroke();
      }
      // Borde iluminado
      ctx.beginPath(); path({ type: 'Sphere' }); ctx.strokeStyle = 'rgba(243,200,141,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      // Puntos
      const now = Math.round(f);
      const center = [-proj.rotate()[0], -proj.rotate()[1]];
      const pulse = ((performance.now() - t0) / 1600) % 1;
      W.forEach((w, k) => {
        if (d3.geoDistance([w.lon, w.lat], center) > Math.PI / 2 - 0.05) return;
        const [x, y] = proj([w.lon, w.lat]);
        const on = k === now;
        if (on) {
          ctx.beginPath(); ctx.arc(x, y, 6 + pulse * 26, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(243,200,141,${0.7 * (1 - pulse)})`; ctx.lineWidth = 1.5; ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(x, y, on ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = on ? '#f3c88d' : 'rgba(242,233,219,.75)'; ctx.fill();
        if (on) {
          ctx.font = '600 13px Manrope, sans-serif'; ctx.fillStyle = '#f2e9db';
          ctx.fillText(w.name.toUpperCase(), x + 14, y + 4);
        }
      });
      if (now !== active) {
        active = now;
        links.forEach((a, k) => a.classList.toggle('is-on', k === now));
        label.textContent = `${String(now + 1).padStart(2, '0')} · ${W[now].name}`;
      }
    }
    resize();
    addEventListener('resize', resize);
    // Bucle ligero para el pulso, solo cuando el globo está en pantalla
    let vis = false;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) loop(); }).observe(canvas);
    function loop() { if (!vis) return; draw(); if (!reduce) requestAnimationFrame(loop); }
    // Arrastrar para girar
    let sx = null, sd = 0;
    canvas.addEventListener('pointerdown', (e) => { sx = e.clientX; sd = drag; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (sx !== null) { drag = sd + (e.clientX - sx) * 0.35; draw(); } });
    canvas.addEventListener('pointerup', () => { sx = null; gsap.to({ d: drag }, { d: 0, duration: 1.6, ease: 'expo.out', onUpdate() { drag = this.targets()[0].d; } }); });
    ScrollTrigger.create({ trigger: '.globe-sec', start: 'top top', end: 'bottom bottom', onUpdate: (s) => { prog = s.progress; draw(); } });
    try {
      const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json')).json();
      land = topojson.feature(topo, topo.objects.land);
      draw();
    } catch (e) { /* sin mapa: el globo queda con retícula y puntos */ }
  }

  /* ---------- Efectos de construcción, uno por maravilla ---------- */
  const FX = {
    // Chichén Itzá: la pirámide se levanta por terrazas
    steps(tl, sec, photo) {
      const N = 9;
      const [cx] = toStage(sec, 0.515, 0.5);
      const poly = (p) => {
        const w = [];
        for (let i = 0; i < N; i++) w.push(clamp((p * (N + 3) - i) / 3) * (Math.max(cx, 100 - cx) + 2));
        const h = 100 / N, L = [], R = [];
        for (let i = 0; i < N; i++) { L.push(`${cx - w[i]}% ${100 - i * h}%`, `${cx - w[i]}% ${100 - (i + 1) * h}%`); }
        for (let i = N - 1; i >= 0; i--) { R.push(`${cx + w[i]}% ${100 - (i + 1) * h}%`, `${cx + w[i]}% ${100 - i * h}%`); }
        return `polygon(${L.concat(R).join(',')})`;
      };
      photo.style.clipPath = poly(0);
      const o = { p: 0 };
      tl.to(o, { p: 1, duration: 0.42, ease: 'none', onUpdate: () => { photo.style.clipPath = poly(o.p); } }, 0.24);
    },
    // Machu Picchu: la niebla se abre
    mist(tl, sec, photo) {
      const stage = $('.stage', sec);
      const clouds = [[-10, 10], [40, -5], [20, 40], [-20, 55], [55, 50], [10, 20]].map(([x, y], i) => {
        const c = document.createElement('div'); c.className = 'cloud';
        c.style.left = x + '%'; c.style.top = y + '%'; c.style.zIndex = 1;
        stage.insertBefore(c, $('.sketch', stage).nextSibling);
        return c;
      });
      gsap.set(photo, { opacity: 0 });
      tl.to(photo, { opacity: 1, duration: 0.12, ease: 'none' }, 0.22)
        .fromTo($('img', photo), { filter: 'blur(22px) brightness(.55)' }, { filter: 'blur(0px) brightness(1)', duration: 0.4, ease: 'power1.out' }, 0.24)
        .fromTo(clouds, { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.1, stagger: 0.01 }, 0.18)
        .to(clouds, { xPercent: (i) => (i % 2 ? 140 : -140), yPercent: (i) => (i < 3 ? -30 : 30), opacity: 0, scale: 1.6, duration: 0.42, stagger: 0.015, ease: 'power2.in' }, 0.3);
    },
    // Cristo Redentor: una cruz de luz que abre los brazos
    cross(tl, sec, photo) {
      const [cx, cy] = toStage(sec, 0.815, 0.28);
      const o = { a: 0, t: cy, bo: cy, e: 0, b: 0 };
      const set = () => {
        const e = Math.max(o.e, o.a), b = o.b;
        photo.style.clipPath = `polygon(${cx - o.a}% ${o.t}%,${cx + o.a}% ${o.t}%,${cx + o.a}% ${cy - b}%,${cx + e}% ${cy - b}%,${cx + e}% ${cy + b}%,${cx + o.a}% ${cy + b}%,${cx + o.a}% ${o.bo}%,${cx - o.a}% ${o.bo}%,${cx - o.a}% ${cy + b}%,${cx - e}% ${cy + b}%,${cx - e}% ${cy - b}%,${cx - o.a}% ${cy - b}%)`;
      };
      set();
      tl.to(o, { t: 0, bo: 100, a: 1.4, duration: 0.14, ease: 'power2.inOut', onUpdate: set }, 0.24)
        .to(o, { e: 16, b: 2.2, duration: 0.1, ease: 'power2.out', onUpdate: set }, 0.38)
        .to(o, { a: 400, e: 400, b: 400, t: -10, bo: 110, duration: 0.2, ease: 'power2.in', onUpdate: set }, 0.5);
    },
    // Coliseo: las arcadas se levantan una a una
    arches(tl, sec, photo) {
      const img = $('img', photo), src = img.getAttribute('src');
      const wrap = document.createElement('div'); wrap.className = 'cells';
      photo.insertBefore(wrap, img);
      const cols = innerWidth < 700 ? 4 : 7, rows = 3;
      const cells = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const d = document.createElement('div'); d.className = 'cell'; d.style.backgroundImage = `url(${src})`;
        d._r = r; d._c = c; wrap.appendChild(d); cells.push(d);
      }
      const layout = () => {
        const W = sec.clientWidth, H = sec.clientHeight, g = 10;
        const cw = (W - g * (cols + 1)) / cols, ch = (H - g * (rows + 1)) / rows, cv = cover(W, H, ...imgPos(sec));
        cells.forEach((d) => {
          const x = g + d._c * (cw + g), y = g + d._r * (ch + g);
          Object.assign(d.style, {
            left: x + 'px', top: y + 'px', width: cw + 'px', height: ch + 'px',
            borderRadius: `${cw / 2}px ${cw / 2}px 0 0 / ${Math.min(cw / 2, ch * 0.45)}px ${Math.min(cw / 2, ch * 0.45)}px 0 0`,
            backgroundSize: `${cv.dw}px ${cv.dh}px`, backgroundPosition: `${cv.ox - x}px ${cv.oy - y}px`,
          });
        });
      };
      layout();
      ScrollTrigger.addEventListener('refreshInit', layout);
      gsap.set(img, { opacity: 0 });
      const mid = (cols - 1) / 2;
      tl.fromTo(cells, { scaleY: 0 }, {
        scaleY: 1, duration: 0.1, ease: 'power3.out',
        stagger: (i, el) => ((rows - 1 - el._r) * 0.07 + Math.abs(el._c - mid) * 0.018),
      }, 0.24)
        .to(img, { opacity: 1, duration: 0.12, ease: 'none' }, 0.6);
    },
    // Petra: las paredes del Siq se apartan
    siq(tl, sec, photo) {
      const l = document.createElement('div'), r = document.createElement('div');
      l.className = 'rock rock-l'; r.className = 'rock rock-r';
      photo.append(l, r);
      gsap.set($('img', photo), { filter: 'brightness(.35)' });
      tl.to(l, { xPercent: -105, rotateY: 38, transformPerspective: 1100, duration: 0.4, ease: 'power3.inOut' }, 0.26)
        .to(r, { xPercent: 105, rotateY: -38, transformPerspective: 1100, duration: 0.4, ease: 'power3.inOut' }, 0.26)
        .to($('img', photo), { filter: 'brightness(1)', duration: 0.3, ease: 'none' }, 0.36);
    },
    // Taj Mahal: aparece desde su reflejo
    mirror(tl, sec, photo) {
      const stage = $('.stage', sec);
      const line = document.createElement('div'); line.className = 'mirror-line';
      stage.appendChild(line);
      const [, wy] = toStage(sec, 0.5, 0.79);
      line.style.top = wy + '%';
      photo.style.transformOrigin = `50% ${wy}%`;
      gsap.set(photo, { clipPath: `inset(${wy}% 0 ${100 - wy}% 0)` });
      tl.to(line, { scaleX: 1, duration: 0.1, ease: 'expo.out' }, 0.22)
        .fromTo(photo, { rotateX: 75, transformPerspective: 1400 }, { rotateX: 0, duration: 0.42, ease: 'power2.out' }, 0.28)
        .to(photo, { clipPath: 'inset(0% 0 0% 0)', duration: 0.38, ease: 'power2.inOut' }, 0.28)
        .to(line, { opacity: 0, duration: 0.1 }, 0.6);
    },
    // Gran Muralla: la muralla se traza sobre la cresta
    trail(tl, sec, photo) {
      const img = $('img', photo), src = img.getAttribute('src');
      const id = 'm-' + sec.id;
      const pts = '1290,941 1374,693 1433,573 1398,597 1242,657 1123,705 1003,729 920,693 879,650 788,693 693,698 609,674 478,650 394,650 230,640';
      photo.insertAdjacentHTML('beforeend', `
        <svg viewBox="0 0 ${IW} ${IH}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${IW}" height="${IH}">
            <polyline points="${pts}" fill="none" stroke="#fff" stroke-width="110" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
          </mask></defs>
          <image href="${src}" width="${IW}" height="${IH}" mask="url(#${id})"/>
        </svg>`);
      const line = $('polyline', photo);
      gsap.set(img, { opacity: 0 });
      tl.to(line, { attr: { 'stroke-dashoffset': 0 }, duration: 0.26, ease: 'power1.inOut' }, 0.24)
        .to(line, { attr: { 'stroke-width': 2600 }, duration: 0.2, ease: 'power2.in' }, 0.48)
        .to(img, { opacity: 1, duration: 0.05 }, 0.68);
    },
  };

  function wonders() {
    $$('.wonder').forEach((sec) => {
      const photo = $('.photo', sec), sk = $('.sketch', sec), scan = $('.scan', sec);
      const span = $('.w-name span', sec), meta = $('.w-meta', sec), hook = $('.w-hook', sec);
      const src = sec.dataset.img;
      const io = new IntersectionObserver(([e], ob) => {
        if (e.isIntersecting) { sketch(src, sk); ob.disconnect(); }
      }, { rootMargin: '150% 0px' });
      io.observe(sec);
      if (reduce) { sk.style.display = 'none'; return; }
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: sec, start: 'top top', end: '+=240%', pin: true, scrub: 1, anticipatePin: 1 },
      });
      tl.fromTo(sk, { clipPath: 'inset(100% 0 0 0)', opacity: 1 }, { clipPath: 'inset(0% 0 0 0)', duration: 0.3 }, 0)
        .fromTo(scan, { top: '100%', opacity: 1 }, { top: '0%', duration: 0.3 }, 0)
        .to(scan, { opacity: 0, duration: 0.04 }, 0.3)
        .fromTo(photo, { scale: 1.16 }, { scale: 1, duration: 1 }, 0);
      FX[sec.dataset.fx](tl, sec, photo);
      tl.to(sk, { opacity: 0, duration: 0.14 }, 0.58)
        .fromTo(span, { opacity: 0, yPercent: 35, letterSpacing: '0.3em', filter: 'blur(16px)' },
          { opacity: 1, yPercent: 0, letterSpacing: '0em', filter: 'blur(0px)', duration: 0.24, ease: 'power3.out' }, 0.58)
        .fromTo([meta, hook], { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.14, stagger: 0.04, ease: 'power2.out' }, 0.72)
        .to({}, { duration: 0.12 }, 0.88);
    });
    // Datos de cada ruta: suben al entrar, una sola vez
    if (!reduce) $$('.w-info').forEach((s) => {
      gsap.from($$('.w-facts dd', s), { yPercent: 60, opacity: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: $('.w-facts', s), start: 'top 88%', once: true } });
    });
  }

  /* ---------- Anillo 3D ---------- */
  function ringScene() {
    const ring = $('.ring');
    const size = () => {
      const cw = Math.min(280, innerWidth * 0.46);
      ring.style.setProperty('--cw', cw + 'px');
      ring.style.setProperty('--r', (cw / (2 * Math.tan(Math.PI / 7))) * 1.22 + 'px');
    };
    size(); addEventListener('resize', size);
    $$('.ring-card').forEach((b) => b.addEventListener('click', () => { pickDest(b.dataset.dest); goTo('#disenar'); }));
    if (reduce) return;
    gsap.fromTo(ring, { rotateY: 20, rotateX: -8 }, { rotateY: -340, rotateX: 6, ease: 'none', scrollTrigger: { trigger: '.ring-sec', start: 'top top', end: 'bottom bottom', scrub: 1.2 } });
    gsap.fromTo('.ring-title', { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: { trigger: '.ring-sec', start: 'top 60%', end: 'top top', scrub: 1 } });
  }

  /* ---------- Formulario ---------- */
  function pickDest(name) {
    const sel = $('select[name="destino"]');
    if (sel && name) { sel.value = name; sel.closest('.f').classList.remove('is-bad'); }
  }
  function form() {
    const f = $('.plan-form'), note = $('.form-note');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      $$('[required]', f).forEach((el) => {
        const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
        el.closest('.f').classList.toggle('is-bad', bad);
        if (bad && ok) { el.focus(); ok = false; }
      });
      if (!ok) return;
      const d = Object.fromEntries(new FormData(f));
      const body = `Destino: ${d.destino}\nFechas aproximadas: ${d.desde || '—'} a ${d.hasta || '—'}\nViajeros: ${d.viajeros}\nNombre: ${d.nombre}\nCorreo: ${d.correo}\n\nLo que me gustaría tener tiempo de hacer allí:\n${d.experiencia}`;
      location.href = `mailto:hola@sieteumbrales.example?subject=${encodeURIComponent('Diseñar mi viaje · ' + d.destino)}&body=${encodeURIComponent(body)}`;
      note.textContent = 'Abrimos tu correo con la solicitud. Si no se abrió, escríbenos a hola@sieteumbrales.example.';
    });
    $$('input, select, textarea', f).forEach((el) => el.addEventListener('input', () => el.closest('.f').classList.remove('is-bad')));
  }

  /* ---------- Navegación ---------- */
  function nav() {
    ScrollTrigger.create({ start: () => innerHeight * 0.6, end: 'max', onToggle: (s) => $('.nav').classList.toggle('is-solid', s.isActive) });
  }

  /* ---------- Arranque ---------- */
  const start = () => {
    fitNames();
    intro();
    heroScene();
    storyScene();
    globeScene();
    wonders();
    ringScene();
    form();
    nav();
    ScrollTrigger.addEventListener('refreshInit', fitNames);
    ScrollTrigger.refresh();
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
})();
