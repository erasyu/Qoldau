/**
 * Builds the landing-page dioramas as vertex-coloured, Draco-compressed GLB files.
 * No textures and no third-party assets: edit this file, then run `npm run models`.
 *
 * Node naming read by src/components/film/film-canvas.tsx:
 *   base           lit, static
 *   glow           unlit (windows, lamps, screens)
 *   anim_<name>    lit, moves at runtime
 *   glow_<name>    unlit, moves at runtime
 */
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRDracoMeshCompression } from "@gltf-transform/extensions";
import { dedup, draco, weld } from "@gltf-transform/functions";
import draco3d from "draco3dgltf";
import { copyFileSync, mkdirSync, statSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(ROOT, "public/models");

const C = {
  forest: "#0f5c45",
  forestDeep: "#0a3b2d",
  spruce: "#1d5a45",
  spruceDark: "#14473a",
  sage: "#8fb3a0",
  meadow: "#b7cfbd",
  island: "#d3e0d4",
  snow: "#f4f7f5",
  rock: "#6f8c84",
  rockFar: "#8fa9a6",
  amber: "#c9781a",
  amberLight: "#e8ab4f",
  lamp: "#ffd588",
  wood: "#8a6a4c",
  woodDark: "#5d4532",
  ink: "#12201a",
  white: "#ffffff",
  skin: "#d9a67e",
  skinDeep: "#b98260",
  hair: "#2b2320",
  grey: "#c4ccc8",
  slate: "#4a5c54",
  red: "#b2462f",
  teal: "#2f7f86",
  sky: "#9cc8cc",
  apple: "#b93a2b",
  bread: "#d29a52",
  paper: "#fbfcfb",
};

/* ---------- geometry helpers ---------- */

// Deterministic noise so rebuilds are byte-stable.
let seed = 7;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function paint(geometry, hex) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute("uv");
  const color = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) color.toArray(arr, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

function place(g, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], scale) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(...(scale ?? [1, 1, 1])),
  );
  return g.applyMatrix4(m);
}

const box = (w, h, d, hex, pos, rot) => place(paint(new THREE.BoxGeometry(w, h, d), hex), pos, rot);
const soft = (w, h, d, r, hex, pos, rot) =>
  place(paint(new RoundedBoxGeometry(w, h, d, 3, r), hex), pos, rot);
const cyl = (rt, rb, h, hex, pos, rot, seg = 16) =>
  place(paint(new THREE.CylinderGeometry(rt, rb, h, seg), hex), pos, rot);
const cone = (r, h, hex, pos, rot, seg = 7) =>
  place(paint(new THREE.ConeGeometry(r, h, seg), hex), pos, rot);
const ball = (r, hex, pos, scale, ws = 18, hs = 14) =>
  place(paint(new THREE.SphereGeometry(r, ws, hs), hex), pos, [], scale);
const capsule = (r, len, hex, pos, rot) =>
  place(paint(new THREE.CapsuleGeometry(r, len, 4, 12), hex), pos, rot);

/** Capsule stretched between two points: arms and legs. */
function limb(a, b, r, hex) {
  const from = new THREE.Vector3(...a);
  const to = new THREE.Vector3(...b);
  const dir = to.clone().sub(from);
  const len = dir.length();
  const g = paint(new THREE.CapsuleGeometry(r, len, 4, 10), hex);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  g.applyQuaternion(q);
  const mid = from.add(to).multiplyScalar(0.5);
  return g.translate(mid.x, mid.y, mid.z);
}

/** Move/rotate a whole list of parts as one prop. */
function group(parts, pos, rot, s = 1) {
  return parts.map((p) => place(p, pos, rot, [s, s, s]));
}

/**
 * A toy-like person. Faces +z. Height ≈ 2.
 * arms: [leftHandPos, rightHandPos]
 */
