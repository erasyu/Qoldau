/**
 * One day in Almaty. Index 0 is the establishing shot at dawn,
 * 1–4 are the help scenes. Sky, light and camera all read from here.
 */
export type Shot = {
  skyTop: string;
  skyLow: string;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  sun: string;
  sunPower: number;
  glow: number;
};

export const SHOTS: Shot[] = [
  { skyTop: "#bcd9d8", skyLow: "#eef5f1", hemiSky: "#eaf6f4", hemiGround: "#4c7263", hemi: 1.5, sun: "#fff1d6", sunPower: 1.9, glow: 0.92 },
  { skyTop: "#b3d7da", skyLow: "#f0f6f1", hemiSky: "#f0f9f7", hemiGround: "#557a6a", hemi: 1.6, sun: "#fff2da", sunPower: 2.1, glow: 0.8 },
  { skyTop: "#9fccd9", skyLow: "#e9f4f2", hemiSky: "#f2fbff", hemiGround: "#5c8272", hemi: 1.7, sun: "#ffffff", sunPower: 2.3, glow: 0.75 },
  { skyTop: "#a9c9b8", skyLow: "#f3e4c2", hemiSky: "#f7ecd2", hemiGround: "#4a6b58", hemi: 1.4, sun: "#ffca7d", sunPower: 2.4, glow: 0.95 },
  { skyTop: "#041a14", skyLow: "#0f4435", hemiSky: "#7fb6a6", hemiGround: "#0b2a20", hemi: 0.95, sun: "#a8cfe0", sunPower: 0.7, glow: 1.25 },
];

export const SCENES = [
  { key: "clinic", time: "08:00", model: "/models/clinic.glb" },
  { key: "grocery", time: "13:00", model: "/models/grocery.glb" },
  { key: "tech", time: "17:00", model: "/models/tech.glb" },
  { key: "lesson", time: "20:00", model: "/models/lesson.glb" },
] as const;

/** Scene origins in world space. Must match STOPS in scripts/build-models.mjs. */
export const STOPS: [number, number, number][] = [
  [0, 0, 0],
  [18, 0, -2.5],
  [36, 0, 0],
  [54, 0, -2.5],
];

/** Mutable scroll state shared between the DOM and the render loop (no re-renders). */
export type FilmState = {
  /** film position, 0 (dawn) … 4 (evening) */
  f: number;
  invalidate?: () => void;
};
