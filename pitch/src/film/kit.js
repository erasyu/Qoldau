// Small geometry kit for the film: soft toy props and posable characters.
// Colours and proportions follow web/scripts/build-models.mjs so the film and the site match.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const C = {
  forest: "#0f5c45", forestDeep: "#0a3b2d", spruce: "#1d5a45", spruceDark: "#14473a",
  sage: "#8fb3a0", island: "#d3e0d4", snow: "#f4f7f5", amber: "#c9781a", amberLight: "#e8ab4f",
  lamp: "#ffd588", wood: "#8a6a4c", woodDark: "#5d4532", ink: "#12201a", white: "#ffffff",
  skin: "#d9a67e", hair: "#2b2320", grey: "#c4ccc8", slate: "#4a5c54", teal: "#2f7f86",
  sky: "#9cc8cc", paper: "#fbfcfb", plum: "#7d4a5c", blush: "#d9806b",
};

const cache = new Map();
export function mat(hex, extra) {
  const key = hex + JSON.stringify(extra ?? {});
  if (!cache.has(key)) {
    cache.set(key, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.82, ...extra }));
  }
  return cache.get(key);
}
/** Unlit and brighter than white, so the bloom pass picks it up. */
export function glow(hex, power = 1.4) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power) });
  return m;
}

export function mesh(geometry, material, pos = [0, 0, 0], rot = [0, 0, 0], scale) {
  const m = new THREE.Mesh(geometry, typeof material === "string" ? mat(material) : material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export const box = (w, h, d, m, pos, rot) => mesh(new THREE.BoxGeometry(w, h, d), m, pos, rot);
export const soft = (w, h, d, r, m, pos, rot) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), m, pos, rot);
export const cyl = (rt, rb, h, m, pos, rot, seg = 24) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, pos, rot);
export const cone = (r, h, m, pos, rot, seg = 7) => mesh(new THREE.ConeGeometry(r, h, seg), m, pos, rot);
export const ball = (r, m, pos, scale) => mesh(new THREE.SphereGeometry(r, 32, 24), m, pos, [0, 0, 0], scale);

export function group(children, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const g = new THREE.Group();
  g.add(...children);
  g.position.set(...pos);
  g.rotation.set(...rot);
  return g;
}

let seed = 11;
export const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

export function spruce(x, z, h, y = 0) {
  const tone = rand() > 0.5 ? C.spruce : C.spruceDark;
  const parts = [cyl(h * 0.035, h * 0.05, h * 0.2, C.woodDark, [0, h * 0.1, 0], [0, 0, 0], 8)];
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.19;
    parts.push(cone(h * 0.2 * k, h * 0.36 * k, tone, [0, h * (0.26 + i * 0.19), 0], [0, rand() * 3, 0], 9));
  }
  return group(parts, [x, y, z]);
}

export function bench(pos, ry = 0) {
  const parts = [];
  for (let i = 0; i < 3; i++) parts.push(soft(2.1, 0.07, 0.2, 0.025, C.wood, [0, 0.56, -0.22 + i * 0.22]));
  for (let i = 0; i < 2; i++) parts.push(soft(2.1, 0.17, 0.07, 0.025, C.wood, [0, 0.85 + i * 0.24, -0.4], [-0.1, 0, 0]));
  for (const x of [-0.92, 0.92]) {
    parts.push(box(0.09, 0.56, 0.5, C.ink, [x, 0.28, 0]));
    parts.push(box(0.07, 0.65, 0.07, C.ink, [x, 0.86, -0.4], [-0.1, 0, 0]));
  }
  return group(parts, pos, [0, ry, 0]);
}

/* ---------- characters ---------- */

const UP = new THREE.Vector3(0, 1, 0);

/** A limb segment that can be re-aimed every frame. */
function segment(radius, material) {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(radius, radius, 1, 18, 1, true), material);
  const a = ball(radius, material);
  const b = ball(radius, material);
  g.add(body, a, b);
  g.userData.set = (from, to) => {
    const dir = to.clone().sub(from);
    const len = Math.max(dir.length(), 0.001);
    body.position.copy(from).addScaledVector(dir, 0.5);
    body.quaternion.setFromUnitVectors(UP, dir.multiplyScalar(1 / len));
    body.scale.set(1, len, 1);
    a.position.copy(from);
    b.position.copy(to);
  };
  return g;
}

/**
 * A posable person facing +z, about 2 units tall.
 * Returns { root, head, pose({left, right, nod, turn, tilt, smile, blink}) }.
 * Hand targets are in the character's local space.
 */
