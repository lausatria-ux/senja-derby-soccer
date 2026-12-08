// Pitch geometry, team identity and tuning for Senja Derby.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 76, top: 104, right: 1204, bottom: 654 };
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.centerX = (PITCH.left + PITCH.right) / 2;
PITCH.centerY = (PITCH.top + PITCH.bottom) / 2;
export const GOAL = { halfHeight: 62, depth: 34 };
export const BALL_RADIUS = 10;
export const PLAYER_RADIUS = 15;

export const TEAMS = [
  {
    id: 0, name: "KOTA BIRU", short: "BIR", attackDir: 1,
    shirt: "#1479ff", shirtDark: "#0750b8", shorts: "#ffffff", socks: "#1479ff",
    keeper: "#ffd23f", skin: ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#6b4423", "#ffdbac"],
  },
  {
    id: 1, name: "SENJA MERAH", short: "SEN", attackDir: -1,
    shirt: "#e63946", shirtDark: "#a41623", shorts: "#161a2e", socks: "#ffffff",
    keeper: "#22c55e", skin: ["#f1c27d", "#8d5524", "#ffdbac", "#c68642", "#6b4423", "#e0ac69"],
  },
];

// Formation anchors as fractions of the pitch. Blue attacks right; red is mirrored.
export const FORMATION = [
  { role: "GK", x: 0.045, y: 0.50, pace: 0.92 },
  { role: "DF", x: 0.20, y: 0.24, pace: 0.96 },
  { role: "DF", x: 0.20, y: 0.76, pace: 0.96 },
  { role: "MF", x: 0.38, y: 0.50, pace: 1.00 },
  { role: "FW", x: 0.43, y: 0.20, pace: 1.05 },
  { role: "FW", x: 0.43, y: 0.80, pace: 1.05 },
];
export const NAMES = [
  ["Raka", "Bimo", "Damar", "Galih", "Nanda", "Fajar"],
  ["Arka", "Yoga", "Rian", "Bagas", "Ilham", "Tegar"],
];
export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;

// Small deterministic generator so screenshot scenes and kick-offs repeat cleanly.
export function makeRandom(seed = 20261208) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