function person({
  coat,
  legs = C.slate,
  skin = C.skin,
  hair = C.hair,
  scarf,
  cap,
  sit = false,
  arms,
  small = 1,
}) {
  const parts = [];
  const hip = sit ? 0.62 : 0.8;
  if (sit) {
    parts.push(limb([-0.16, hip, 0], [-0.18, hip, 0.5], 0.13, legs));
    parts.push(limb([0.16, hip, 0], [0.18, hip, 0.5], 0.13, legs));
    parts.push(limb([-0.18, hip, 0.5], [-0.18, 0.1, 0.55], 0.11, legs));
    parts.push(limb([0.18, hip, 0.5], [0.18, 0.1, 0.55], 0.11, legs));
  } else {
    parts.push(limb([-0.15, hip, 0], [-0.17, 0.12, 0], 0.12, legs));
    parts.push(limb([0.15, hip, 0], [0.17, 0.12, 0], 0.12, legs));
    parts.push(soft(0.24, 0.14, 0.36, 0.06, C.ink, [-0.17, 0.07, 0.07]));
    parts.push(soft(0.24, 0.14, 0.36, 0.06, C.ink, [0.17, 0.07, 0.07]));
  }
  // torso: tapered coat
  parts.push(cyl(0.25, 0.37, 0.72, coat, [0, hip + 0.34, 0]));
  parts.push(ball(0.25, coat, [0, hip + 0.7, 0], [1, 0.7, 1]));
  const shoulder = hip + 0.64;
  const [lh, rh] = arms ?? [
    [-0.44, hip + 0.05, 0.04],
    [0.44, hip + 0.05, 0.04],
  ];
  parts.push(limb([-0.28, shoulder, 0], lh, 0.095, coat));
  parts.push(limb([0.28, shoulder, 0], rh, 0.095, coat));
  parts.push(ball(0.095, skin, lh), ball(0.095, skin, rh));
  // head
  const head = hip + 1.08;
  parts.push(cyl(0.09, 0.09, 0.14, skin, [0, head - 0.24, 0]));
  parts.push(ball(0.25, skin, [0, head, 0]));
  parts.push(ball(0.032, C.ink, [-0.085, head + 0.02, 0.235], null, 8, 6));
  parts.push(ball(0.032, C.ink, [0.085, head + 0.02, 0.235], null, 8, 6));
  if (scarf) {
    parts.push(ball(0.29, scarf, [0, head + 0.045, -0.055], [1, 1, 1]));
    parts.push(cone(0.2, 0.32, scarf, [0, head - 0.2, -0.14], [Math.PI, 0, 0], 10));
  } else {
    parts.push(ball(0.265, hair, [0, head + 0.07, -0.045]));
  }
  if (cap) {
    parts.push(cyl(0.2, 0.27, 0.16, cap, [0, head + 0.25, -0.01]));
  }
  return small === 1 ? parts : group(parts, [0, 0, 0], [0, 0, 0], small);
}

function spruce(x, z, h, y = 0) {
  const tone = rand() > 0.5 ? C.spruce : C.spruceDark;
  const parts = [cyl(h * 0.035, h * 0.05, h * 0.2, C.woodDark, [x, y + h * 0.1, z], [], 5)];
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.19;
    parts.push(cone(h * 0.2 * k, h * 0.36 * k, tone, [x, y + h * (0.26 + i * 0.19), z], [0, rand() * 3, 0], 7));
  }
  return parts;
}

/** Soft contact patch painted on the island. */
const patch = (x, z, rx, rz, hex = "#b3c8b8") =>
  place(paint(new THREE.CircleGeometry(1, 28), hex), [x, 0.012, z], [-Math.PI / 2, 0, 0], [rx, rz, 1]);

function island() {
  return [
    cyl(4.7, 4.95, 0.42, "#b9cebd", [0, -0.215, 0], [], 56),
    place(paint(new THREE.CircleGeometry(4.7, 56), C.island), [0, 0.002, 0], [-Math.PI / 2, 0, 0]),
  ];
}

function windowsGrid(parts, glow, { x, y, z, cols, rows, dx, dy, w, h, lit = 0.35 }) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const px = x + (c - (cols - 1) / 2) * dx;
      const py = y + r * dy;
      parts.push(box(w + 0.08, h + 0.08, 0.04, C.white, [px, py, z]));
      if (rand() < lit) glow.push(box(w, h, 0.05, C.lamp, [px, py, z + 0.01]));
      else parts.push(box(w, h, 0.05, C.sky, [px, py, z + 0.01]));
    }
  }
}

/* ---------- scene 1: grandma to the doctor ---------- */

