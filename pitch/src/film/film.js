// "Один день помощи": a 33 s film rendered frame by frame. Everything is a pure
// function of time, so renderAt(t) always draws the same picture.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { C, ball, bench, box, character, cone, cyl, glow, group, mat, mesh, phone, rand, soft, spruce } from "./kit.js";

const W = 1920;
const H = 1080;
export const DURATION = 33;

const params = new URLSearchParams(location.search);
const LANG = params.get("lang") ?? "ru";
const PLAIN = params.has("plain"); // clean stills for the slide deck

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const range = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const out = (v) => 1 - Math.pow(1 - v, 3);
const lerp = THREE.MathUtils.lerp;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- renderer ---------- */

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("gl"), antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const camera = new THREE.PerspectiveCamera(30, W / H, 0.2, 500);
const target = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, target);
const renderPass = new RenderPass(new THREE.Scene(), camera);
const bokeh = new BokehPass(renderPass.scene, camera, { focus: 8, aperture: 0.0004, maxblur: 0.007 });
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.3, 0.55, 0.92);
composer.addPass(renderPass);
composer.addPass(bokeh);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- shared scenery ---------- */

function skyDome() {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 p; void main(){ float k = smoothstep(-0.02, 0.38, normalize(p).y); gl_FragColor = vec4(mix(bottom, top, k), 1.0); }",
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), material);
  dome.renderOrder = -1;
  return dome;
}

const dot = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.45, "rgba(255,255,255,0.75)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();

function particles(count, spread, size, color, opacity) {
  const base = [];
  for (let i = 0; i < count; i++) {
    base.push([(rand() - 0.5) * spread[0], rand() * spread[1], (rand() - 0.5) * spread[2], rand() * 6.28, 0.6 + rand() * 0.8]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ map: dot, size, color, transparent: true, opacity, depthWrite: false }),
  );
  points.frustumCulled = false;
  points.userData.fall = (t, speed) => {
    const p = geometry.attributes.position;
    base.forEach(([x, y, z, phase, k], i) => {
      const yy = (((y - t * speed * k) % spread[1]) + spread[1]) % spread[1];
      p.setXYZ(i, x + Math.sin(t * 0.7 + phase) * 0.25, yy, z + Math.cos(t * 0.5 + phase) * 0.2);
    });
    p.needsUpdate = true;
  };
  return points;
}

function sun(scene, color, intensity, position, half = 12) {
  const light = new THREE.DirectionalLight(color, intensity);
  light.position.copy(position);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  Object.assign(light.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 90 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.03;
  scene.add(light, light.target);
  return light;
}

function apartment(w, h, litShare, pos, wallHex) {
  const parts = [soft(w, h, 1.4, 0.06, wallHex, [0, h / 2, 0]), soft(w + 0.2, 0.18, 1.6, 0.05, C.slate, [0, h + 0.05, 0])];
  const lit = glow(C.lamp, 1.25);
  const cols = Math.floor((w - 0.6) / 1.1);
  for (let r = 0; r < Math.floor((h - 1.2) / 1.1); r++) {
    for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * 1.1;
      const y = 1.6 + r * 1.1;
      parts.push(box(0.66, 0.7, 0.05, C.white, [x, y, 0.7]));
      parts.push(box(0.56, 0.6, 0.06, rand() < litShare ? lit : mat("#41606a"), [x, y, 0.72]));
    }
  }
  return group(parts, pos);
}

/* ---------- set A: the cold courtyard ---------- */

