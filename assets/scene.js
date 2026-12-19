// The live hero: the QuantAI mark as two pieces of glass, floating in front of
// a slowly moving field of colour. The glass refracts the field behind it, the
// pointer steers it, and scrolling turns it. It comes back for the final call.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const FIELD_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FIELD_FRAG = `
precision highp float;
varying vec2 vUv;
uniform float uT; uniform vec2 uM; uniform float uAspect; uniform float uS;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) { v += a * n(p); p = r * p * 2.03; a *= 0.5; } return v; }
void main(){
  vec2 p = vUv; p.x *= uAspect;
  vec2 m = uM; m.x *= uAspect;
  float d = length(p - m);
  float sw = exp(-d * 3.2) * 1.4;
  float c = cos(sw), s = sin(sw);
  p = m + mat2(c, -s, s, c) * (p - m);
  float t = uT * 0.045 + uS * 0.25;
  vec2 q = vec2(fbm(p * 2.2 + vec2(0.0, t)), fbm(p * 2.2 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p * 2.2 + 3.5 * q + vec2(1.7, 9.2) + t * 1.3), fbm(p * 2.2 + 3.5 * q + vec2(8.3, 2.8) - t));
  float f = fbm(p * 2.2 + 3.0 * r);
  vec3 night = vec3(0.031, 0.063, 0.102);
  vec3 deep = vec3(0.04, 0.2, 0.19);
  vec3 vir = vec3(0.18, 0.61, 0.56);
  vec3 glow = vec3(0.55, 0.95, 0.88);
  vec3 brass = vec3(0.85, 0.69, 0.42);
  vec3 col = mix(night, deep, smoothstep(0.25, 0.75, f));
  col = mix(col, vir, smoothstep(0.55, 0.95, length(q) * f));
  col += glow * pow(smoothstep(0.55, 1.0, r.x * f * 1.7), 2.5) * 0.8;
  col += brass * pow(smoothstep(0.7, 1.0, q.y * f * 1.5), 4.0) * 0.18;
  // keep the left side, where the words are, darker
  col *= mix(0.42, 1.0, smoothstep(0.1, 0.85, vUv.x));
  col *= 1.0 - 0.55 * pow(length(vUv - vec2(0.6, 0.5)) * 1.1, 2.2);
  gl_FragColor = vec4(col, 1.0);
}`;

// The mark, in the logo's own units (48 wide, 44 tall, y down).
const WHITE = [[0, 36], [12, 36], [12, 18], [28, 18], [28, 26], [20, 26], [20, 44], [0, 44]];
const GREEN = [[28, 0], [48, 0], [48, 8], [36, 8], [36, 26], [28, 26]];

function piece(points, material) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo : shape.moveTo).call(shape, x / 10 - 2.4, -(y / 10 - 2.2)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.13, bevelSegments: 6, curveSegments: 4 });
  geo.translate(0, 0, -0.35);
  return new THREE.Mesh(geo, material);
}

export function start(canvas, { calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const uniforms = { uT: { value: 0 }, uM: { value: new THREE.Vector2(0.7, 0.5) }, uAspect: { value: 1 }, uS: { value: 0 } };
  const field = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ vertexShader: FIELD_VERT, fragmentShader: FIELD_FRAG, uniforms, depthWrite: false }));
  field.position.z = -8;
  scene.add(field);

  const clear = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transmission: 1, thickness: 0.9, ior: 1.38, dispersion: 6, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.8, iridescence: 0.45, iridescenceIOR: 1.3, iridescenceThicknessRange: [120, 420] });
  const tint = clear.clone();
  tint.color = new THREE.Color(0xbff3ea);
  tint.attenuationColor = new THREE.Color(0x2e9c8e);
  tint.attenuationDistance = 2.4;
  const mark = new THREE.Group();
  mark.add(piece(WHITE, clear), piece(GREEN, tint));
  scene.add(mark);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x4fd1be, 3); rim.position.set(-6, -2, -4); scene.add(rim);

  let w = 0, h = 0;
  function size() {
    w = innerWidth; h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const dist = camera.position.z - field.position.z;
    const fh = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
    field.scale.set(fh * camera.aspect * 1.05, fh * 1.05, 1);
    uniforms.uAspect.value = camera.aspect;
  }
  size();
  addEventListener('resize', size);

  // Where the mark sits: right of the words in the hero, centred above the final call.
  // The homepage uses .hero2 and .final, the sector pages .hero and section.contact.
  const hero = document.querySelector('.hero2, .hero'), end = document.querySelector('.final, section.contact');
  const seen = { hero: true, end: false };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { seen[e.target === hero ? 'hero' : 'end'] = e.isIntersecting; })).observe(hero);
    new IntersectionObserver(es => es.forEach(e => { seen[e.target === hero ? 'hero' : 'end'] = e.isIntersecting; })).observe(end);
  }

  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / w * 2 - 1; ptr.y = e.clientY / h * 2 - 1; }, { passive: true });

  let mode = 0, t0 = performance.now(), last = t0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen.hero && !seen.end) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    const narrow = w < 720;
    ptr.sx += (ptr.x - ptr.sx) * 0.06; ptr.sy += (ptr.y - ptr.sy) * 0.06;
    mode += ((seen.end && !seen.hero ? 1 : 0) - mode) * Math.min(1, dt * 3);
    const scroll = scrollY / h;

    // hero position: right side on wide screens, top on phones; final: centred, above the words
    const hx = narrow ? 0.3 : 3.7, hy = narrow ? 2.0 : 0.5, hs = narrow ? 0.48 : 0.8;
    const fx = 0, fy = narrow ? 2.2 : 1.55, fs = narrow ? 0.42 : 0.5;
    mark.position.x = hx + (fx - hx) * mode;
    mark.position.y = hy + (fy - hy) * mode + (calm ? 0 : Math.sin(t * 0.8) * 0.12) + scroll * (1 - mode) * 2.2;
    const s = hs + (fs - hs) * mode; mark.scale.setScalar(s);
    mark.rotation.y = (calm ? -0.5 : Math.sin(t * 0.35) * 0.55 - 0.35 + ptr.sx * 0.7) + scroll * 2.4 * (1 - mode);
    mark.rotation.x = (calm ? 0.2 : 0.18 + ptr.sy * 0.45) + scroll * 0.5 * (1 - mode);
    mark.rotation.z = calm ? 0 : Math.sin(t * 0.25) * 0.06;

    uniforms.uT.value = calm ? 8 : t;
    uniforms.uS.value = scroll;
    uniforms.uM.value.x += ((ptr.sx + 1) / 2 - uniforms.uM.value.x) * 0.04;
    uniforms.uM.value.y += ((1 - (ptr.sy + 1) / 2) - uniforms.uM.value.y) * 0.04;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