function sceneClinic() {
  const base = [...island()];
  const glow = [];

  // clinic
  base.push(soft(3.6, 2.5, 1.7, 0.08, C.paper, [-1.7, 1.25, -2.3]));
  base.push(soft(3.8, 0.22, 1.9, 0.07, C.forest, [-1.7, 2.58, -2.3]));
  windowsGrid(base, glow, { x: -1.7, y: 1.75, z: -1.44, cols: 4, rows: 1, dx: 0.78, dy: 0.7, w: 0.44, h: 0.48 });
  base.push(box(0.74, 1.12, 0.06, C.forestDeep, [-2.5, 0.56, -1.44]));
  base.push(soft(1.2, 0.1, 0.55, 0.03, C.forest, [-2.5, 1.2, -1.25]));
  // plus sign
  base.push(soft(0.9, 0.9, 0.14, 0.08, C.forest, [-0.5, 3.15, -1.7]));
  glow.push(box(0.54, 0.17, 0.04, C.white, [-0.5, 3.15, -1.61]));
  glow.push(box(0.17, 0.54, 0.04, C.white, [-0.5, 3.15, -1.61]));

  // bench
  base.push(box(1.1, 0.09, 0.4, C.wood, [-3.15, 0.45, -0.4], [0, 0.35, 0]));
  base.push(box(1.1, 0.34, 0.07, C.wood, [-3.22, 0.78, -0.6], [0, 0.35, 0]));
  base.push(box(0.1, 0.42, 0.36, C.woodDark, [-3.6, 0.21, -0.24], [0, 0.35, 0]));
  base.push(box(0.1, 0.42, 0.36, C.woodDark, [-2.7, 0.21, -0.56], [0, 0.35, 0]));

  // grandma with cane, volunteer holding her elbow
  base.push(patch(-0.75, 0.95, 1.1, 0.55));
  base.push(
    ...group(
      [
        ...person({
          coat: "#7d4a5c",
          legs: C.woodDark,
          scarf: C.snow,
          arms: [
            [-0.5, 0.98, 0.22],
            [0.42, 0.95, 0.1],
          ],
          small: 0.9,
        }),
        cyl(0.028, 0.028, 0.92, C.woodDark, [-0.46, 0.45, 0.22], [], 8),
      ],
      [-1.1, 0, 0.95],
      [0, 0.55, 0],
    ),
  );
  base.push(
    ...group(
      person({
        coat: C.forest,
        arms: [
          [-0.52, 1.18, 0.12],
          [0.5, 1.05, 0.2],
        ],
      }),
      [-0.35, 0, 0.8],
      [0, 0.25, 0],
    ),
  );

  // car, door side to the pair
  const car = [
    soft(2.7, 0.62, 1.35, 0.24, C.forest, [0, 0.62, 0]),
    soft(1.55, 0.62, 1.24, 0.28, C.forest, [-0.18, 1.12, 0]),
    box(0.58, 0.34, 1.28, C.sky, [-0.5, 1.16, 0]),
    box(0.58, 0.34, 1.28, C.sky, [0.16, 1.16, 0]),
    box(0.1, 0.16, 0.28, C.amberLight, [1.34, 0.66, 0.38]),
    box(0.1, 0.16, 0.28, C.amberLight, [1.34, 0.66, -0.38]),
    soft(0.24, 0.06, 0.1, 0.02, C.snow, [-0.35, 0.83, 0.69]),
  ];
  for (const wx of [-0.85, 0.85]) {
    for (const wz of [-0.66, 0.66]) {
      car.push(cyl(0.34, 0.34, 0.24, C.ink, [wx, 0.34, wz], [Math.PI / 2, 0, 0], 18));
      car.push(cyl(0.15, 0.15, 0.26, C.grey, [wx, 0.34, wz], [Math.PI / 2, 0, 0], 12));
    }
  }
  base.push(patch(1.9, -0.05, 1.65, 0.95));
  const anim = { car: { pos: [1.9, 0, -0.05], parts: group(car, [0, 0, 0], [0, -0.28, 0]) } };

  base.push(...spruce(3.2, -2.4, 3), ...spruce(2.2, -3.2, 2.2), ...spruce(-4, 0.9, 1.5));
  return { base, glow, anim };
}

/* ---------- scene 2: groceries to a neighbour ---------- */

