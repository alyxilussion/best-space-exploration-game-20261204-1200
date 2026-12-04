// Kestrel Drift boot and fixed-step loop.
// bootGame wires input, audio and the mission; fixedStepLoop advances
// the simulation in 1/120s steps so play is frame-rate independent.

import { VIEW, MISSION } from './config.js';
import { seedFromQuery, makeRng } from './rng.js';
import { buildSector, homeSite, siteById, distanceBetween } from './sector.js';
import { createShip, stepShip, shipSpeed, autopilotInput, collideAsteroids } from './physics.js';
import { createMission, pushLog, tickMissionClock, bankAtHome, checkStranded, checkSolEnded, liveScore } from './mission.js';
import { updateScan, beginScan } from './scan.js';
import { cameraFor, drawWorld } from './render.js';
import { drawHud, drawSidePanel, drawDiscoveryBanner, drawChartOverlay, drawResultsPanel, drawMenu, drawPauseNote } from './hud.js';
import { createAudio, ensureAudio, engineHum, scanPing, discoveryChime, dockClunk, lowFuelHorn, toggleMute } from './audio.js';
import { createInputState, bindKeys, bindMouse, readThrustVector, pickWaypoint, pickChartSite, pointInRect } from './input.js';
import { stageShot } from './shots.js';

export const FIXED_DT = 1 / 120;

export function createGameState(seed) {
  const sector = buildSector(seed);
  const home = homeSite(sector);
  return {
    seed,
    sector,
    ship: createShip(home),
    mission: createMission(),
    input: createInputState(),
    audio: createAudio(),
    particles: [],
    particleRng: makeRng('particles-' + seed),
    time: 0,
    camera: cameraFor(createShip(home)),
    cameraOverride: null,
    paused: false,
    frozen: false,
    autopilotTarget: null,
    menuButton: null,
    scanPingTimer: 0,
    hornTimer: 0,
  };
}

export function startMission(state) {
  const home = homeSite(state.sector);
  state.sector = buildSector(state.seed);
  state.ship = createShip(home);
  state.mission = createMission();
  state.mission.phase = 'flying';
  state.particles = [];
  state.autopilotTarget = null;
  pushLog(state.mission, 'Survey launched from Kestrel Anchorage', 'info');
  pushLog(state.mission, 'Chart 9 sites before the sol ends', 'info');
}

export function spawnThrustParticles(state, dt) {
  const ship = state.ship;
  if (!ship.thrusting) return;
  const count = ship.boosting ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const back = ship.angle + Math.PI + state.particleRng.range(-0.35, 0.35);
    const speed = state.particleRng.range(60, 150);
    state.particles.push({
      x: ship.x - Math.cos(ship.angle) * 16,
      y: ship.y - Math.sin(ship.angle) * 16,
      vx: ship.vx * 0.3 + Math.cos(back) * speed,
      vy: ship.vy * 0.3 + Math.sin(back) * speed,
      r: state.particleRng.range(1.4, 3.2),
      life: state.particleRng.range(0.35, 0.8),
      color: ship.boosting ? '#ffd76a' : '#ffb347',
    });
  }
  if (state.particles.length > 260) state.particles.splice(0, state.particles.length - 260);
}

