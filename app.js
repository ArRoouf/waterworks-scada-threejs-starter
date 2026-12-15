import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// Pump station layout. Positions in metres, floor at y=0.
// Pump station layout — one DN200 header running along +X at centre height y=0.11.
// Models are authored in metres with pipe axis on +X and centre at y=0/-0.11.
const Y_C = 0.11;

const UNITS = [
  { id: 'PMP-CEN-01', name: 'Centrifugal Pump A', file: './models/01_Centrifugal_Pump.glb',
    pos: [-1.95, 0, 0], telemetry: { Flow: '148.2 m3/h', Head: '42.6 m', Power: '22.4 kW', Health: '98.7%' } },
  { id: 'VLV-BFL-01', name: 'Butterfly Valve — Suction Isolation', file: './models/20_Butterfly_Valve_Lever.glb',
    pos: [-1.42, Y_C, 0], telemetry: { Position: 'OPEN 75%', Actuator: 'LEVER', Health: '97.6%' } },
  { id: 'STR-YER-01', name: 'Y-Strainer', file: './models/23_Y_Strainer.glb',
    pos: [-1.06, Y_C, 0], telemetry: { DeltaP: '0.18 bar', Mesh: 'CLEAN', Health: '94.8%' } },
  { id: 'FLW-MET-01', name: 'Bulk Water Meter', file: './models/02_Bulk_Water_Meter.glb',
    pos: [-0.22, Y_C, 0], telemetry: { Total: '1,284,930 m3', Rate: '148.2 m3/h', Health: '99.4%' } },
  { id: 'VLV-GAT-01', name: 'Gate Valve — Discharge', file: './models/03_Gate_Valve.glb',
    pos: [0.16, Y_C, 0], telemetry: { Position: 'OPEN 100%', Turns: '12.0', Health: '96.2%' } },
];

const PIPE = { file: './models/04_Straight_Pipe.glb', rot: [0, Math.PI / 2, 0], pos: [-0.05, 0.176, 0] };

const canvas = document.getElementById('scada-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#10171c');
scene.fog = new THREE.Fog('#10171c', 4.5, 9.0);

const camera = new THREE.PerspectiveCamera(40, 1, 0.02, 30);
camera.position.set(0.62, 1.42, 2.52);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(-0.65, 0.30, 0);
controls.maxPolarAngle = Math.PI * 0.49;
controls.minDistance = 0.8;
controls.maxDistance = 6;

scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x18232b, 1.15));
const key = new THREE.DirectionalLight(0xffffff, 2.0);
key.position.set(2.4, 3.2, 1.8);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 0.5; key.shadow.camera.far = 12;
key.shadow.camera.left = -3; key.shadow.camera.right = 3;
key.shadow.camera.top = 3; key.shadow.camera.bottom = -3;
scene.add(key);
const rim = new THREE.DirectionalLight(0x4fc3f7, 0.75);
rim.position.set(-2.2, 1.4, -2.0);
scene.add(rim);

// Floor + slab markings
const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 4.6), new THREE.MeshStandardMaterial({ color: '#253038', roughness: 0.92, metalness: 0.04 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const grid = new THREE.GridHelper(8, 32, 0x3f4d57, 0x2b353d);
grid.position.y = 0.002;
grid.material.transparent = true;
grid.material.opacity = 0.5;
scene.add(grid);

// Equipment skid outline
const skidShape = new THREE.Shape();
skidShape.moveTo(-2.45, -0.42); skidShape.lineTo(1.30, -0.42);
skidShape.lineTo(1.30, 0.42); skidShape.lineTo(-2.45, 0.42); skidShape.lineTo(-2.45, -0.42);
const skidPts = skidShape.getPoints();
const skidGeo = new THREE.BufferGeometry().setFromPoints(skidPts.map(p => new THREE.Vector3(p.x, 0.004, p.y)));
scene.add(new THREE.Line(skidGeo, new THREE.LineBasicMaterial({ color: 0xffa94d })));

const loader = new GLTFLoader();
const loadedGroups = [];
let selectedId = UNITS[0].id;
let wireframe = false;
let simRunning = true;

function buildStatusList() {
  const listEl = document.getElementById('unit-list');
  listEl.innerHTML = '';
  UNITS.forEach((unit) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'unit-btn';
    btn.dataset.id = unit.id;
    btn.innerHTML = `<span>${unit.name}</span><span class="unit-tag">${unit.id}</span>`;
    btn.addEventListener('click', () => selectUnit(unit));
    li.appendChild(btn);
    listEl.appendChild(li);
  });
}

function selectUnit(unit) {
  selectedId = unit.id;
  document.getElementById('unit-name').textContent = unit.name;
  document.getElementById('unit-id').textContent = `TAG: ${unit.id}`;
  const body = document.getElementById('unit-telemetry');
  body.innerHTML = '';
  Object.entries(unit.telemetry || {}).forEach(([k, v]) => {
    const row = document.createElement('div');
    row.className = 'tele-row';
    row.innerHTML = `<span>${k}</span><strong>${v}</strong>`;
    body.appendChild(row);
  });
  document.querySelectorAll('.unit-btn').forEach(b => {
    b.setAttribute('aria-current', b.dataset.id === unit.id ? 'true' : 'false');
  });
  highlight(unit.id);
}

function highlight(id) {
  loadedGroups.forEach(({ root, unit }) => {
    const on = unit.id === id;
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.userData.origMat) o.userData.origMat = o.material;
      if (on) {
        o.material = o.userData.origMat.clone();
        o.material.emissive = new THREE.Color(0x1a6fa8);
        o.material.emissiveIntensity = 0.55;
      } else {
        o.material = o.userData.origMat;
        if (o.material.emissive) o.material.emissiveIntensity = 0;
      }
    });
  });
}