function sceneGrocery() {
  const base = [...island()];
  const glow = [];

  // panel house of an Almaty microdistrict
  base.push(soft(4.6, 3.9, 1.5, 0.06, "#e3e9e5", [0.1, 1.95, -2.6]));
  base.push(soft(4.8, 0.16, 1.66, 0.05, C.slate, [0.1, 3.96, -2.6]));
  windowsGrid(base, glow, { x: 0.65, y: 1.0, z: -1.84, cols: 3, rows: 4, dx: 0.9, dy: 0.82, w: 0.5, h: 0.46, lit: 0.25 });
  for (let r = 0; r < 4; r++) {
    base.push(box(0.9, 0.08, 0.34, C.sage, [1.55, 0.7 + r * 0.82, -1.68]));
  }
  // entrance
  base.push(box(0.96, 1.5, 0.08, C.forestDeep, [-1.35, 0.75, -1.84]));
  glow.push(box(0.7, 1.28, 0.04, C.lamp, [-1.35, 0.68, -1.79]));
  base.push(soft(1.45, 0.12, 0.8, 0.04, C.forest, [-1.35, 1.62, -1.5]));
  base.push(box(1.4, 0.12, 0.6, C.grey, [-1.35, 0.06, -1.5]));

  // neighbour at the door
  base.push(
    ...group(
      person({
        coat: C.teal,
        legs: C.woodDark,
        hair: C.grey,
        skin: C.skin,
        arms: [
          [-0.3, 1.12, 0.42],
          [0.3, 1.12, 0.42],
        ],
        small: 0.93,
      }),
      [-1.3, 0.08, -0.7],
      [0, 0.75, 0],
    ),
  );

  // volunteer carrying a bag
  const volunteer = person({
    coat: C.amber,
    legs: C.forestDeep,
    arms: [
      [-0.34, 1.1, 0.46],
      [0.34, 1.1, 0.46],
    ],
  });
  const bag = [
    soft(0.62, 0.62, 0.4, 0.05, "#a98258", [0, 1.18, 0.55]),
    ball(0.13, C.apple, [-0.14, 1.52, 0.55]),
    ball(0.13, C.apple, [0.1, 1.54, 0.62]),
    ball(0.12, C.apple, [0.02, 1.5, 0.45]),
    capsule(0.08, 0.42, C.bread, [0.2, 1.62, 0.5], [0, 0, -0.35]),
    cone(0.09, 0.4, C.spruce, [-0.22, 1.66, 0.48], [0, 0, 0.3], 8),
  ];
  base.push(patch(0.25, 0.35, 0.7, 0.55));
  const anim = {
    walker: { pos: [0.25, 0, 0.35], parts: group([...volunteer, ...bag], [0, 0, 0], [0, -0.95, 0]) },
  };

  // crate of apples (Almaty aport) and a courtyard lamp
  base.push(patch(2.3, 1.0, 0.75, 0.55));
  base.push(soft(0.95, 0.36, 0.68, 0.03, C.wood, [2.3, 0.18, 1.0], [0, -0.3, 0]));
  for (let i = 0; i < 11; i++) {
    base.push(ball(0.14, i % 4 === 0 ? C.amberLight : C.apple, [2.02 + (i % 4) * 0.19, 0.42 + (i > 7 ? 0.13 : 0), 0.8 + Math.floor(i / 4) * 0.17], null, 10, 8));
  }
  base.push(cyl(0.05, 0.07, 2.3, C.slate, [3.1, 1.15, -0.6], [], 8));
  glow.push(ball(0.19, C.lamp, [3.1, 2.4, -0.6]));

  base.push(...spruce(-3.4, -1.9, 3.1), ...spruce(3.7, -1.9, 2.4), ...spruce(-3.9, 0.7, 1.7));
  return { base, glow, anim };
}

/* ---------- scene 3: phone and eGov ---------- */

