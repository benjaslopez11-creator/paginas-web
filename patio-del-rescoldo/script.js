/* Patio del Rescoldo — interacción */
(() => {
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (v, a, b) => clamp((v - a) / (b - a));
const easeInOut = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeBack = t => { const c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = innerWidth, H = innerHeight;

/* ---------- datos del menú ---------- */
const DISHES = [
  { img: 'd1-cebolla.webp', name: 'Cebolla de <em>rescoldo</em>', alt: 'Cebolla de rescoldo',
    desc: 'Cocida toda la noche entre brasas. Se sirve con su jugo, gotas de vinagre de piña y tortilla recién hecha.',
    tags: ['Cebolla blanca', 'Vinagre de piña', 'Maíz criollo'],
    origin: '<b>De dónde viene:</b> el desayuno en casa de la abuela de Inés.' },
  { img: 'd2-tetela.webp', name: 'Tetela de <em>hoja santa</em>', alt: 'Tetela de frijol y hoja santa',
    desc: 'Masa de maíz azul doblada en triángulo, con frijol negro, quesillo y salsa de pasilla mixe.',
    tags: ['Maíz azul', 'Hoja santa', 'Quesillo'],
    origin: '<b>De dónde viene:</b> maíz de una milpa familiar de la Sierra Norte.' },
  { img: 'd3-calabaza.webp', name: 'Calabaza <em>a la brasa</em>', alt: 'Calabaza de Castilla a la brasa',
    desc: 'La pulpa de calabaza de Castilla asada lento, con crema de pepita, chile pasilla y su flor.',
    tags: ['Calabaza de Castilla', 'Pepita', 'Flor de calabaza'],
    origin: '<b>Ingrediente de temporada:</b> sus semillas vuelven en el postre.' },
  { img: 'd4-caldo.webp', name: 'Caldo de <em>piedra</em>', alt: 'Caldo de piedra',
    desc: 'Pescado y camarón en caldo de jitomate y epazote, cocidos en la mesa con una piedra de río al rojo.',
    tags: ['Piedra de río', 'Epazote', 'Pesca del día'],
    origin: '<b>De dónde viene:</b> la tradición chinanteca de la cuenca del Papaloapan.' },
  { img: 'd5-mole.webp', name: 'Pato en <em>mole negro</em>', alt: 'Pato en mole negro',
    desc: 'Pato de rancho con mole negro de tres días, ajonjolí tostado y plátano macho.',
    tags: ['Chilhuacle negro', 'Chocolate', 'Ajonjolí'],
    origin: '<b>De dónde viene:</b> el mole de fiesta de los Valles Centrales.' },
  { img: 'd6-helado.webp', name: 'Helado de <em>pepita</em>', alt: 'Helado de pepita tostada',
    desc: 'Las semillas de la calabaza, tostadas en comal, con chocolate de metate y miel de la Mixteca.',
    tags: ['Pepita tostada', 'Chocolate de metate', 'Miel'],
    origin: '<b>Ingrediente de temporada:</b> la misma calabaza del tercer tiempo.' },
];
const N = DISHES.length;

/* ---------- al recargar, siempre desde el inicio ---------- */
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
window.scrollTo(0, 0);
addEventListener('beforeunload', () => window.scrollTo(0, 0));
addEventListener('pageshow', () => { window.scrollTo(0, 0); if (lenis) lenis.scrollTo(0, { immediate: true }); });

/* ---------- smooth scroll ---------- */
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 0.9 });
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  const t = id.length > 1 && document.querySelector(id);
  if (!t) return;
  e.preventDefault();
  closeMenu();
  if (lenis) lenis.scrollTo(t, { duration: 1.6 });
  else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}));

/* ---------- telón ---------- */
addEventListener('load', () => setTimeout(() => $('.curtain').classList.add('is-gone'), reduce ? 0 : 900));
setTimeout(() => $('.curtain').classList.add('is-gone'), 3500);