const cold = (() => {
  const scene = new THREE.Scene();
  const sky = skyDome();
  sky.material.uniforms.top.value.set("#071722");
  sky.material.uniforms.bottom.value.set("#24424d");
  scene.add(sky);
  scene.fog = new THREE.Fog("#1d3842", 9, 34);
  scene.add(new THREE.HemisphereLight("#8fb4c6", "#122229", 0.9));
  sun(scene, "#9cc4dd", 1.1, V(-8, 12, 6), 9);
  const ground = mesh(new THREE.PlaneGeometry(80, 80), mat("#8fa6ac", { roughness: 1 }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  scene.add(ground);
  scene.add(apartment(9, 7.8, 0.4, [-5.6, 0, -11], "#5b7077"), apartment(7, 6.6, 0.45, [5.8, 0, -13], "#4f656d"));
  for (const [x, z, h] of [[-6.5, -5, 4.2], [-3.9, -7.5, 3.4], [3.6, -6, 4.6], [6.4, -4, 3.2], [1.4, -9, 3.8], [8.5, -8, 5], [-9, -2, 3.6], [4.8, 1.2, 1.5], [-4.6, 1.8, 1.2]]) {
    scene.add(spruce(x, z, h));
  }
  scene.add(bench([0, 0, -0.02]));
  // a single weak lamp
  scene.add(group([cyl(0.05, 0.08, 3.4, C.ink, [0, 1.7, 0]), ball(0.17, glow("#ffe0a8", 2.2), [0, 3.45, 0])], [-1.75, 0, -0.55]));
  const lamp = new THREE.PointLight("#ffd89a", 9, 8, 1.8);
  lamp.position.set(-1.55, 3.2, -0.1);
  scene.add(lamp);

  const grandma = character({ coat: C.plum, legs: C.woodDark, scarf: C.snow, sit: true, glasses: true, boots: C.woodDark });
  scene.add(grandma.root);
  const screen = new THREE.MeshBasicMaterial({ color: "#bfe6ff" });
  const handset = phone(screen);
  handset.position.set(0, 1.08, 0.52);
  handset.rotation.set(0.85, Math.PI, 0, "YXZ");
  scene.add(handset);
  const faceLight = new THREE.PointLight("#bfe2ff", 1.1, 2.2, 2);
  faceLight.position.set(0, 1.35, 0.7);
  scene.add(faceLight);
  scene.add(cyl(0.025, 0.025, 1.05, C.woodDark, [0.62, 0.52, 0.3], [0, 0, -0.14], 10));
  const snow = particles(2200, [26, 9, 20], 0.055, "#e8f4fa", 0.9);
  scene.add(snow);

  function update(t) {
    const sigh = ease(range(t, 2.6, 4.2));
    grandma.pose({
      left: [-0.14, 1.04, 0.5],
      right: [0.14, 1.04, 0.5],
      nod: 0.2 + sigh * 0.16,
      turn: Math.sin(t * 0.7) * 0.07,
      tilt: -sigh * 0.09,
      smile: -0.75,
      worry: 0.7 + sigh * 0.3,
      blink: Math.max(0, 1 - Math.abs(t - 1.7) / 0.09) + Math.max(0, 1 - Math.abs(t - 3.9) / 0.12),
    });
    grandma.root.position.y = Math.sin(t * 1.7) * 0.006;
    snow.userData.fall(t, 0.55);
    screen.color.set("#bfe6ff").multiplyScalar(1 - 0.55 * ease(range(t, 3.9, 4.7)));
    faceLight.intensity = 1.1 * (1 - 0.6 * ease(range(t, 3.9, 4.7)));
  }

  function shot(t) {
    const k = ease(range(t, 0, 5));
    camera.position.set(lerp(2.6, 0.9, k), lerp(3.1, 1.95, k), lerp(11.5, 5.1, k));
    camera.lookAt(0, lerp(1.7, 1.45, k), 0);
    return { focus: V(0, 1.6, 0.2), shiftX: 0.19, aperture: 0.0011, bloom: 0.55, exposure: 1.05 };
  }
  return { scene, update, shot, grandma };
})();

/* ---------- set B: the valley (the site's own models) ---------- */

const STOPS = [[0, 0, 0], [18, 0, -2.5], [36, 0, 0], [54, 0, -2.5]];

const LOOKS = {
  night: { top: "#031510", low: "#17463a", hemiSky: "#7fb6a6", hemiGround: "#0b2a20", hemi: 0.8, sun: "#a8cfe0", power: 0.6, glow: 1.7, bloom: 0.55 },
  clinic: { top: "#b3d7da", low: "#f0f6f1", hemiSky: "#f0f9f7", hemiGround: "#557a6a", hemi: 1.35, sun: "#ffe6bd", power: 2.3, glow: 0.9, bloom: 0.1 },
  grocery: { top: "#9fccd9", low: "#e9f4f2", hemiSky: "#f2fbff", hemiGround: "#5c8272", hemi: 1.45, sun: "#ffffff", power: 2.4, glow: 0.8, bloom: 0.08 },
  tech: { top: "#8fbcae", low: "#f6dfae", hemiSky: "#f7ecd2", hemiGround: "#4a6b58", hemi: 1.15, sun: "#ffc274", power: 2.4, glow: 0.9, bloom: 0.1 },
  lesson: { top: "#041a14", low: "#0f4435", hemiSky: "#7fb6a6", hemiGround: "#0b2a20", hemi: 0.95, sun: "#a8cfe0", power: 0.75, glow: 1.0, bloom: 0.22 },
};

const valley = (() => {
  const scene = new THREE.Scene();
  const sky = skyDome();
  scene.add(sky);
  scene.fog = new THREE.Fog("#ffffff", 40, 150);
  const hemi = new THREE.HemisphereLight();
  scene.add(hemi);
  const key = sun(scene, "#ffffff", 2, V(10, 20, 14), 17);
  const lamp = new THREE.PointLight("#ffbf6b", 0, 11, 1.7);
  lamp.position.set(STOPS[3][0] - 0.6, 2.1, STOPS[3][2] + 1.5);
  scene.add(lamp);
  const glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const lit = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
  const land = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide });
  const anim = {};

  // the amber thread, redrawn brighter so it can travel
  const path = new THREE.CatmullRomCurve3(
    [[-22, 7], [-9, 5.5], [0, 3.2], [9, 4.4], [18, 0.8], [27, 4.2], [36, 3.2], [45, 4.4], [54, 0.8], [66, 4], [82, 2]].map(([x, z]) => V(x, 0, z)),
  );
  const points = path.getPoints(420);
  for (const p of points) {
    const r = Math.min(...STOPS.map(([x, , z]) => Math.hypot(p.x - x, p.z - z)));
    p.y = 0.1 - 0.42 * clamp((r - 4.7) / 0.6);
  }
  const threadCurve = new THREE.CatmullRomCurve3(points);
  const thread = new THREE.Mesh(new THREE.TubeGeometry(threadCurve, 900, 0.11, 8), glow("#ffb347", 2.1));
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: new THREE.Color("#ffd08a").multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false }));
  spark.scale.setScalar(1.15);
  scene.add(thread, spark);

  const stars = particles(420, [220, 50, 20], 0.55, "#dff5ee", 0.9);
  stars.position.set(27, 22, -95);
  stars.material.fog = false;
  stars.userData.fall(0, 0);
  scene.add(stars);

  async function load() {
    const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath("/web/public/draco/"));
    const names = ["world", "clinic", "grocery", "tech", "lesson"];
    const files = await Promise.all(names.map((n) => loader.loadAsync(`/web/public/models/${n}.glb`)));
    files.forEach(({ scene: root }, i) => {
      root.traverse((node) => {
        if (!node.isMesh) return;
        const isGlow = node.name.startsWith("glow");
        node.material = isGlow ? glowMaterial : i === 0 ? land : lit;
        node.castShadow = !isGlow && i !== 0;
        node.receiveShadow = !isGlow;
        const k = node.name.split("_")[1];
        if (k) anim[k] = [...(anim[k] ?? []), { node, home: node.position.clone() }];
      });
      if (i > 0) root.position.set(...STOPS[i - 1]);
      scene.add(root);
    });
  }

  function light(name, stop) {
    const look = LOOKS[name];
    sky.material.uniforms.top.value.set(look.top);
    sky.material.uniforms.bottom.value.set(look.low);
    scene.fog.color.set(look.low);
    hemi.color.set(look.hemiSky);
    hemi.groundColor.set(look.hemiGround);
    hemi.intensity = look.hemi;
    key.color.set(look.sun);
    key.intensity = look.power;
    key.target.position.set(stop[0], 0, stop[2]);
    key.position.set(stop[0] - 11, 18, stop[2] + 13);
    glowMaterial.color.setScalar(look.glow);
    lamp.intensity = name === "lesson" ? 13 : 0;
    stars.visible = name === "night" || name === "lesson";
    return look.bloom;
  }

  function threadTo(share, sparkle) {
    const total = thread.geometry.index.count;
    thread.geometry.setDrawRange(0, Math.floor((total * share) / 48) * 48);
    spark.visible = sparkle && share > 0.001 && share < 0.999;
    spark.position.copy(threadCurve.getPointAt(clamp(share)));
  }

  function move(key, arrive, time) {
    for (const { node, home } of anim[key] ?? []) {
      const away = 1 - arrive;
      if (key === "car") node.position.set(home.x + away * 6, home.y + Math.sin(time * 9) * 0.006, home.z + away * 1.7);
      if (key === "walker") node.position.set(home.x + away * 2.6, home.y + (away > 0.03 ? Math.abs(Math.sin(time * 7)) * 0.08 : 0), home.z + away * 1.2);
      if (key === "phone") {
        node.position.set(home.x, home.y - away * 1.1 + Math.sin(time * 1.3) * 0.07, home.z);
        node.rotation.y = Math.sin(time * 0.8) * 0.12 + away * 2.4;
        node.scale.setScalar(0.55 + arrive * 0.4);
      }
      if (key === "bubbleA" || key === "bubbleB") {
        const late = key === "bubbleB" ? 0.6 : 0.25;
        node.position.set(home.x, home.y + Math.sin(time * 1.6 + late * 5) * 0.09, home.z);
        const pop = clamp(arrive * 1.7 - late);
        node.scale.setScalar(Math.max(0.001, pop * (1 + 0.25 * Math.sin(pop * Math.PI))));
      }
    }
  }

  /** 12–22 s: four shots, 2.5 s each, every one with its own camera move. */
  function montage(t) {
    const i = clamp(Math.floor((t - 12) / 2.5), 0, 3);
    const u = (t - 12 - i * 2.5) / 2.5;
    const k = ease(clamp(u));
    const [x, , z] = STOPS[i];
    const name = ["clinic", "grocery", "tech", "lesson"][i];
    const strength = light(name, STOPS[i]);
    threadTo(1, false);
    const arrive = ease(range(u, 0.02, 0.66));
    for (const key of ["car", "walker", "phone", "bubbleA", "bubbleB"]) move(key, arrive, t);
    let look;
    if (i === 0) {
      look = V(x - 0.2, 1.45, z);
      camera.position.set(x + lerp(7, 1.2, k), lerp(5.2, 2.7, k), z + lerp(14.5, 9.6, k));
    } else if (i === 1) {
      look = V(x + 0.1, 1.7, z - 0.4);
      const a = lerp(-0.62, 0.2, k);
      camera.position.set(x + Math.sin(a) * 12.4, lerp(4.6, 3, k), z + Math.cos(a) * 12.4);
    } else if (i === 2) {
      look = V(x + lerp(-0.7, 0.4, k), 1.75, z - 0.3);
      camera.position.set(x + lerp(-5.5, 3, k), lerp(2.5, 3.4, k), z + lerp(11.6, 10.4, k));
    } else {
      look = V(x, 1.75, z - 0.5);
      camera.position.set(x + lerp(2.4, -1.1, k), lerp(5, 2.6, k), z + lerp(15, 9, k));
    }
    camera.lookAt(look);
    stars.position.x = 27;
    return { focus: look, shiftX: 0.07, aperture: 0.00022, bloom: strength, exposure: 1 };
  }

  /** 5–12 s: the town before dawn while the thread crosses it. */
  function wake(t) {
    const k = ease(range(t, 5, 12));
    const strength = light("night", [lerp(0, 18, k), 0, 0]);
    threadTo(ease(range(t, 5.1, 11.8)) * 0.72, true);
    for (const key of ["car", "walker", "phone", "bubbleA", "bubbleB"]) move(key, 1, t);
    camera.position.set(lerp(-9, 12, k), lerp(8, 13, k), lerp(25, 33, k));
    const look = V(lerp(3, 17, k), 1, lerp(-6, -12, k));
    camera.lookAt(look);
    return { focus: look, shiftX: 0, aperture: 0.00012, bloom: strength, exposure: 0.92 };
  }

  /** 28–33 s: crane up from the last lesson to the whole city and the Alatau. */
  function finale(t) {
    const k = out(range(t, 28, 32.4));
    const strength = light("lesson", [36, 0, 0]);
    threadTo(1, false);
    for (const key of ["car", "walker", "phone", "bubbleA", "bubbleB"]) move(key, 1, t);
    camera.position.set(lerp(46, 27, k), lerp(5, 17, k), lerp(15, 37, k));
    camera.lookAt(lerp(50, 27, k), lerp(2, 8.5, k), lerp(-8, -45, k));
    return { focus: V(30, 5, -20), shiftX: 0, aperture: 0, bloom: strength + 0.12, exposure: 1.45 };
  }

  return { scene, load, montage, wake, finale };
})();