function sceneTech() {
  const base = [...island()];
  const glow = [];

  // room corner with a shyrdak-like rug
  base.push(soft(5.4, 2.9, 0.2, 0.06, "#dbe6de", [0, 1.45, -2.5]));
  base.push(soft(5.4, 0.14, 0.28, 0.04, C.forest, [0, 2.95, -2.5]));
  base.push(box(1.35, 1.2, 0.06, C.white, [-1.55, 1.75, -2.38]));
  glow.push(box(1.18, 1.03, 0.05, "#ffe3ab", [-1.55, 1.75, -2.36]));
  base.push(box(0.07, 1.03, 0.05, C.white, [-1.55, 1.75, -2.32]));
  base.push(cyl(2.5, 2.5, 0.03, C.forest, [0, 0.025, 0.1], [], 48));
  base.push(cyl(2.15, 2.15, 0.034, C.amberLight, [0, 0.027, 0.1], [], 48));
  base.push(cyl(1.95, 1.95, 0.038, C.forestDeep, [0, 0.029, 0.1], [], 48));

  // low round table with tea
  base.push(cyl(0.98, 0.98, 0.11, C.wood, [0, 0.82, 0.35], [], 36));
  base.push(cyl(0.12, 0.2, 0.78, C.woodDark, [0, 0.42, 0.35]));
  base.push(ball(0.26, C.paper, [-0.28, 1.08, 0.15], [1, 0.85, 1]));
  base.push(ball(0.06, C.forest, [-0.28, 1.34, 0.15]));
  base.push(limb([-0.5, 1.05, 0.15], [-0.7, 1.22, 0.15], 0.04, C.paper));
  base.push(cyl(0.12, 0.08, 0.14, C.paper, [0.25, 0.95, 0.62]));
  base.push(cyl(0.12, 0.08, 0.14, C.paper, [0.5, 0.95, 0.12]));

  // chairs
  for (const [x, ry] of [
    [-1.55, 1.15],
    [1.55, -1.15],
  ]) {
    base.push(
      ...group(
        [
          box(0.8, 0.1, 0.7, C.woodDark, [0, 0.5, -0.02]),
          box(0.8, 0.85, 0.09, C.woodDark, [0, 0.98, -0.34]),
          box(0.08, 0.5, 0.08, C.woodDark, [-0.34, 0.25, 0.26]),
          box(0.08, 0.5, 0.08, C.woodDark, [0.34, 0.25, 0.26]),
          box(0.08, 0.5, 0.08, C.woodDark, [-0.34, 0.25, -0.3]),
          box(0.08, 0.5, 0.08, C.woodDark, [0.34, 0.25, -0.3]),
        ],
        [x, 0, 0.3],
        [0, ry, 0],
      ),
    );
  }

  // grandpa in a taqiya, holding the phone; volunteer pointing
  base.push(
    ...group(
      person({
        coat: "#53695f",
        legs: C.ink,
        hair: C.grey,
        cap: C.forestDeep,
        sit: true,
        arms: [
          [-0.2, 1.08, 0.55],
          [0.26, 1.08, 0.55],
        ],
      }),
      [-1.5, 0, 0.32],
      [0, 1.15, 0],
    ),
  );
  base.push(
    ...group(
      person({
        coat: C.teal,
        sit: true,
        arms: [
          [-0.34, 1.25, 0.72],
          [0.34, 0.8, 0.28],
        ],
      }),
      [1.5, 0, 0.32],
      [0, -1.15, 0],
    ),
  );

  // oversized floating phone: the thing being fixed
  const phone = [soft(1.15, 2.05, 0.13, 0.13, C.ink, [0, 0, 0])];
  const screen = [box(0.98, 1.82, 0.02, C.paper, [0, 0, 0.08])];
  screen.push(box(0.76, 0.2, 0.02, C.forest, [0, 0.68, 0.095]));
  screen.push(box(0.76, 0.09, 0.02, C.grey, [0, 0.42, 0.095]));
  screen.push(box(0.56, 0.09, 0.02, C.grey, [-0.1, 0.26, 0.095]));
  screen.push(cyl(0.32, 0.32, 0.02, C.forest, [0, -0.22, 0.095], [Math.PI / 2, 0, 0], 28));
  screen.push(box(0.09, 0.2, 0.02, C.white, [-0.1, -0.25, 0.115], [0, 0, 0.7]));
  screen.push(box(0.09, 0.34, 0.02, C.white, [0.06, -0.21, 0.115], [0, 0, -0.7]));
  screen.push(soft(0.74, 0.2, 0.02, 0.008, C.amber, [0, -0.7, 0.095]));

  const anim = { phone: { pos: [0.05, 2.35, -0.35], parts: phone, glowParts: screen } };
  base.push(patch(0, -0.35, 0.6, 0.22, "#0a3128"));

  base.push(...spruce(-3.8, -1.6, 2.5), ...spruce(3.6, -2.2, 3), ...spruce(4.0, 0.4, 1.4));
  return { base, glow, anim };
}

/* ---------- scene 4: lesson and translation, evening ---------- */

