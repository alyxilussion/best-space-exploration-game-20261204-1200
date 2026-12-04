// Kestrel Drift — mission constants, ship tuning and palette.
// One clear job: every number the rest of the game tunes by lives here.

export const WORLD = { width: 4800, height: 3600 };

export const VIEW = { width: 768, height: 480 };

export const MISSION = {
  startFuel: 100,
  startHull: 100,
  solSeconds: 360,
  scanSeconds: 2.5,
  scanRadius: 170,
  scanMaxSpeed: 80,
  dockRadius: 150,
  dockMaxSpeed: 55,
  strandedSpeed: 14,
  strandedHomeDistance: 500,
  scorePerData: 250,
  scorePerSite: 100,
  scorePerFuel: 10,
  strandedPenalty: 0.7,
};

export const SHIP_TUNING = {
  thrustAccel: 150,
  boostMultiplier: 1.85,
  turnRate: 3.4,
  brakeDamping: 2.6,
  maxSpeed: 330,
  boostMaxSpeed: 430,
  fuelBurnThrust: 3.1,
  fuelBurnBoost: 7.8,
  coolantBoostSaving: 0.7,
  shipRadius: 16,
  shipScreenLength: 46,
};

export const ZONES = {
  gravityRadius: 460,
  gravityStrength: 120,
  heatRadius: 340,
  heatHullPerSecond: 4.5,
};

export const PALETTE = {
  deep: '#050816',
  deepEdge: '#0a1026',
  teal: '#37e0c8',
  tealDim: '#1b8f82',
  amber: '#ffb347',
  amberHot: '#ff8c42',
  violet: '#8a6cff',
  pale: '#eaf6ff',
  muted: '#8fa3bf',
  panel: 'rgba(8, 14, 30, 0.86)',
  panelEdge: 'rgba(90, 180, 210, 0.45)',
  danger: '#ff5a6e',
  good: '#5df2a6',
  gold: '#ffd76a',
};

export const FONT = {
  hud: '700 15px "Segoe UI", system-ui, sans-serif',
  hudSmall: '600 12px "Segoe UI", system-ui, sans-serif',
  log: '600 11px "Segoe UI", system-ui, sans-serif',
  title: '800 34px "Segoe UI", system-ui, sans-serif',
  banner: '800 17px "Segoe UI", system-ui, sans-serif',
  label: '700 12px "Segoe UI", system-ui, sans-serif',
};

export function clampNumber(value, low, high) {
  if (value < low) return low;
  if (value > high) return high;
  return value;
}

export function formatSolClock(secondsLeft) {
  const total = Math.max(0, Math.floor(secondsLeft));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return mm + ':' + ss;
}

export function formatScore(score) {
  const whole = Math.max(0, Math.round(score));
  return whole.toLocaleString('en-US');
}