/* ---------- set C: the doorstep, golden hour ---------- */

const door = (() => {
  const scene = new THREE.Scene();
  const sky = skyDome();
  sky.material.uniforms.top.value.set("#6f9c93");
  sky.material.uniforms.bottom.value.set("#f4d49a");
  scene.add(sky);
  scene.fog = new THREE.Fog("#e9c98f", 10, 40);
  scene.add(new THREE.HemisphereLight("#f2f2e6", "#4a6152", 1.0));
  sun(scene, "#ffd3a3", 2.2, V(7, 7, 7), 7);
  scene.add(mesh(new THREE.PlaneGeometry(60, 60), mat("#cdd8c9", { roughness: 1 }), [0, 0, 0], [-Math.PI / 2, 0, 0]));

  // house front with a warm open door
  scene.add(soft(5.2, 5.4, 0.8, 0.08, "#e4e9e2", [-0.4, 2.7, -3.1]));
  scene.add(box(1.25, 2.45, 0.1, C.forestDeep, [0, 1.22, -2.68]));
  scene.add(box(1.0, 2.2, 0.06, glow("#ffc36a", 0.9), [0, 1.14, -2.62]));
  scene.add(soft(1.9, 0.14, 0.9, 0.05, C.forest, [0, 2.62, -2.35]));
  for (const x of [-2.1, 1.55]) {
    for (const y of [2.1, 3.9]) {
      scene.add(box(0.95, 1.05, 0.08, C.white, [x, y, -2.68]), box(0.8, 0.9, 0.09, glow(C.lamp, 0.8), [x, y, -2.66]), box(0.05, 0.9, 0.1, C.white, [x, y, -2.64]));
    }
  }
  const porch = new THREE.PointLight("#ffbf6b", 4, 6, 1.8);
  porch.position.set(0, 2.2, -1.9);
  scene.add(porch);
  for (const [x, z, h] of [[-4.4, -2, 3.8], [3.5, -2.6, 4.4], [5.4, -5, 5.2], [-6.5, -6, 4.6], [-3.4, -7, 5], [2.2, -8, 4], [6.8, -1, 2.6]]) {
    scene.add(spruce(x, z, h));
  }

  const grandma = character({ coat: C.plum, legs: C.woodDark, scarf: C.snow, glasses: true, boots: C.woodDark });
  grandma.root.position.set(-0.78, 0, 0);
  grandma.root.rotation.y = 0.68;
  grandma.root.scale.setScalar(0.93);
  const volunteer = character({ coat: C.forest, legs: C.slate, hair: C.hair });
  volunteer.root.position.set(0.8, 0, 0);
  volunteer.root.rotation.y = -0.68;
  scene.add(grandma.root, volunteer.root);

  // her phone: the QR is drawn on a canvas so the scan can sweep across it
  const canvas = document.createElement("canvas");
  canvas.width = 440;
  canvas.height = 800;
  const g = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const hers = phone(new THREE.MeshBasicMaterial({ map: texture, color: "#d4d8d5", toneMapped: false }));
  const his = phone(new THREE.MeshBasicMaterial({ color: "#274b40" }));
  scene.add(hers, his);

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.035, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: "#ffbd5e", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(beam);
  const motes = particles(260, [9, 5, 6], 0.045, "#ffdc9e", 0.8);
  scene.add(motes);

  let matrix = null;
  function drawScreen(scan, done) {
    g.fillStyle = done > 0.5 ? "#0f5c45" : "#fbfcfb";
    g.fillRect(0, 0, 440, 800);
    g.textAlign = "center";
    g.fillStyle = done > 0.5 ? "#f4f7f5" : "#0f5c45";
    g.font = "700 58px Unbounded";
    g.fillText("Qoldau", 220, 120);
    if (done > 0.5) {
      const pop = out(clamp((done - 0.5) * 2));
      g.strokeStyle = "#e8ab4f";
      g.lineWidth = 30;
      g.lineCap = g.lineJoin = "round";
      g.beginPath();
      g.arc(220, 430, 150 * pop, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = "#f4f7f5";
      g.beginPath();
      g.moveTo(150, 435);
      g.lineTo(205, 490);
      g.lineTo(300, 375);
      g.stroke();
      return;
    }
    const size = matrix.size;
    const cell = 360 / size;
    g.fillStyle = "#12201a";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (matrix.data[r * size + c]) g.fillRect(40 + c * cell, 250 + r * cell, cell + 0.6, cell + 0.6);
      }
    }
    if (scan > 0 && scan < 1) {
      const y = 250 + 360 * (0.5 - 0.5 * Math.cos(scan * Math.PI * 3));
      g.fillStyle = "rgba(201,120,26,0.3)";
      g.fillRect(30, y - 34, 380, 34);
      g.fillStyle = "#e8941f";
      g.fillRect(30, y, 380, 10);
    }
  }

  function update(t) {
    const raise = ease(range(t, 22.2, 23.2));
    const lower = ease(range(t, 26.1, 26.9));
    const lift = raise * (1 - lower);
    const scan = range(t, 23.5, 25.2);
    const done = range(t, 25.2, 25.8);
    const warm = ease(range(t, 25.4, 26.3));
    const nodding = t > 26.4 ? Math.sin(range(t, 26.4, 27.6) * Math.PI * 4) * 0.07 : 0;

    const herHand = lerp(1.0, 1.36, lift);
    const hisHand = lerp(0.95, 1.42, lift);
    // after the check her free hand finds his
    grandma.pose({
      left: [-0.13, herHand - 0.1, lerp(0.42, 0.62, lift)],
      right: warm > 0 ? [lerp(0.13, 0.62, warm), lerp(herHand - 0.1, 1.12, warm), lerp(lerp(0.42, 0.62, lift), 0.5, warm)] : [0.13, herHand - 0.1, lerp(0.42, 0.62, lift)],
      nod: lerp(0.1, -0.02, warm) + nodding,
      turn: 0.1,
      tilt: -0.07 * warm,
      smile: lerp(0.25, 1, warm),
      blink: Math.max(0, 1 - Math.abs(t - 23.1) / 0.1) + warm * 0.18 + Math.max(0, 1 - Math.abs(t - 27.1) / 0.12),
    });
    volunteer.pose({
      left: warm > 0 ? [lerp(-0.1, -0.55, warm), lerp(hisHand - 0.12, 1.08, warm), lerp(lerp(0.4, 0.6, lift), 0.52, warm)] : [-0.1, hisHand - 0.12, lerp(0.4, 0.6, lift)],
      right: [0.12, hisHand - 0.12, lerp(0.4, 0.6, lift)],
      nod: lerp(0.08, 0.02, warm) - nodding,
      turn: -0.1,
      smile: lerp(0.6, 1, warm),
      blink: Math.max(0, 1 - Math.abs(t - 24.4) / 0.1) + warm * 0.12,
    });

    grandma.root.updateMatrixWorld(true);
    volunteer.root.updateMatrixWorld(true);
    const a = grandma.root.localToWorld(V(0, herHand + 0.04, lerp(0.46, 0.66, lift)));
    const b = volunteer.root.localToWorld(V(0.02, hisHand + 0.02, lerp(0.44, 0.64, lift)));
    hers.position.copy(a);
    hers.rotation.set(-0.08, 0.72, 0, "YXZ");
    his.position.copy(b);
    his.rotation.set(0, -2.15, 0, "YXZ");

    const dir = a.clone().sub(b);
    beam.position.copy(b).addScaledVector(dir, 0.5);
    beam.scale.set(1, dir.length(), 1);
    beam.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    beam.material.opacity = 0.22 * Math.sin(Math.PI * scan) * (scan < 1 ? 1 : 0);

    drawScreen(scan, done);
    texture.needsUpdate = true;
    motes.userData.fall(t, -0.12);
  }

  function shot(t) {
    if (t >= 23.9 && t < 25.8) {
      // insert: the screen itself
      const k = ease(range(t, 23.9, 25.8));
      const normal = V(0, 0, 1).applyQuaternion(hers.quaternion);
      const eye = hers.position.clone().addScaledVector(normal, lerp(1.42, 1.12, k));
      eye.y += 0.05;
      camera.position.copy(eye);
      camera.lookAt(hers.position);
      beam.visible = false;
      return { focus: hers.position, shiftX: 0, aperture: 0.004, bloom: 0, exposure: 0.95 };
    }
    beam.visible = true;
    const late = t >= 25.8;
    const k = ease(late ? range(t, 25.8, 28) : range(t, 22, 23.9));
    const look = V(0, late ? 1.5 : 1.4, 0.1);
    camera.position.set(late ? lerp(-0.7, 0.5, k) : lerp(1.7, 0.7, k), late ? 1.85 : lerp(2.3, 1.95, k), late ? lerp(4.9, 4.4, k) : lerp(7.2, 5.6, k));
    camera.lookAt(look);
    return { focus: look, shiftX: 0, aperture: 0.0016, bloom: 0.14, exposure: 0.92 };
  }

  return { scene, update, shot, setMatrix: (m) => (matrix = m) };
})();