export function updateParticles(state, dt) {
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt * 1.4;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

export function currentInput(state) {
  if (state.autopilotTarget) {
    const target = siteById(state.sector, state.autopilotTarget);
    if (target) return autopilotInput(state.ship, target.x, target.y, 90);
  }
  return readThrustVector(state.input, state.ship, state.camera);
}

export function checkDocking(state) {
  const mission = state.mission;
  if (mission.phase !== 'flying') return false;
  if (mission.chartedCount < 1) return false;
  if (mission.elapsed < 4) return false;
  const home = homeSite(state.sector);
  const dist = distanceBetween(state.ship.x, state.ship.y, home.x, home.y);
  if (dist <= MISSION.dockRadius + home.radius * 0.4 && shipSpeed(state.ship) <= MISSION.dockMaxSpeed) {
    bankAtHome(mission);
    dockClunk(state.audio);
    return true;
  }
  return false;
}

export function stepGame(state, dt) {
  const mission = state.mission;
  state.time += dt;
  if (mission.phase !== 'flying' || state.paused || state.frozen) {
    updateParticles(state, dt);
    return;
  }
  tickMissionClock(mission, dt);
  const input = currentInput(state);
  const outcome = stepShip(state.ship, state.sector, mission, input, dt);
  mission.fuel = Math.max(0, mission.fuel - outcome.burned);
  if (collideAsteroids(state.ship, state.sector, mission)) {
    pushLog(mission, 'Asteroid strike — hull -5', 'warn');
  }
  spawnThrustParticles(state, dt);
  updateParticles(state, dt);
  const scanResult = updateScan(state.ship, state.sector, mission, input.scanHeld, dt);
  if (scanResult.completed) {
    discoveryChime(state.audio);
    if (state.autopilotTarget === scanResult.completed.id) state.autopilotTarget = null;
  }
  if (mission.scan.active) {
    state.scanPingTimer -= dt;
    if (state.scanPingTimer <= 0) {
      scanPing(state.audio, mission.scan.progress);
      state.scanPingTimer = 0.45;
    }
  }
  engineHum(state.audio, state.ship.thrusting, state.ship.boosting);
  if (mission.fuel < 20 && mission.fuel > 0) {
    state.hornTimer -= dt;
    if (state.hornTimer <= 0) {
      lowFuelHorn(state.audio);
      state.hornTimer = 3.5;
    }
  }
  if (checkDocking(state)) return;
  if (checkSolEnded(mission)) return;
  checkStranded(state.ship, state.sector, mission);
  state.camera = state.cameraOverride || cameraFor(state.ship);
}

export function drawFrame(ctx, state) {
  state.camera = state.cameraOverride || cameraFor(state.ship);
  drawWorld(ctx, state);
  drawHud(ctx, state);
  drawSidePanel(ctx, state);
  drawDiscoveryBanner(ctx, state.mission);
  if (state.mission.phase === 'menu') {
    state.menuButton = drawMenu(ctx, state);
  }
  if (state.mission.chartOpen) drawChartOverlay(ctx, state);
  if (state.mission.phase === 'results') drawResultsPanel(ctx, state.mission);
  if (state.paused && state.mission.phase === 'flying') drawPauseNote(ctx);
}

export function fixedStepLoop(state, ctx) {
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed > 0.25) elapsed = 0.25;
    accumulator += elapsed;
    while (accumulator >= FIXED_DT) {
      stepGame(state, FIXED_DT);
      accumulator -= FIXED_DT;
    }
    drawFrame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

export function exposeTestHooks(state) {
  window.__kestrel = {
    getState() {
      return {
        fuel: Math.floor(state.mission.fuel),
        hull: Math.round(state.mission.hull),
        data: state.mission.data,
        charted: state.mission.chartedCount,
        speed: Math.round(shipSpeed(state.ship)),
        phase: state.mission.phase,
        logLength: state.mission.log.length,
        chartOpen: state.mission.chartOpen,
        scanProgress: state.mission.scan.progress,
        scanActive: state.mission.scan.active,
        score: liveScore(state.mission),
        solLeft: Math.round(state.mission.solLeft),
        waypoint: state.mission.waypointId,
        shipX: Math.round(state.ship.x),
        shipY: Math.round(state.ship.y),
      };
    },
    setWaypoint(siteId) {
      state.mission.waypointId = siteId;
      return siteId;
    },
    beginScan() {
      return beginScan(state.mission, state.sector, state.ship);
    },
    flyTo(siteId) {
      state.mission.waypointId = siteId;
      state.autopilotTarget = siteId;
      return siteId;
    },
    launch() {
      startMission(state);
      return state.mission.phase;
    },
  };
}

export function bootGame() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const seed = seedFromQuery(window.location.search, 7);
  const state = createGameState(seed);
  state.camera = cameraFor(state.ship);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const handlers = {
    toggleChart() {
      if (state.mission.phase === 'flying') state.mission.chartOpen = !state.mission.chartOpen;
    },
    togglePause() {
      if (state.mission.chartOpen) {
        state.mission.chartOpen = false;
        return;
      }
      if (state.mission.phase === 'flying') state.paused = !state.paused;
    },
    toggleMute() {
      ensureAudio(state.audio);
      toggleMute(state.audio);
    },
    restart() {
      if (state.mission.phase !== 'menu') startMission(state);
    },
    confirm() {
      ensureAudio(state.audio);
      if (state.mission.phase === 'menu' || state.mission.phase === 'results') startMission(state);
    },
    press(point) {
      ensureAudio(state.audio);
      if (state.mission.phase === 'menu') {
        if (state.menuButton && pointInRect(point, state.menuButton)) startMission(state);
        return;
      }
      if (state.mission.phase !== 'flying') return;
      if (state.mission.chartOpen) {
        const picked = pickChartSite(point, state.sector, state.mission);
        if (picked) state.mission.waypointId = picked.id;
        return;
      }
      if (point.x > VIEW.width - 212 && point.y > 52 && point.y < 360) {
        state.mission.chartOpen = true;
        return;
      }
      const picked = pickWaypoint(point, state.sector, state.camera, state.mission);
      if (picked) state.mission.waypointId = picked.id;
    },
  };
  bindKeys(state.input, handlers);
  bindMouse(canvas, state.input, handlers);
  exposeTestHooks(state);
  if (shot) {
    stageShot(state, shot, stepGame);
    drawFrame(ctx, state);
    window.__shotReady = true;
    return state;
  }
  drawFrame(ctx, state);
  fixedStepLoop(state, ctx);
  return state;
}

bootGame();
