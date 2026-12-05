"use client";

/* eslint-disable react-hooks/immutability -- React Three Fiber mutates three.js objects in the render loop by design */

import { PerformanceMonitor, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { SCENES, SHOTS, STOPS, type FilmState } from "./timeline";

const DRACO = "/draco/";
const WORLD = "/models/world.glb";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

type Materials = {
  lit: THREE.MeshStandardMaterial;
  land: THREE.MeshStandardMaterial;
  glow: THREE.MeshBasicMaterial;
};

function useMaterials(): Materials {
  const materials = useMemo<Materials>(
    () => ({
      lit: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }),
      land: new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 1,
        flatShading: true,
        side: THREE.DoubleSide,
      }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(materials).forEach((m) => m.dispose()),
    [materials],
  );
  return materials;
}

/** Loads a diorama and assigns shared materials by node name. */
function useDiorama(url: string, materials: Materials, land = false) {
  const { scene } = useGLTF(url, DRACO);
  return useMemo(() => {
    const root = scene.clone(true);
    const anim: Record<string, THREE.Object3D[]> = {};
    root.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const glow = node.name.startsWith("glow");
      node.material = glow ? materials.glow : land ? materials.land : materials.lit;
      node.castShadow = !glow && !land;
      node.receiveShadow = !glow;
      const key = node.name.split("_")[1];
      if (key) {
        node.userData.home = node.position.clone();
        (anim[key] ??= []).push(node);
      }
    });
    return { root, anim };
  }, [scene, materials, land]);
}

type Move = (node: THREE.Object3D, home: THREE.Vector3, arrive: number, time: number) => void;

/** Each scene finishes its gesture as the camera arrives. */
const MOVES: Record<string, Move> = {
  car: (n, home, arrive, time) => {
    const away = (1 - arrive) * 5;
    n.position.set(
      home.x + away * 0.96,
      home.y + Math.sin(time * 9) * 0.006 * (away > 0.05 ? 1 : 0.35),
      home.z + away * 0.28,
    );
  },
  walker: (n, home, arrive, time) => {
    const away = 1 - arrive;
    const step = away > 0.03 ? Math.abs(Math.sin(time * 7)) * 0.08 : Math.sin(time * 2) * 0.012;
    n.position.set(home.x + away * 2.6, home.y + step, home.z + away * 1.2);
  },
  phone: (n, home, arrive, time) => {
    n.position.set(home.x, home.y - (1 - arrive) * 1.1 + Math.sin(time * 1.3) * 0.07, home.z);
    n.rotation.y = Math.sin(time * 0.8) * 0.12 + (1 - arrive) * 1.4;
    n.scale.setScalar(0.55 + arrive * 0.4);
  },
  bubbleA: (n, home, arrive, time) => {
    n.position.set(home.x, home.y + Math.sin(time * 1.6) * 0.09, home.z);
    n.scale.setScalar(smooth(clamp01(arrive * 1.6 - 0.35)));
  },
  bubbleB: (n, home, arrive, time) => {
    n.position.set(home.x, home.y + Math.sin(time * 1.6 + 2) * 0.09, home.z);
    n.scale.setScalar(smooth(clamp01(arrive * 1.6 - 0.6)));
  },
};

function Scene({
  index,
  materials,
  film,
  still,
}: {
  index: number;
  materials: Materials;
  film: RefObject<FilmState>;
  still: boolean;
}) {
  const { root, anim } = useDiorama(SCENES[index].model, materials);
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const f = film.current.f;
    const distance = Math.abs(f - (index + 1));
    // cheap culling: only the neighbouring dioramas animate
    if (distance > 1.5) return;
    const arrive = still ? 1 : smooth(clamp01(1 - distance));
    const time = still ? 0 : clock.elapsedTime;
    for (const [key, nodes] of Object.entries(anim)) {
      for (const node of nodes) {
        MOVES[key]?.(node, node.userData.home as THREE.Vector3, arrive, time);
      }
    }
  });

  return (
    <group ref={group} position={STOPS[index]}>
      <primitive object={root} />
    </group>
  );
}