function sceneLesson() {
  const base = [...island()];
  const glow = [];

  base.push(soft(5.2, 3.0, 0.2, 0.06, "#cddbd2", [0, 1.5, -2.5]));
  base.push(soft(5.2, 0.14, 0.28, 0.04, C.forestDeep, [0, 3.05, -2.5]));
  // chalkboard
  base.push(box(2.5, 1.45, 0.08, C.wood, [-0.85, 1.85, -2.36]));
  base.push(box(2.32, 1.28, 0.06, C.forestDeep, [-0.85, 1.85, -2.32]));
  for (const [x, y, w] of [
    [-1.35, 2.2, 0.9],
    [-1.15, 1.95, 1.3],
    [-1.45, 1.7, 0.7],
    [-0.55, 1.45, 1.1],
  ]) {
    glow.push(box(w, 0.045, 0.02, "#cfe6da", [x, y, -2.28]));
  }
  // bookshelf
  base.push(box(1.25, 0.08, 0.34, C.woodDark, [1.7, 1.55, -2.24]));
  base.push(box(1.25, 0.08, 0.34, C.woodDark, [1.7, 2.2, -2.24]));
  const spines = [C.forest, C.amber, C.teal, C.paper, C.red, C.slate];
  for (let i = 0; i < 14; i++) {
    const shelf = i < 7 ? 1.55 : 2.2;
    const h = 0.34 + rand() * 0.18;
    base.push(box(0.11, h, 0.24, spines[i % spines.length], [1.2 + (i % 7) * 0.145, shelf + 0.04 + h / 2, -2.24]));
  }

  // desk
  base.push(soft(3.0, 0.12, 1.1, 0.04, C.wood, [0, 0.98, 0.35]));
  for (const x of [-1.38, 1.38]) {
    base.push(box(0.1, 0.94, 0.9, C.woodDark, [x, 0.47, 0.35]));
  }
  // book, notebooks, globe
  base.push(box(0.46, 0.05, 0.36, C.paper, [-0.52, 1.07, 0.5], [0, 0.2, 0.06]));
  base.push(box(0.46, 0.05, 0.36, C.paper, [-0.07, 1.07, 0.46], [0, 0.2, -0.06]));
  base.push(box(0.4, 0.07, 0.5, C.forest, [0.45, 1.08, 0.55], [0, -0.3, 0]));
  base.push(ball(0.24, C.teal, [1.12, 1.37, 0.2]));
  base.push(cyl(0.14, 0.17, 0.08, C.woodDark, [1.12, 1.08, 0.2]));
  // lamp
  base.push(cyl(0.2, 0.22, 0.07, C.ink, [-1.2, 1.08, 0.1]));
  base.push(limb([-1.2, 1.1, 0.1], [-1.34, 1.72, 0.1], 0.035, C.ink));
  base.push(limb([-1.34, 1.72, 0.1], [-0.98, 1.98, 0.22], 0.035, C.ink));
  base.push(cone(0.28, 0.3, C.amber, [-0.9, 1.93, 0.24], [0, 0, 0.5], 18));
  glow.push(ball(0.13, C.lamp, [-0.86, 1.83, 0.24]));

  // student and tutor behind the desk
  base.push(
    ...group(
      person({
        coat: C.amberLight,
        sit: true,
        arms: [
          [-0.22, 1.1, 0.55],
          [0.24, 1.1, 0.55],
        ],
      }),
      [-0.65, 0.16, -0.45],
      [0, 0.28, 0],
    ),
  );
  base.push(
    ...group(
      person({
        coat: C.forest,
        hair: "#6a4a33",
        sit: true,
        arms: [
          [-0.46, 1.12, 0.6],
          [0.5, 1.55, 0.3],
        ],
      }),
      [0.75, 0.2, -0.45],
      [0, -0.32, 0],
    ),
  );

  // two speech bubbles = two languages
  const bubble = (fill, ink, flip) => [
    soft(1.05, 0.66, 0.12, 0.06, fill, [0, 0, 0]),
    cone(0.13, 0.28, fill, [flip * 0.28, -0.4, 0], [Math.PI, 0, flip * -0.35], 4),
    box(0.68, 0.07, 0.02, ink, [0, 0.12, 0.07]),
    box(0.46, 0.07, 0.02, ink, [-0.11, -0.1, 0.07]),
  ];
  const anim = {
    bubbleA: { pos: [-1.55, 3.05, -0.4], parts: [], glowParts: bubble(C.paper, C.forest, 1) },
    bubbleB: { pos: [1.65, 2.78, -0.2], parts: [], glowParts: bubble(C.amberLight, C.ink, -1) },
  };

  base.push(...spruce(-3.7, -1.7, 2.9), ...spruce(3.7, -1.7, 2.3), ...spruce(-4.0, 0.8, 1.4));
  return { base, glow, anim };
}

/* ---------- world: valley, city, spruces, Alatau ---------- */

export const STOPS = [
  [0, 0, 0],
  [18, 0, -2.5],
  [36, 0, 0],
  [54, 0, -2.5],
];