/* ---------- titles ---------- */

const ui = document.getElementById("ui");
const el = (cls, html, parent = ui) => {
  const node = document.createElement("div");
  node.className = cls;
  if (html !== undefined) node.innerHTML = html;
  parent.appendChild(node);
  return node;
};
const show = (node, opacity, y = 0, blur = 0) => {
  node.style.opacity = String(opacity);
  node.style.visibility = opacity <= 0.001 ? "hidden" : "visible";
  node.style.transform = `translateY(${y}px)`;
  node.style.filter = blur > 0.05 ? `blur(${blur}px)` : "none";
};

let titles;
function build(s) {
  const shade = el("shade");
  const chat = el("chat");
  const need = [s.need, true];
  const messages = [need, ...s.chat.map((m) => [m, false])].map(([[text, from], urgent], i) => {
    const node = el(`msg${urgent ? " urgent" : ""}`, `<b>${from}</b><span>${text}</span>`, chat);
    return { node, at: [0.3, 1.0, 1.45, 1.85, 2.2, 2.52, 2.82, 3.1][i] };
  });
  const alone = el("alone", s.alone);

  const brand = el("brand", "Qoldau");
  const keys = ["time", "district", "category", "urgency"];
  const sentence = el("sentence");
  // split into letters so the sentence can be typed; marked parts light up later
  const chars = [];
  for (const piece of s.sentence.split(/(\{\w+\})/).filter(Boolean)) {
    const key = piece.match(/^\{(\w+)\}$/)?.[1];
    const text = key ? s.parts[key] : piece;
    const holder = key ? el(`mark ${key}`, "", sentence) : sentence;
    if (key) holder.style.display = "inline";
    for (const word of text.split(/(\s+)/).filter(Boolean)) {
      const wrap = document.createElement("span");
      wrap.style.whiteSpace = /^\s+$/.test(word) ? "pre-wrap" : "nowrap";
      for (const ch of word) {
        const c = document.createElement("i");
        c.textContent = ch;
        wrap.appendChild(c);
        chars.push(c);
      }
      holder.appendChild(wrap);
    }
  }
  const marks = Object.fromEntries(keys.map((k) => [k, sentence.querySelector(`.mark.${k}`)]));
  const slotRow = el("slots");
  const slots = ["category", "urgency", "district", "time"].map((k) => ({
    key: k,
    node: el(`slot ${k}`, `<small>${s.slots[k][0]}</small><strong>${s.slots[k][1]}</strong>`, slotRow),
  }));

  const scene = el("scene-title", "<time></time><h2></h2>");
  const scan = el("caption", s.scan);
  const verified = el("caption done", s.verified);
  const end = el("end", `<h1>Qoldau</h1><p>${s.slogan}</p><small>Case 4</small><small>Tech QyzPU Niğde Hack</small>`);
  const vignette = el("vignette");
  const fade = el("fade");
  titles = { shade, chat, messages, alone, brand, sentence, chars, marks, slots, slotRow, scene, scan, verified, end, vignette, fade, s };
}