function World({ materials }: { materials: Materials }) {
  const { root } = useDiorama(WORLD, materials, true);
  return <primitive object={root} />;
}

/** Static shadows: rendered a few times once everything has loaded, then frozen. */
function BakeShadows({ onReady }: { onReady: () => void }) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const frames = useRef(0);
  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    invalidate();
    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl, invalidate]);
  useFrame(() => {
    if (frames.current > 3) return;
    frames.current += 1;
    gl.shadowMap.needsUpdate = true;
    if (frames.current === 3) onReady();
    invalidate();
  });
  return null;
}

type Pose = { eye: THREE.Vector3; look: THREE.Vector3; shiftX: number; shiftY: number };

/** Camera framing per shot, derived from the viewport so 390 and 1440 both compose. */
function poseFor(index: number, width: number, height: number, out: Pose) {
  const aspect = width / height;
  const wide = width >= 768;
  if (index === 0) {
    if (wide) {
      out.eye.set(-5, 8.2, 29);
      out.look.set(10, 4.6, -16);
      out.shiftX = 0.04;
      out.shiftY = 0.08;
    } else {
      out.eye.set(-4, 10.5, 42);
      out.look.set(1.5, 4.4, -14);
      out.shiftX = 0;
      out.shiftY = 0.12;
    }
    return out;
  }
  const [x, , z] = STOPS[index - 1];
  const half = Math.tan(THREE.MathUtils.degToRad(15));
  const fill = wide ? 0.58 : 1.08;
  const distance = Math.max(wide ? 17.5 : 22, 9.4 / (2 * half * aspect * fill));
  // low enough that the Alatau stays in frame behind every scene
  out.look.set(x, wide ? 2.15 : 1.7, z - 0.4);
  out.eye.set(0.2, wide ? 0.17 : 0.24, 0.96).normalize().multiplyScalar(distance).add(out.look);
  out.shiftX = wide ? 0.19 : 0;
  out.shiftY = wide ? -0.01 : -0.11;
  return out;
}

const newPose = (): Pose => ({
  eye: new THREE.Vector3(),
  look: new THREE.Vector3(),
  shiftX: 0,
  shiftY: 0,
});