function loadUnit(unit) {
  loader.load(unit.file, (gltf) => {
    const root = gltf.scene;
    root.position.set(...unit.pos);
    if (unit.rot) root.rotation.set(...unit.rot);
    root.userData.unit = unit;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(root);
    loadedGroups.push({ root, unit });
  });
}

UNITS.forEach(loadUnit);
buildStatusList();
selectUnit(UNITS[0]);

// Straight pipe spools bridging the gaps of the header run.
// Model is authored along +X from origin, length 0.5 -> shift by half its length.
const loaderSpools = [];
function spool(x, length, y = Y_C) {
  loader.load('./models/04_Straight_Pipe.glb', (g) => {
    const m = g.scene;
    m.scale.set(length / 0.5, 1, 1);
    m.position.set(x - length / 2, y, 0);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(m); loaderSpools.push(m);
  });
}
// gaps between inline equipment centres
spool(-1.72, 0.34);
spool(-0.44, 0.46);
spool(0.31, 0.30);
spool(0.72, 0.24);

// Outlet riser turning up at the end of the run
loader.load('./models/05_Elbow_90.glb', (g) => {
  const m = g.scene;
  m.position.set(0.84, Y_C, 0);
  m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(m); loaderSpools.push(m);
});


// ---- Auto-fit camera to the loaded assembly ----
function fitCamera() {
  if (loadedGroups.length < UNITS.length) { setTimeout(fitCamera, 250); return; }
  const box = new THREE.Box3();
  loadedGroups.forEach(({ root }) => box.expandByObject(root));
  loaderSpools.forEach((m) => box.expandByObject(m));
  if (box.isEmpty()) return;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const fov = camera.fov * Math.PI / 180;
  const aspect = camera.aspect;
  const dir = new THREE.Vector3(0.55, 0.62, 1.0).normalize();
  // Project the 8 bbox corners into camera space and solve the distance that just fits
  // both the horizontal and vertical half-angles. Bounding-sphere radius wastes frame on
  // long, flat layouts like a pipe header.
  const corners = [];
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));

  const tanV = Math.tan(fov / 2);
  const tanH = tanV * aspect;
  // Right/up basis of the view, so corners can be measured in screen axes.
  const fwd = dir.clone().negate();
  const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const upv = new THREE.Vector3().crossVectors(right, fwd);
  // Largest d such that every corner stays inside both half-angles:
  //   |right·rel| <= (d + fwd·rel) * tanH   ->   d >= |right·rel|/tanH - fwd·rel
  let dist = 0;
  for (const c of corners) {
    const rel = c.clone().sub(center);
    const f = rel.dot(fwd);
    dist = Math.max(dist,
      Math.abs(rel.dot(right)) / tanH - f,
      Math.abs(rel.dot(upv)) / tanV - f);
  }
  dist *= 1.08;
  camera.position.copy(center.clone().add(dir.clone().multiplyScalar(dist)));
  controls.target.copy(center);
  camera.near = dist / 100;
  camera.far = dist * 20;
  camera.updateProjectionMatrix();
  controls.update();
}
setTimeout(fitCamera, 1200);

// ---- Interaction ----
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;

canvas.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', (e) => {
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 5) return;
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(loadedGroups.map(g => g.root), true);
  if (!hits.length) return;
  let obj = hits[0].object;
  while (obj && !obj.userData.unit) obj = obj.parent;
  if (obj?.userData.unit) {
    selectUnit(obj.userData.unit);
    const btn = document.querySelector(`.unit-btn[data-id="${obj.userData.unit.id}"]`);
    if (btn) btn.scrollIntoView({ block: 'nearest' });
  }
});

