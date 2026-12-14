// Glass sparkle for the hero. A four-point star in iridescent glass,
// floating with a few small glass companions in front of soft colour light.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const host = document.getElementById('glass');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function supportsWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); }
  catch { return false; }
}

if (host && supportsWebGL()) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x0f1424, 1);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 7.2);

  // an opaque painted backdrop: the glass refracts it, the page mask fades its edges
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 640;
  const bg = bc.getContext('2d');
  bg.fillStyle = '#0f1424'; bg.fillRect(0, 0, 1024, 640);
  const blob = (x, y, r, col) => {
    const g = bg.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(15,20,36,0)');
    bg.fillStyle = g; bg.fillRect(0, 0, 1024, 640);
  };
  blob(640, 230, 300, 'rgba(255,84,64,0.95)');
  blob(390, 420, 330, 'rgba(84,120,255,0.95)');
  blob(520, 520, 200, 'rgba(150,240,255,0.7)');
  blob(470, 170, 140, 'rgba(255,190,120,0.55)');
  const tex = new THREE.CanvasTexture(bc); tex.colorSpace = THREE.SRGBColorSpace;
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  backdrop.position.z = -3.2; scene.add(backdrop);
  const g1 = backdrop, g2 = backdrop;

  // the sparkle: four points with concave sides, extruded and bevelled
  function sparkle(R, k) {
    const s = new THREE.Shape();
    s.moveTo(0, R);
    s.quadraticCurveTo(k, k, R, 0);
    s.quadraticCurveTo(k, -k, 0, -R);
    s.quadraticCurveTo(-k, -k, -R, 0);
    s.quadraticCurveTo(-k, k, 0, R);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 0.22, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.14,
      bevelSegments: 16, curveSegments: 64
    });
    geo.center(); geo.computeVertexNormals();
    return geo;
  }

  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6ff, metalness: 0, roughness: 0.02,
    transmission: 1, thickness: 0.9, ior: 1.5,
    iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [120, 720],
    clearcoat: 1, clearcoatRoughness: 0.05,
    attenuationColor: new THREE.Color('#ffeeea'), attenuationDistance: 8,
    envMapIntensity: 1.15
  });
  if ('dispersion' in glass) glass.dispersion = 4;

  const star = new THREE.Mesh(sparkle(1.55, 0.2), glass);
  scene.add(star);

  // companions
  const small = [];
  const add = (geo, x, y, z, s) => {
    const m = new THREE.Mesh(geo, glass); m.position.set(x, y, z); m.scale.setScalar(s);
    m.userData = { x, y, z, p: Math.random() * 6.28 }; scene.add(m); small.push(m); return m;
  };
  const sg = sparkle(1, 0.14);
  add(sg, 1.75, 1.35, 0.6, 0.32);
  add(sg, -1.9, -1.15, 0.3, 0.22);
  add(new THREE.SphereGeometry(1, 48, 48), -1.55, 1.25, -0.4, 0.2);
  add(new THREE.SphereGeometry(1, 48, 48), 1.45, -1.45, 0.8, 0.13);
  add(new THREE.TorusGeometry(1, 0.32, 32, 96), 2.05, -0.2, -0.8, 0.22);

  // solid coral spark, a small anchor of colour
  const coral = new THREE.Mesh(sparkle(1, 0.12), new THREE.MeshStandardMaterial({ color: '#ff4a3d', roughness: 0.35, metalness: 0.1 }));
  coral.scale.setScalar(0.14); coral.position.set(-0.95, 1.75, 0.9); scene.add(coral);

  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(3, 4, 5); scene.add(key);

  // sizing
  function size() {
    const w = renderer.domElement.clientWidth || host.clientWidth, h = renderer.domElement.clientHeight || host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.9 ? 8.6 : 7.2;
    camera.updateProjectionMatrix();
  }
  size(); addEventListener('resize', size);

  // input
  let mx = 0, my = 0, tx = 0, ty = 0, sy = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  addEventListener('scroll', () => { sy = Math.min(1.2, scrollY / innerHeight); }, { passive: true });

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(host);

  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;

    star.rotation.y = Math.sin(t * 0.45) * 0.55 + mx * 0.9 + sy * 1.6;
    star.rotation.x = Math.sin(t * 0.5) * 0.12 + my * 0.6;
    star.rotation.z = Math.sin(t * 0.3) * 0.06;
    star.position.y = Math.sin(t * 0.8) * 0.06 - sy * 0.4;

    small.forEach((m, i) => {
      const d = m.userData;
      m.position.x = d.x + mx * (0.25 + i * 0.06);
      m.position.y = d.y + Math.sin(t * 0.9 + d.p) * 0.08 - my * 0.2 - sy * (0.6 + i * 0.15);
      m.rotation.x = t * 0.4 + d.p; m.rotation.y = t * 0.5 + d.p;
    });
    coral.rotation.z = t * 0.6;
    coral.position.y = 1.75 + Math.sin(t * 1.1) * 0.06 - sy * 0.9;

    backdrop.position.x = Math.sin(t * 0.2) * 0.35 - mx * 0.4;
    backdrop.position.y = Math.cos(t * 0.25) * 0.25 + my * 0.3;

    renderer.render(scene, camera);
  }

  if (reduce) {
    star.rotation.set(0.12, 0.5, 0.04);
    renderer.render(scene, camera);
    addEventListener('resize', () => renderer.render(scene, camera));
  } else {
    renderer.setAnimationLoop(() => { if (visible) frame(); });
  }
  host.classList.add('ready');
}