function Director({
  film,
  still,
  materials,
}: {
  film: RefObject<FilmState>;
  still: boolean;
  materials: Materials;
}) {
  const invalidate = useThree((s) => s.invalidate);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fog = useRef<THREE.Fog>(null);
  const lamp = useRef<THREE.PointLight>(null);
  const current = useRef<number | null>(null);
  const tools = useMemo(
    () => ({
      a: newPose(),
      b: newPose(),
      eye: new THREE.Vector3(),
      look: new THREE.Vector3(),
      c1: new THREE.Color(),
      c2: new THREE.Color(),
      sunTarget: new THREE.Object3D(),
    }),
    [],
  );

  useEffect(() => {
    const state = film.current;
    state.invalidate = invalidate;
    tools.sunTarget.position.set(27, 0, -1);
    tools.sunTarget.updateMatrixWorld();
    return () => {
      state.invalidate = undefined;
    };
  }, [film, invalidate, tools]);

  useFrame(({ camera, size }, delta) => {
    const target = still ? Math.round(film.current.f) : film.current.f;
    current.current =
      current.current === null || still
        ? target
        : THREE.MathUtils.damp(current.current, target, 4.5, Math.min(delta, 0.05));
    const f = THREE.MathUtils.clamp(current.current, 0, SHOTS.length - 1);
    const i = Math.min(Math.floor(f), SHOTS.length - 2);
    const t = smooth(f - i);

    const a = poseFor(i, size.width, size.height, tools.a);
    const b = poseFor(i + 1, size.width, size.height, tools.b);
    tools.eye.lerpVectors(a.eye, b.eye, t);
    tools.look.lerpVectors(a.look, b.look, t);
    tools.eye.y += Math.sin(Math.PI * t) * 1.6; // crane up between stops
    camera.position.copy(tools.eye);
    camera.lookAt(tools.look);
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(
      size.width,
      size.height,
      -THREE.MathUtils.lerp(a.shiftX, b.shiftX, t) * size.width,
      -THREE.MathUtils.lerp(a.shiftY, b.shiftY, t) * size.height,
      size.width,
      size.height,
    );

    const from = SHOTS[i];
    const to = SHOTS[i + 1];
    const mix = (target: THREE.Color, x: string, y: string) =>
      target.copy(tools.c1.set(x)).lerp(tools.c2.set(y), t);
    if (hemi.current) {
      mix(hemi.current.color, from.hemiSky, to.hemiSky);
      mix(hemi.current.groundColor, from.hemiGround, to.hemiGround);
      hemi.current.intensity = THREE.MathUtils.lerp(from.hemi, to.hemi, t);
    }
    if (sun.current) {
      mix(sun.current.color, from.sun, to.sun);
      sun.current.intensity = THREE.MathUtils.lerp(from.sunPower, to.sunPower, t);
    }
    if (fog.current) {
      mix(fog.current.color, from.skyLow, to.skyLow);
      // the camera sits much farther back on narrow screens: push fog out with it
      const reach = tools.eye.distanceTo(tools.look);
      const wideShot = 1 - clamp01(f);
      fog.current.near = reach + 14 + wideShot * 12;
      fog.current.far = Math.max(128 + wideShot * 40, reach + 88);
    }
    materials.glow.color.setScalar(THREE.MathUtils.lerp(from.glow, to.glow, t));
    // the desk lamp comes on for the evening lesson
    if (lamp.current) lamp.current.intensity = clamp01(f - 3) * 28;
  });

  return (
    <>
      <fog ref={fog} attach="fog" args={[SHOTS[0].skyLow, 45, 125]} />
      <hemisphereLight ref={hemi} />
      <pointLight
        ref={lamp}
        color="#ffbf6b"
        intensity={0}
        distance={11}
        decay={1.7}
        position={[STOPS[3][0] - 0.6, 2.1, STOPS[3][2] + 1.5]}
      />
      <primitive object={tools.sunTarget} />
      <directionalLight
        ref={sun}
        position={[41, 24, 17]}
        target={tools.sunTarget}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={5}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
}

function Stage({
  film,
  still,
  onReady,
}: {
  film: RefObject<FilmState>;
  still: boolean;
  onReady: () => void;
}) {
  const materials = useMaterials();
  return (
    <>
      <Director film={film} still={still} materials={materials} />
      <Suspense fallback={null}>
        <World materials={materials} />
        {SCENES.map((scene, i) => (
          <Scene key={scene.key} index={i} materials={materials} film={film} still={still} />
        ))}
        <BakeShadows onReady={onReady} />
      </Suspense>
    </>
  );
}

export default function FilmCanvas({
  film,
  still,
  playing,
  onReady,
}: {
  film: RefObject<FilmState>;
  still: boolean;
  playing: boolean;
  onReady: () => void;
}) {
  const [dpr, setDpr] = useState(1.5);

  return (
    <Canvas
      shadows="percentage"
      dpr={[1, dpr]}
      frameloop={!playing ? "never" : still ? "demand" : "always"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 30, near: 0.5, far: 260 }}
      // text scrolls over the canvas; it never needs pointer events
      style={{ pointerEvents: "none" }}
    >
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Stage film={film} still={still} onReady={onReady} />
    </Canvas>
  );
}

useGLTF.preload(WORLD, DRACO);
for (const scene of SCENES) useGLTF.preload(scene.model, DRACO);