// ---- Camera presets ----
document.querySelectorAll('[data-view]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const v = btn.dataset.view;
    if (v === 'iso') { camera.position.set(0.62, 1.42, 2.52); controls.target.set(-0.65, 0.30, 0); }
    if (v === 'front') { camera.position.set(-0.55, 0.45, 3.0); controls.target.set(-0.55, 0.22, 0); }
    if (v === 'top') { camera.position.set(-0.55, 3.8, 0.01); controls.target.set(-0.55, 0.05, 0); }
    if (v === 'pump') { camera.position.set(-1.1, 0.95, 1.5); controls.target.set(-1.85, 0.24, 0.1); }
  });
});

document.getElementById('btn-wire').addEventListener('click', (e) => {
  wireframe = !wireframe;
  e.currentTarget.setAttribute('aria-pressed', String(wireframe));
  loadedGroups.forEach(({ root }) => root.traverse((o) => { if (o.isMesh) o.material.wireframe = wireframe; }));
});

document.getElementById('btn-sim').addEventListener('click', (e) => {
  simRunning = !simRunning;
  e.currentTarget.setAttribute('aria-pressed', String(simRunning));
  document.getElementById('sim-led').classList.toggle('off', !simRunning);
});

// ---- Live telemetry simulation ----
const ALARM_POOL = [
  ['FLW-MET-01', 'Flow deviation 4.1% above setpoint'],
  ['STR-YER-01', 'Strainer differential pressure rising'],
  ['VLV-GAT-01', 'Valve position feedback lag 1.2 s']
];
let tick = 0;
function simulate() {
  if (!simRunning) return;
  tick += 1;
  const flow = (148.2 + Math.sin(tick / 26) * 4.6 + (Math.random() - 0.5) * 1.4).toFixed(1);
  const head = (42.6 + Math.cos(tick / 31) * 1.1).toFixed(1);
  const bar = (4.28 + Math.sin(tick / 22) * 0.16).toFixed(2);
  UNITS[0].telemetry.Flow = `${flow} m3/h`;
  UNITS[0].telemetry.Head = `${head} m`;
  UNITS[2].telemetry.Rate = `${flow} m3/h`;
  const gauge = UNITS.find(u => u.id === 'GAU-PRE-01');
  if (gauge) gauge.telemetry.Reading = `${bar} bar`;
  if (selectedId === 'PMP-CEN-01' || selectedId === 'FLW-MET-01' || selectedId === 'GAU-PRE-01') {
    selectUnit(UNITS.find(u => u.id === selectedId));
  }
  if (tick % 260 === 0) {
    const [tag, msg] = ALARM_POOL[Math.floor(Math.random() * ALARM_POOL.length)];
    addEvent(tag, msg, 'warn');
  }
  if (tick % 600 === 0) addEvent('SYS', 'Shift handover log written', 'ok');
}
setInterval(simulate, 1000);

function addEvent(tag, msg, kind = 'ok') {
  const ul = document.getElementById('event-log');
  const li = document.createElement('li');
  const t = new Date().toLocaleTimeString('en-GB', { hour12: false });
  li.className = kind;
  li.innerHTML = `<time>${t}</time><span class="ev-tag">${tag}</span><span>${msg}</span>`;
  ul.prepend(li);
  while (ul.children.length > 8) ul.lastChild.remove();
}
addEvent('SYS', 'Pump station runtime initialised', 'ok');

// ---- Sizing ----
let fitting = false;
const stage = document.getElementById('stage');
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (loadedGroups.length >= UNITS.length && !fitting) { fitting = true; fitCamera(); requestAnimationFrame(() => { fitting = false; }); }
}
new ResizeObserver(resize).observe(stage);
resize();

// ---- Frame loop ----
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = clock.getDelta();
  // Static equipment: SCADA units do not spin. Animation belongs to flow indicators only.
  controls.update();
  renderer.render(scene, camera);
}
frame();

// ---- Wire telemetry hooks (documented for buyers) ----
// Replace simulate() with a WebSocket / MQTT / REST feed:
//   ws.onmessage = (e) => { const d = JSON.parse(e.data);
//     UNITS.find(u => u.id === d.tag)?.telemetry && Object.assign(UNITS.find(u => u.id === d.tag).telemetry, d.values);
//     selectUnit(UNITS.find(u => u.id === d.tag)); };
window.SCADA = { UNITS, selectUnit, addEvent, setLive(fn) { liveFeed = fn; }, scene, camera, loadedGroups, controls, fitCamera };
let liveFeed = null;
setInterval(() => { if (liveFeed) liveFeed(UNITS, selectUnit, addEvent); }, 2000);