function ridge({ z, depth, x0, x1, step, base, amp, low, high, snowLine, wobble }) {
  const pos = [];
  const col = [];
  const cLow = new THREE.Color(low);
  const cHigh = new THREE.Color(high);
  const cSnow = new THREE.Color(C.snow);
  const peaks = [];
  for (let x = x0, i = 0; x <= x1 + step; x += step, i++) {
    const swell = Math.sin(x * 0.07 + wobble) * 0.5 + Math.sin(x * 0.19 + wobble * 2) * 0.3;
    const h = base + amp * (swell + 0.8) * (i % 2 === 0 ? 0.62 + rand() * 0.38 : 1);
    peaks.push([x + (rand() - 0.5) * step * 0.5, h, z + (rand() - 0.5) * 3]);
  }
  const tri = (a, b, c, ca, cb, cc) => {
    pos.push(...a, ...b, ...c);
    for (const k of [ca, cb, cc]) col.push(k.r, k.g, k.b);
  };
  const shade = (y) => cLow.clone().lerp(cHigh, Math.min(1, Math.max(0, y / (base + amp * 1.5))));
  const quad = (a, b, c, d, ka, kb, kc, kd) => {
    tri(a, b, c, ka, kb, kc);
    tri(a, c, d, ka, kc, kd);
  };
  for (let i = 0; i < peaks.length - 1; i++) {
    const p = peaks[i];
    const q = peaks[i + 1];
    const foot = (v) => [v[0], -0.6, z + depth];
    const mid = (v, s) => [v[0] + s, v[1] * 0.5, z + depth * 0.48 + (rand() - 0.5) * 1.4];
    const mp = mid(p, (rand() - 0.5) * 1.2);
    const mq = mid(q, (rand() - 0.5) * 1.2);
    quad(foot(p), foot(q), mq, mp, cLow, cLow, shade(mq[1]), shade(mp[1]));
    quad(mp, mq, q, p, shade(mp[1]), shade(mq[1]), shade(q[1]), shade(p[1]));
    // snow: a jagged cap that follows the crest
    if (snowLine !== undefined) {
      const cap = (v, m) => {
        const k = Math.max(0, Math.min(0.8, (v[1] - snowLine) / (v[1] - m[1])));
        return [v[0] + (m[0] - v[0]) * k, v[1] + (m[1] - v[1]) * k, v[2] + (m[2] - v[2]) * k + 0.12];
      };
      const lp = cap(p, mp);
      const lq = cap(q, mq);
      const center = [(lp[0] + lq[0]) / 2, Math.min(lp[1], lq[1]) - rand() * 1.1, (lp[2] + lq[2]) / 2 + 0.25];
      const up = (v) => [v[0], v[1], v[2] + 0.1];
      tri(up(p), lp, center, cSnow, cSnow, cSnow);
      tri(up(p), center, up(q), cSnow, cSnow, cSnow);
      tri(up(q), center, lq, cSnow, cSnow, cSnow);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

function house(parts, glow, x, z, s) {
  const walls = [C.paper, "#dfe8e2", "#cfdcd4"][Math.floor(rand() * 3)];
  const roof = [C.forest, C.slate, C.amber, C.forestDeep][Math.floor(rand() * 4)];
  const ry = (rand() - 0.5) * 0.6;
  const h = 0.9 + rand() * 0.7;
  parts.push(
    ...group(
      [box(1.3, h, 1.0, walls, [0, h / 2, 0]), cone(1.06, 0.62, roof, [0, h + 0.31, 0], [0, Math.PI / 4, 0], 4)],
      [x, -0.42, z],
      [0, ry, 0],
      s,
    ),
  );
  glow.push(
    ...group(
      [box(0.24, 0.26, 0.03, C.lamp, [-0.3, h * 0.55, 0.52]), box(0.24, 0.26, 0.03, C.lamp, [0.3, h * 0.55, 0.52])],
      [x, -0.42, z],
      [0, ry, 0],
      s,
    ),
  );
}

function world() {
  const base = [];
  const glow = [];

  base.push(box(240, 1, 130, C.meadow, [27, -0.92, -24]));

  // the thread: one amber path joining every stop
  const curve = new THREE.CatmullRomCurve3(
    [
      [-22, 7],
      [-9, 5.5],
      [0, 3.2],
      [9, 4.4],
      [18, 0.8],
      [27, 4.2],
      [36, 3.2],
      [45, 4.4],
      [54, 0.8],
      [66, 4],
      [82, 2],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  );
  const pts = curve.getPoints(420);
  // climb smoothly onto each island instead of breaking at its rim
  for (const p of pts) {
    const r = Math.min(...STOPS.map(([x, , z]) => Math.hypot(p.x - x, p.z - z)));
    const k = Math.min(1, Math.max(0, (r - 4.7) / 0.6));
    p.y = 0.03 - 0.42 * k;
  }
  const forward = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const d = b.clone().sub(a);
    const piece = paint(new THREE.BoxGeometry(0.17, 0.05, d.length() + 0.04), C.amber);
    piece.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(forward, d.normalize()));
    piece.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    glow.push(piece); // unlit, so the thread stays lit after sunset
  }

  const nearStop = (x, z, r) => STOPS.some(([sx, , sz]) => Math.hypot(x - sx, z - sz) < r);

  // town between the valley and the foothills
  for (let i = 0; i < 70; i++) {
    const x = -28 + rand() * 112;
    const z = -9 - rand() * 17;
    if (nearStop(x, z, 8)) continue;
    house(base, glow, x, z, 0.85 + rand() * 0.35);
  }

  // Tian Shan spruces
  for (let i = 0; i < 330; i++) {
    const x = -40 + rand() * 135;
    const z = -5 - rand() * 28;
    if (nearStop(x, z, 6.4)) continue;
    base.push(...spruce(x, z, 1.4 + rand() * 2.4, -0.42));
  }
  // sparse foreground, only between stops so nothing blocks a shot
  for (let i = 0; i < 46; i++) {
    const x = -24 + rand() * 102;
    const z = 6 + rand() * 11;
    if (STOPS.some(([sx]) => Math.abs(x - sx) < 6.5)) continue;
    base.push(...spruce(x, z, 0.8 + rand() * 1.3, -0.42));
  }

  base.push(ridge({ z: -42, depth: 11, x0: -60, x1: 112, step: 5.5, base: 2.1, amp: 2.1, low: C.spruceDark, high: "#6d9a86", wobble: 1.3 }));
  base.push(ridge({ z: -55, depth: 14, x0: -78, x1: 132, step: 7, base: 7.5, amp: 5, low: "#35655a", high: "#6f9494", snowLine: 12.2, wobble: 4.1 }));
  base.push(ridge({ z: -68, depth: 14, x0: -90, x1: 146, step: 8.5, base: 12, amp: 6.5, low: "#557a7a", high: "#8aa9ad", snowLine: 17.5, wobble: 2.4 }));

  // Kok-Tobe mast
  base.push(cyl(0.12, 0.34, 8.5, C.slate, [30, 8.6, -38], [], 8));
  base.push(cyl(0.62, 0.62, 0.36, C.paper, [30, 10.4, -38], [], 12));
  base.push(cyl(0.05, 0.08, 2.6, C.slate, [30, 14, -38], [], 6));
  glow.push(ball(0.2, C.amberLight, [30, 15.4, -38], null, 10, 8));

  return { base, glow, anim: {} };
}

/* ---------- export ---------- */

function addMesh(doc, scene, buffer, name, parts, pos, material) {
  if (!parts?.length) return;
  for (const p of parts) {
    if (!p.attributes.normal) p.computeVertexNormals();
  }
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error(`merge failed: ${name}`);
  const prim = doc.createPrimitive().setMaterial(material);
  const attr = (semantic, array) =>
    prim.setAttribute(semantic, doc.createAccessor().setType("VEC3").setArray(array).setBuffer(buffer));
  attr("POSITION", new Float32Array(merged.attributes.position.array));
  attr("NORMAL", new Float32Array(merged.attributes.normal.array));
  attr("COLOR_0", new Float32Array(merged.attributes.color.array));
  const count = merged.attributes.position.count;
  const indices = new Uint32Array(count);
  for (let i = 0; i < count; i++) indices[i] = i;
  prim.setIndices(doc.createAccessor().setType("SCALAR").setArray(indices).setBuffer(buffer));
  const node = doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
  if (pos) node.setTranslation(pos);
  scene.addChild(node);
}

async function write(io, name, { base, glow, anim }) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(name);
  const material = doc.createMaterial("vertex").setRoughnessFactor(0.92).setMetallicFactor(0);
  addMesh(doc, scene, buffer, "base", base, null, material);
  addMesh(doc, scene, buffer, "glow", glow, null, material);
  for (const [key, { pos, parts, glowParts }] of Object.entries(anim)) {
    addMesh(doc, scene, buffer, `anim_${key}`, parts, pos, material);
    addMesh(doc, scene, buffer, `glow_${key}`, glowParts, pos, material);
  }
  await doc.transform(
    dedup(),
    weld(),
    draco({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 10 }),
  );
  const file = resolve(OUT, `${name}.glb`);
  await io.write(file, doc);
  console.log(`${name}.glb  ${(statSync(file).size / 1024).toFixed(0)} KB`);
}

mkdirSync(OUT, { recursive: true });
const io = new NodeIO()
  .registerExtensions([KHRDracoMeshCompression])
  .registerDependencies({
    "draco3d.encoder": await draco3d.createEncoderModule(),
    "draco3d.decoder": await draco3d.createDecoderModule(),
  });

for (const [name, build] of [
  ["world", world],
  ["clinic", sceneClinic],
  ["grocery", sceneGrocery],
  ["tech", sceneTech],
  ["lesson", sceneLesson],
]) {
  seed = 7 + name.length * 977;
  await write(io, name, build());
}

// self-host the decoder so the demo works without a CDN
const decoderOut = resolve(ROOT, "public/draco");
mkdirSync(decoderOut, { recursive: true });
for (const f of ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"]) {
  copyFileSync(resolve(ROOT, "node_modules/three/examples/jsm/libs/draco/gltf", f), resolve(decoderOut, f));
}