export function character({ coat, legs = C.slate, scarf, hair = C.hair, sit = false, glasses = false, boots = C.ink }) {
  const root = new THREE.Group();
  const hip = sit ? 0.62 : 0.82;
  const coatMat = mat(coat);

  for (const side of [-1, 1]) {
    const thigh = segment(0.13, mat(legs));
    const shin = segment(0.11, mat(legs));
    const knee = sit ? new THREE.Vector3(side * 0.19, hip, 0.5) : new THREE.Vector3(side * 0.17, hip * 0.52, 0.01);
    const foot = new THREE.Vector3(side * 0.19, 0.12, sit ? 0.56 : 0);
    thigh.userData.set(new THREE.Vector3(side * 0.16, hip, 0), knee);
    shin.userData.set(knee, foot);
    root.add(thigh, shin, soft(0.25, 0.17, 0.4, 0.07, boots, [side * 0.19, 0.085, foot.z + 0.07]));
  }

  const torso = new THREE.Group();
  torso.add(
    cyl(0.27, 0.42, 0.76, coatMat, [0, hip + 0.34, 0]),
    ball(0.27, coatMat, [0, hip + 0.71, 0], [1.06, 0.72, 1]),
  );
  for (let i = 0; i < 3; i++) torso.add(ball(0.028, mat(C.amberLight), [0, hip + 0.58 - i * 0.17, 0.3 + i * 0.027]));
  root.add(torso);

  const head = new THREE.Group();
  head.position.set(0, hip + 1.14, 0);
  const R = 0.34;
  head.add(ball(R, mat(C.skin, { roughness: 0.7 })));
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = group(
      [
        ball(0.062, mat(C.white, { roughness: 0.3 }), [0, 0, 0], [1, 1.1, 0.55]),
        ball(0.037, mat(C.ink, { roughness: 0.2 }), [0, 0, 0.026], [1, 1.1, 0.6]),
        ball(0.011, glow(C.white, 1), [0.014, 0.018, 0.052]),
      ],
      [side * 0.118, 0.03, R - 0.028],
    );
    eyes.push(eye);
    head.add(eye);
    head.add(ball(0.05, mat(C.blush, { transparent: true, opacity: 0.45 }), [side * 0.19, -0.085, R - 0.075], [1, 0.65, 0.4]));
    const brow = mesh(new THREE.CapsuleGeometry(0.014, 0.075, 4, 8), mat(scarf ? C.grey : hair), [side * 0.12, 0.135, R - 0.022], [0, 0, Math.PI / 2 - side * 0.12]);
    head.add(brow);
    eye.userData.brow = brow;
  }
  head.add(ball(0.045, mat("#cf9770", { roughness: 0.7 }), [0, -0.045, R + 0.002], [1, 0.9, 0.9]));
  const mouth = mesh(new THREE.TorusGeometry(0.075, 0.014, 10, 28, Math.PI * 0.72), mat("#8b4a3c"), [0, -0.12, R - 0.035]);
  head.add(mouth);

  if (glasses) {
    for (const side of [-1, 1]) {
      head.add(mesh(new THREE.TorusGeometry(0.085, 0.009, 8, 32), mat("#b89455", { metalness: 0.5, roughness: 0.4 }), [side * 0.118, 0.03, R + 0.03]));
    }
    head.add(box(0.07, 0.01, 0.01, "#b89455", [0, 0.05, R + 0.03]));
  }
  if (scarf) {
    head.add(
      ball(0.378, mat(scarf), [0, 0.055, -0.08]),
      cone(0.24, 0.4, mat(scarf), [0, -0.24, -0.2], [Math.PI, 0, 0], 20),
      ball(0.075, mat(scarf), [0, -0.33, 0.17], [1.3, 0.9, 1]),
      // amber trim along the rim where the scarf meets the face
      mesh(new THREE.TorusGeometry(0.33, 0.019, 10, 64), mat(C.amber), [0, -0.052, 0.078], [0.6, 0, 0]),
      ball(0.07, mat(C.grey), [-0.085, 0.215, 0.255], [1.5, 0.55, 0.7]),
      ball(0.07, mat(C.grey), [0.085, 0.215, 0.255], [1.5, 0.55, 0.7]),
    );
  } else {
    head.add(
      ball(0.357, mat(hair), [0, 0.09, -0.065]),
      ball(0.16, mat(hair), [0.1, 0.28, 0.14], [1.4, 0.7, 1]),
    );
  }
  root.add(head, cyl(0.11, 0.11, 0.18, C.skin, [0, hip + 0.82, 0]));

  const arms = [-1, 1].map((side) => {
    const upper = segment(0.105, coatMat);
    const fore = segment(0.09, coatMat);
    const hand = ball(0.1, mat(C.skin, { roughness: 0.7 }));
    const cuff = ball(0.105, mat(coat), [0, 0, 0], [1, 1, 1]);
    root.add(upper, fore, cuff, hand);
    return { side, upper, fore, hand, cuff, shoulder: new THREE.Vector3(side * 0.3, hip + 0.66, 0) };
  });

  const rest = (side) => [side * 0.47, hip + 0.06, 0.08];

  function pose({ left, right, nod = 0, turn = 0, tilt = 0, smile = 1, blink = 0, worry = 0 } = {}) {
    [left ?? rest(-1), right ?? rest(1)].forEach((target, i) => {
      const arm = arms[i];
      const hand = new THREE.Vector3(...target);
      const elbow = arm.shoulder.clone().add(hand).multiplyScalar(0.5);
      elbow.x += arm.side * 0.13;
      elbow.y -= 0.09;
      elbow.z -= 0.05;
      arm.upper.userData.set(arm.shoulder, elbow);
      arm.fore.userData.set(elbow, hand);
      arm.hand.position.copy(hand);
      arm.cuff.position.copy(hand).lerp(elbow, 0.22);
    });
    head.rotation.set(nod, turn, tilt);
    // smile > 0 opens upward, < 0 turns down
    const up = smile >= 0;
    mouth.rotation.z = up ? Math.PI * 1.14 : Math.PI * 0.14;
    mouth.position.y = up ? -0.1 : -0.17;
    mouth.scale.set(1, 0.35 + Math.abs(smile) * 0.65, 1);
    for (const eye of eyes) {
      eye.scale.y = Math.max(0.08, 1 - blink);
      const side = Math.sign(eye.position.x);
      eye.userData.brow.rotation.z = Math.PI / 2 - side * 0.12 + side * worry * 0.35;
      eye.userData.brow.position.y = 0.135 + worry * 0.012;
    }
  }
  pose();
  return { root, head, pose, hip };
}

export function phone(screenMaterial) {
  const g = new THREE.Group();
  g.add(soft(0.25, 0.44, 0.035, 0.03, C.ink));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.4), screenMaterial);
  screen.position.z = 0.0185;
  g.add(screen);
  return g;
}