/* ---------- menú móvil ---------- */
const burger = $('.nav__burger'), mm = $('#mobile-menu');
function closeMenu() { if (!mm.hidden) { mm.hidden = true; burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Abrir menú'); document.body.style.overflow = ''; } }
burger.addEventListener('click', () => {
  const open = mm.hidden;
  mm.hidden = !open;
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
  document.body.style.overflow = open ? 'hidden' : '';
});

/* =========================================================
   RUEDA DE PLATILLOS
   ========================================================= */
const wheelSec = $('.wheel-sec');
const wheel = $('[data-wheel]');
const ringSvg = $('.wheel__ring', wheel);
const ticksG = $('.ring-ticks', ringSvg);
const dishWrap = $('.wheel__dishes', wheel);
const copy = $('.wheel-copy');
const dotsEl = $('.wheel-dots');
const bgImg = $('.wheel-bg__img');
const dark = document.createElement('div'); dark.className = 'wheel-bg__dark'; $('.wheel-bg').appendChild(dark);

const dishEls = DISHES.map((d, i) => {
  const el = document.createElement('div');
  el.className = 'dish';
  el.innerHTML = `<img src="assets/img/${d.img}" alt="">`;
  dishWrap.appendChild(el);
  const p = document.createElement('div');
  p.className = 'wheel-panel dish-panel';
  p.dataset.panel = i + 1;
  p.innerHTML = `
    <p class="course"><b>0${i + 1}</b> Tiempo ${i + 1} de ${N}</p>
    <h2>${d.name}</h2>
    <p class="desc">${d.desc}</p>
    <div class="tags">${d.tags.map(t => `<span>${t}</span>`).join('')}</div>
    <p class="origin">${d.origin}</p>`;
  copy.appendChild(p);
  const dot = document.createElement('li'); dotsEl.appendChild(dot);
  return el;
});
const panels = $$('.wheel-panel', copy);
const dots = $$('li', dotsEl);

let G = {};
function wheelLayout() {
  const mobile = W < 800;
  if (mobile) {
    const R = Math.min(W * 0.72, H * 0.5);
    G = { mobile, R, cx: W / 2, cy: H * 0.7 + R, D: Math.min(W * 0.58, H * 0.36), dir: 270, sign: 1 };
  } else {
    const R = Math.min(W * 0.36, H * 0.68);
    G = { mobile, R, cx: W * 0.655 + R, cy: H * 0.53, D: Math.min(R * 0.84, H * 0.58, W * 0.3), dir: 180, sign: -1 };
  }
  const s = G.R / 420;
  G.ringScale = s;
  Object.assign(ringSvg.style, { width: '1000px', height: '1000px', left: (G.cx - 500) + 'px', top: (G.cy - 500) + 'px', transformOrigin: '500px 500px' });
  // marcas del reloj
  let html = '';
  for (let k = 0; k < 60; k++) {
    const a = (G.dir + k * 6) * Math.PI / 180;
    const big = k % 10 === 0;
    const r1 = 420 + (big ? 14 : 6), r2 = 420 + (big ? 34 : 14);
    html += `<line x1="${500 + r1 * Math.cos(a)}" y1="${500 + r1 * Math.sin(a)}" x2="${500 + r2 * Math.cos(a)}" y2="${500 + r2 * Math.sin(a)}" opacity="${big ? 1 : .45}"/>`;
  }
  for (let i = 0; i < N; i++) {
    const a = (G.dir + G.sign * i * 60) * Math.PI / 180;
    const r = 365;
    html += `<text x="${500 + r * Math.cos(a)}" y="${500 + r * Math.sin(a)}">0${i + 1}</text>`;
  }
  ticksG.innerHTML = html;
  dishEls.forEach(el => { el.style.width = el.style.height = G.D + 'px'; });
}

let lastPanel = -1;
function wheelUpdate() {
  const r = wheelSec.getBoundingClientRect();
  if (r.bottom < 0 || r.top > H) return;
  const total = r.height - H;
  const p = clamp(-r.top / total);
  const x = p * 6.6 - 0.6;                 // 0..5 en los platillos
  const u = clamp(x, 0, N - 1);
  const k = Math.floor(u), t = u - k;
  const f = k + easeInOut(seg(t, 0.28, 0.72));

  const s = G.ringScale;
  ringSvg.style.transform = `scale(${s}) rotate(${-G.sign * f * 60}deg)`;

  dishEls.forEach((el, i) => {
    const off = i - f;
    const ang = (G.dir + G.sign * off * 60) * Math.PI / 180;
    const px = G.cx + G.R * Math.cos(ang), py = G.cy + G.R * Math.sin(ang);
    const d = Math.min(Math.abs(off), 1.6);
    const sc = 1 - Math.min(d, 1) * 0.34 - Math.max(0, d - 1) * 0.15;
    const op = clamp(1.9 - Math.abs(off)) ;
    el.style.transform = `translate(${px - G.D / 2}px, ${py - G.D / 2}px) rotate(${G.sign * off * -40 + f * 25}deg) scale(${sc})`;
    el.style.opacity = op;
    el.style.setProperty('--glow', (Math.max(0, 1 - Math.abs(off) * 2) * 0.22).toFixed(3));
  });

  // fondo: el patio se apaga y queda la noche
  const heroOut = seg(p, 0.0, 0.14);
  bgImg.style.transform = `scale(${1.04 + heroOut * 0.12})`;
  dark.style.opacity = (heroOut * 0.72).toFixed(3);

  const panel = x < -0.25 ? 0 : 1 + Math.round(f);
  if (panel !== lastPanel) {
    panels.forEach((el, i) => el.classList.toggle('is-active', i === panel));
    dots.forEach((el, i) => el.classList.toggle('is-on', i === panel - 1));
    lastPanel = panel;
  }
}

/* =========================================================
   BRASAS (canvas)
   ========================================================= */
const emberSets = $$('[data-embers]').map(c => {
  const ctx = c.getContext('2d');
  const parts = [];
  const set = { c, ctx, parts, visible: false };
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  set.size = size; size();
  const count = W < 800 ? 26 : 55;
  for (let i = 0; i < count; i++) parts.push(spawn(c, true));
  new IntersectionObserver(([e]) => { set.visible = e.isIntersecting; }).observe(c.closest('section'));
  return set;
});
function spawn(c, any) {
  return { x: Math.random() * c.clientWidth, y: any ? Math.random() * c.clientHeight : c.clientHeight + 10,
    r: Math.random() * 1.8 + .4, vy: Math.random() * .6 + .25, vx: (Math.random() - .5) * .3,
    life: Math.random() * Math.PI * 2, hue: 20 + Math.random() * 25 };
}
function embersTick(boost = 1) {
  emberSets.forEach(s => {
    if (!s.visible) return;
    const { ctx, c, parts } = s;
    ctx.clearRect(0, 0, c.clientWidth, c.clientHeight);
    ctx.globalCompositeOperation = 'lighter';
    parts.forEach((p, i) => {
      p.life += .03; p.y -= p.vy * (s.boost || 1); p.x += p.vx + Math.sin(p.life) * .35;
      if (p.y < -10) parts[i] = spawn(c, false);
      const a = (0.45 + Math.sin(p.life * 2) * .35) * clamp(p.y / c.clientHeight * 1.6);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
      g.addColorStop(0, `hsla(${p.hue},95%,65%,${a})`);
      g.addColorStop(1, `hsla(${p.hue},95%,50%,0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, 7); ctx.fill();
    });
  });
}

/* =========================================================
   PREPARAR LA CEBOLLA
   ========================================================= */
const cook = $('.cook');
const L = n => $('.l-' + n, cook);
const lp = L('plate'), lo = L('onion'), loo = L('onion-open'), lh = L('herbs'), lt = L('tortilla'), lf = L('final'), ld = L('drops');
const caps = $$('.cook__cap', cook), steps = $$('.cook__steps li', cook);
const steam = $('.cook__steam', cook), glow = $('.cook__glow', cook), shadow = $('.cook__shadow', cook);
const bar = $('.cook__progress span', cook);
const DROPS = Array.from({ length: 8 }, (_, i) => {
  const d = document.createElement('i'); d.className = 'drop';
  const ang = i / 8 * Math.PI * 2;
  d._x = 50 + Math.cos(ang) * (8 + (i % 3) * 5);
  d._y = 50 + Math.sin(ang) * (6 + (i % 3) * 4);
  d.style.left = d._x + '%';
  ld.appendChild(d); return d;
});
const TH = [0, .12, .28, .44, .6, .74, .88];
let lastCap = -1;
function cookUpdate() {
  const r = cook.getBoundingClientRect();
  if (r.bottom < 0 || r.top > H) return;
  const q = clamp(-r.top / (r.height - H));
  bar.style.transform = `scaleX(${q})`;

  const a = easeOut(seg(q, 0.01, 0.1));
  lp.style.opacity = a;
  lp.style.transform = `scale(${0.7 + 0.3 * a}) rotate(${(1 - a) * -40}deg)`;
  shadow.style.setProperty('--plate', a);

  const b = seg(q, 0.13, 0.25);
  const bb = easeBack(b);
  const o2 = easeInOut(seg(q, 0.3, 0.42));
  lo.style.opacity = b > 0 ? (1 - o2) : 0;
  lo.style.transform = `translateY(${(1 - bb) * -75}vh) rotate(${(1 - b) * 220}deg) scale(${1 + o2 * 0.1})`;
  loo.style.opacity = o2;
  loo.style.transform = `scale(${0.85 + 0.15 * o2}) rotate(${(1 - o2) * -20}deg)`;

  const dp = seg(q, 0.46, 0.6);
  DROPS.forEach((d, i) => {
    const t = clamp((dp - i * 0.07) / 0.4);
    const y = -40 + t * (d._y + 40);
    d.style.top = y + '%';
    d.style.opacity = t > 0 && t < 1 ? 1 : (t >= 1 ? 0 : 0);
    d.style.transform = `scale(${t >= .95 ? 1.6 : 1})`;
  });

  const h = easeOut(seg(q, 0.62, 0.72));
  lh.style.opacity = h;
  lh.style.transform = `scale(${0.4 + 0.6 * h}) rotate(${(1 - h) * -120}deg)`;

  const tt = easeOut(seg(q, 0.76, 0.86));
  lt.style.opacity = tt;
  lt.style.transform = `translateX(${(1 - tt) * 60}vw) rotate(${(1 - tt) * 50}deg)`;

  const fz = easeInOut(seg(q, 0.88, 0.96));
  lf.style.opacity = fz;
  lf.style.transform = `scale(${1.15 - 0.15 * fz}) rotate(${(1 - fz) * 15}deg)`;
  ld.style.opacity = 1;
  [lp, lo, loo, lh, lt, ld].forEach(el => { if (fz > 0) el.style.opacity = (parseFloat(el.style.opacity) || 0) * (1 - fz); });

  const heat = 0.1 + 0.3 * seg(q, 0.12, 0.3) - 0.12 * fz;
  glow.style.setProperty('--heat', heat.toFixed(3));
  steam.style.setProperty('--steam', (seg(q, 0.3, 0.4) * (1 - seg(q, 0.97, 1))).toFixed(3));
  emberSets[1] && (emberSets[1].boost = 1 + seg(q, 0.12, 0.3) * 2);

  let idx = 0; TH.forEach((v, i) => { if (q >= v) idx = i; });
  if (idx !== lastCap) {
    caps.forEach((c, i) => c.classList.toggle('is-on', i === idx));
    steps.forEach((s, i) => { s.classList.toggle('is-on', i === idx); s.classList.toggle('is-done', i < idx); });
    lastCap = idx;
  }
}

/* =========================================================
   UNA CALABAZA, DOS TIEMPOS
   ========================================================= */
const tw = $('.twoways');
const twC = $('.tw--center', tw), twL = $('.tw--left', tw), twR = $('.tw--right', tw), twStage = $('.twoways__stage', tw);
const twLines = $('.tw__lines', tw);
function twUpdate() {
  const r = tw.getBoundingClientRect();
  if (r.bottom < 0 || r.top > H) return;
  const q = clamp(-r.top / (r.height - H));
  const sw = twStage.clientWidth;
  const a = easeOut(seg(q, -0.05, 0.28));
  const b = easeInOut(seg(q, 0.3, 0.75));
  const dx = sw * (W < 800 ? 0.27 : 0.34) * b;
  const yC = W < 800 ? '-60%' : '-72%';
  twC.style.opacity = a;
  twC.style.transform = `translate(-50%, ${yC}) scale(${(0.6 + 0.4 * a) * (1 - 0.3 * b)}) rotate(${(1 - a) * -30 + b * 12}deg)`;
  [[twL, -1], [twR, 1]].forEach(([el, s]) => {
    el.style.opacity = b;
    el.style.transform = `translate(-50%, ${yC}) translateX(${s * dx}px) scale(${0.45 + 0.55 * b}) rotate(${(1 - b) * s * 90}deg)`;
    el.style.setProperty('--lab', seg(q, 0.7, 0.85));
  });
  twLines.style.setProperty('--lines', seg(q, 0.55, 0.8));
}

/* ---------- nav ---------- */
const nav = $('#nav');
const darkSecs = $$('.wheel-sec, .cook, .night, .book');
const mcta = $('.mobile-cta');
function navUpdate() {
  const y = 70;
  const onDark = darkSecs.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  const atTop = scrollY < 40;
  nav.classList.toggle('is-solid', !onDark && !atTop);
  nav.classList.toggle('is-dark', onDark && !atTop);
  const bk = $('#reservar').getBoundingClientRect();
  mcta.classList.toggle('is-on', scrollY > H * 0.8 && !(bk.top < H && bk.bottom > 0));
}

/* ---------- bucle ---------- */
function frame(t) {
  if (lenis) lenis.raf(t);
  wheelUpdate(); cookUpdate(); twUpdate(); navUpdate();
  if (!reduce) embersTick();
  requestAnimationFrame(frame);
}
function resize() {
  W = innerWidth; H = innerHeight;
  wheelLayout(); emberSets.forEach(s => s.size());
}
addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);

/* ---------- revelados ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}), { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
$$('.reveal, .reveal-img').forEach(el => io.observe(el));

/* contadores */
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target, n = +el.dataset.count, t0 = performance.now();
  const step = now => { const k = easeOut(clamp((now - t0) / 1400)); el.textContent = Math.round(n * k); if (k < 1) requestAnimationFrame(step); };
  if (!reduce) requestAnimationFrame(step);
  cio.unobserve(el);
}), { threshold: 0.6 });
$$('[data-count]').forEach(el => cio.observe(el));

/* =========================================================
   RESERVA
   ========================================================= */
const datesEl = $('#dates');
const DOW = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MON = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
let chosen = null;
const today = new Date(); today.setHours(0, 0, 0, 0);
for (let i = 1; i <= 35; i++) {
  const d = new Date(today); d.setDate(today.getDate() + i);
  const closed = d.getDay() === 1 || d.getDay() === 2;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'date'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
  b.disabled = closed;
  b.setAttribute('aria-label', `${DOW[d.getDay()]} ${d.getDate()} de ${MON[d.getMonth()]}${closed ? ', cerrado' : ''}`);
  b.innerHTML = `<small>${DOW[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small>`;
  b.addEventListener('click', () => {
    $$('.date', datesEl).forEach(x => x.setAttribute('aria-checked', 'false'));
    b.setAttribute('aria-checked', 'true'); chosen = d;
    $('[data-err="date"]').textContent = '';
  });
  datesEl.appendChild(b);
}
const guestsOut = $('#guests'); let guests = 2;
$$('.stepper button').forEach(b => b.addEventListener('click', () => {
  guests = clamp(guests + +b.dataset.step, 1, 8); guestsOut.textContent = guests;
}));
const form = $('#booking');
form.addEventListener('submit', e => {
  e.preventDefault();
  let ok = true;
  const setErr = (k, msg) => { const el = $(`[data-err="${k}"]`, form); el.textContent = msg; el.closest('.field')?.classList.toggle('has-err', !!msg); if (msg) ok = false; };
  setErr('date', chosen ? '' : 'Elige una noche para tu cena.');
  setErr('nombre', form.nombre.value.trim() ? '' : 'Escribe tu nombre.');
  setErr('correo', /^\S+@\S+\.\S+$/.test(form.correo.value) ? '' : 'Escribe un correo válido.');
  if (!ok) return;
  const fecha = `${DOW[chosen.getDay()]} ${chosen.getDate()} de ${MON[chosen.getMonth()]}`;
  $('[data-summary]').textContent = `${form.nombre.value.trim()}, guardamos tu solicitud para ${guests} ${guests === 1 ? 'persona' : 'personas'} el ${fecha} a las 19:30. Te confirmamos por correo en menos de 24 horas.`;
  $('.book__ok', form).hidden = false;
});
})();