function drawTitles(t) {
  const u = titles;
  const s1 = t < 5;
  show(u.chat, s1 ? 1 - 0.82 * ease(range(t, 3.45, 3.95)) : 0);
  u.messages.forEach((m, i) => {
    // newer messages arrive on top and push the older ones down into the dark
    const depth = u.messages.slice(i + 1).reduce((sum, later) => sum + out(range(t, later.at, later.at + 0.3)), 0);
    const enter = out(range(t, m.at, m.at + 0.3));
    show(m.node, enter * Math.max(0.16, 1 - depth * 0.12), 84 + depth * 134 - (1 - enter) * 40, depth * 0.55);
  });
  show(u.alone, s1 ? ease(range(t, 3.55, 4.15)) : 0, (1 - out(range(t, 3.55, 4.35))) * 28);

  const s2 = t >= 5 && t < 12;
  show(u.brand, s2 ? ease(range(t, 5.25, 5.9)) : 0, (1 - out(range(t, 5.25, 6.1))) * 40);
  const typed = Math.floor(range(t, 5.9, 7.7) * u.chars.length);
  u.chars.forEach((c, i) => (c.style.opacity = i < typed ? "1" : "0"));
  show(u.sentence, s2 ? 1 : 0);
  u.slots.forEach(({ key, node }, i) => {
    const at = 8.05 + i * 0.6;
    const k = out(range(t, at + 0.15, at + 0.65));
    u.marks[key].classList.toggle("on", t >= at);
    show(node, s2 ? k : 0, (1 - k) * -90);
  });

  const s3 = t >= 12 && t < 22;
  const i = clamp(Math.floor((t - 12) / 2.5), 0, 3);
  const local = t - 12 - i * 2.5;
  u.scene.querySelector("time").textContent = ["08:00", "13:00", "17:00", "20:00"][i];
  u.scene.querySelector("h2").textContent = u.s.scenes[i];
  u.scene.classList.toggle("light", i < 3);
  show(u.scene, s3 ? ease(range(local, 0.12, 0.5)) * (1 - ease(range(local, 2.3, 2.5))) : 0, (1 - out(range(local, 0.12, 0.7))) * 30);

  show(u.scan, ease(range(t, 23.1, 23.5)) * (1 - ease(range(t, 25.05, 25.25))));
  show(u.verified, ease(range(t, 25.5, 25.95)) * (1 - ease(range(t, 27.55, 27.85))), (1 - out(range(t, 25.5, 26.1))) * 30);

  const end = ease(range(t, 29, 30));
  show(u.end, end, (1 - out(range(t, 29, 30.6))) * 44);

  // one darkening plate behind whatever text is on screen
  const shade = s1 ? ["left", 0.5] : s2 ? ["all", 0.52 * ease(range(t, 5.4, 6.2))] : t >= 29 ? ["all", 0.2 * end] : ["all", 0];
  u.shade.className = `shade ${shade[0]}`;
  u.shade.style.opacity = String(shade[1]);

  const dip = (at, before, after) => (t < at ? ease(range(t, at - before, at)) : 1 - ease(range(t, at, at + after)));
  const dark = Math.max(1 - ease(range(t, 0, 0.7)), dip(5, 0.45, 0.55), dip(22, 0.3, 0.45), dip(28, 0.35, 0.55));
  const light = dip(12, 0.3, 0.4);
  u.fade.style.background = light > dark ? "#f4f7f5" : "#04140f";
  u.fade.style.opacity = String(Math.max(dark, light));
}

