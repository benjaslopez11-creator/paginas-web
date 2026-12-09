/* Sello de latón en 3D (Three.js): la marca V&A grabada en una medalla que gira con el puntero y el scroll. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('seal');
const host = canvas && canvas.parentElement;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function faceTexture(size = 1024) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const m = size / 2;
  // base: gris medio = superficie; claro = relieve; oscuro = grabado
  g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, size, size);
  const ring = (r, w, col) => { g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  ring(m * .96, size * .03, '#e8e8e8');
  ring(m * .9, size * .006, '#3a3a3a');
  ring(m * .64, size * .006, '#3a3a3a');
  ring(m * .6, size * .012, '#e0e0e0');
  // texto circular
  const text = 'VALDÉS & ALDANA  ·  DERECHO CORPORATIVO  ·  MMXIV  ·  ';
  g.font = `600 ${size * .052}px "Cormorant Garamond", Georgia, serif`;
  g.fillStyle = '#2e2e2e'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const chars = [...text]; const R = m * .77;
  chars.forEach((ch, i) => {
    const a = (i / chars.length) * Math.PI * 2 - Math.PI / 2;
    g.save(); g.translate(m + Math.cos(a) * R, m + Math.sin(a) * R); g.rotate(a + Math.PI / 2); g.fillText(ch, 0, 0); g.restore();
  });
  // monograma
  g.fillStyle = '#efefef';
  g.font = `500 ${size * .27}px "Cormorant Garamond", Georgia, serif`;
  g.fillText('V', m - size * .14, m + size * .01);
  g.fillText('A', m + size * .145, m + size * .01);
  g.font = `italic 400 ${size * .2}px "Cormorant Garamond", Georgia, serif`;
  g.fillText('&', m, m + size * .02);
  return c;
}

function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 5.2);

  const tex = new THREE.CanvasTexture(faceTexture());
  tex.anisotropy = 8;
  tex.center.set(.5, .5);
  tex.rotation = -Math.PI / 2;
  const brass = new THREE.Color('#c9a25e');
  const face = new THREE.MeshStandardMaterial({ color: brass, metalness: 1, roughness: 0.32, bumpMap: tex, bumpScale: 3.2, roughnessMap: tex });
  const side = new THREE.MeshStandardMaterial({ color: brass.clone().multiplyScalar(.82), metalness: 1, roughness: 0.38 });

  const geo = new THREE.CylinderGeometry(1, 1, 0.16, 160, 1);
  geo.rotateX(Math.PI / 2);
  const coin = new THREE.Mesh(geo, [side, face, face]);
  const group = new THREE.Group();
  group.add(coin);
  scene.add(group);

  const key = new THREE.DirectionalLight('#fff3dc', 2.2); key.position.set(2.5, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#7f9cff', 1.1); rim.position.set(-3, -1, -2); scene.add(rim);

  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  size();
  new ResizeObserver(size).observe(host);

  let px = 0, py = 0, tx = 0, ty = 0, visible = false;
  window.addEventListener('pointermove', (e) => {
    tx = (e.clientX / window.innerWidth - .5) * .9;
    ty = (e.clientY / window.innerHeight - .5) * .6;
  }, { passive: true });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }, { rootMargin: '100px' }).observe(host);

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();
    px += (tx - px) * .05; py += (ty - py) * .05;
    const r = host.getBoundingClientRect();
    const prog = Math.min(1, Math.max(0, 1 - (r.top + r.height / 2) / window.innerHeight));
    const scrollTurn = (prog - 0.5) * 1.4;
    group.rotation.y = reduce ? -0.35 : Math.sin(t * .35) * .5 + px + scrollTurn;
    group.rotation.x = reduce ? 0.15 : Math.sin(t * .5) * .08 + py;
    group.position.y = reduce ? 0 : Math.sin(t * .8) * .04;
    renderer.render(scene, camera);
  }
  frame();
}

if (canvas) {
  const fonts = document.fonts
    ? Promise.all([document.fonts.load('500 100px "Cormorant Garamond"'), document.fonts.load('italic 400 100px "Cormorant Garamond"')]).catch(() => {})
    : Promise.resolve();
  fonts.then(() => { try { init(); } catch (e) { host.style.display = 'none'; } });
}