/* ---------- frame ---------- */

function renderAt(t) {
  let set;
  let view;
  if (t < 5) {
    set = cold;
    cold.update(t);
    view = cold.shot(t);
  } else if (t < 12) {
    set = valley;
    view = valley.wake(t);
  } else if (t < 22) {
    set = valley;
    view = valley.montage(t);
  } else if (t < 28) {
    set = door;
    door.update(t);
    view = door.shot(t);
  } else {
    set = valley;
    view = valley.finale(t);
  }
  const shiftX = PLAIN && params.has("shift") ? Number(params.get("shift")) : view.shiftX;
  camera.setViewOffset(W, H, -shiftX * W, 0, W, H);
  camera.updateMatrixWorld();
  renderPass.scene = set.scene;
  bokeh.scene = set.scene;
  bokeh.enabled = view.aperture > 0;
  bokeh.uniforms.focus.value = camera.position.distanceTo(view.focus);
  bokeh.uniforms.aperture.value = view.aperture;
  bloom.strength = view.bloom;
  renderer.toneMappingExposure = view.exposure;
  composer.render();
  if (!PLAIN) drawTitles(t);
}

async function main() {
  const [all, matrix] = await Promise.all([
    fetch("/pitch/src/strings.json").then((r) => r.json()),
    fetch("/pitch/src/film/qr.json").then((r) => r.json()),
  ]);
  const s = all[LANG].film;
  const sample = JSON.stringify(s) + "QoldauNiğde Case Tech QyzPU Hack 0123456789:";
  await Promise.all(
    ["300", "400", "600", "700"].flatMap((w) => [document.fonts.load(`${w} 40px Unbounded`, sample), document.fonts.load(`${w} 40px Manrope`, sample)]),
  );
  door.setMatrix(matrix);
  await valley.load();
  if (!PLAIN) build(s);
  document.documentElement.lang = LANG;
  window.renderAt = renderAt;
  renderAt(0);
  window.ready = true;
}

main().catch((e) => {
  window.failed = String(e.stack ?? e);
  console.error(e);
});
