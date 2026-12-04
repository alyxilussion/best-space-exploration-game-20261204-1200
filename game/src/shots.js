// Deterministic screenshot staging for Kestrel Drift.
// Each ?shot= scene sets a mission state, runs fixed autopilot steps so
// thrust, trails and scan rings are alive, then freezes the frame.

import { siteById } from './sector.js';
import { pushLog, bankAtHome } from './mission.js';
import { FIXED_DT } from './main.js';

export function markCharted(state, siteId) {
  const site = siteById(state.sector, siteId);
  if (site && !site.charted) {
    site.charted = true;
    state.mission.chartedCount += 1;
  }
  return site;
}

export function runSteps(state, stepGame, count) {
  for (let i = 0; i < count; i++) stepGame(state, FIXED_DT);
}

export function stageCover(state, stepGame) {
  const mission = state.mission;
  mission.phase = 'flying';
  markCharted(state, 'loam');
  markCharted(state, 'vess');
  mission.data = 5;
  mission.fuel = 58;
  mission.hull = 100;
  mission.solLeft = 192;
  mission.elapsed = 168;
  mission.coolant = true;
  mission.waypointId = 'mourning';
  mission.banner = { title: 'DISCOVERY — VESS OCEAN', detail: '+2 DATA · Coolant: boost burns 30% less', life: 4.2 };
  mission.solLeft = 352;
  pushLog(mission, 'Survey launched from Kestrel Anchorage', 'info');
  mission.solLeft = 286;
  pushLog(mission, 'Loam biosignatures logged +3 DATA', 'find');
  mission.solLeft = 201;
  pushLog(mission, 'Scanning Vess…', 'scan');
  mission.solLeft = 193;
  pushLog(mission, 'Vess subsurface ocean found +2 DATA', 'find');
  pushLog(mission, 'Coolant: boost burns 30% less', 'info');
  mission.solLeft = 192;
  state.ship.x = 1720;
  state.ship.y = 1680;
  state.ship.angle = -0.46;
  state.ship.vx = 70;
  state.ship.vy = -32;
  state.autopilotTarget = 'mourning';
  state.cameraOverride = { x: 1700, y: 1655 };
  runSteps(state, stepGame, 50);
  mission.banner = { title: 'DISCOVERY — VESS OCEAN', detail: '+2 DATA · Coolant: boost burns 30% less', life: 4.2 };
  mission.fuel = 58;
  mission.solLeft = 192;
  state.ship.thrusting = true;
  state.frozen = true;
}

export function stageScan(state, stepGame) {
  const mission = state.mission;
  mission.phase = 'flying';
  markCharted(state, 'loam');
  mission.data = 3;
  mission.fuel = 71;
  mission.hull = 92;
  mission.solLeft = 258;
  mission.elapsed = 102;
  mission.waypointId = 'mourning';
  pushLog(mission, 'Loam biosignatures logged +3 DATA', 'find');
  pushLog(mission, 'Asteroid strike — hull -5', 'warn');
  pushLog(mission, 'Scanning Mourning Bell…', 'scan');
  state.ship.x = 2620;
  state.ship.y = 1280;
  state.ship.angle = -0.7;
  state.ship.vx = 18;
  state.ship.vy = -12;
  mission.scan = { siteId: 'mourning', progress: 0.55, active: true };
  state.autopilotTarget = 'mourning';
  runSteps(state, stepGame, 42);
  mission.hull = 92;
  state.frozen = true;
}

export function stageChart(state, stepGame) {
  const mission = state.mission;
  mission.phase = 'flying';
  markCharted(state, 'loam');
  markCharted(state, 'halcyon');
  markCharted(state, 'vess');
  markCharted(state, 'mourning');
  mission.data = 9;
  mission.fuel = 64;
  mission.hull = 88;
  mission.solLeft = 231;
  mission.elapsed = 129;
  mission.coolant = true;
  mission.chartRevealed = true;
  const quiet = siteById(state.sector, 'quiet');
  if (quiet) quiet.revealed = true;
  mission.waypointId = 'mourning';
  mission.chartOpen = true;
  pushLog(mission, 'Halcyon ring survey complete +2 DATA', 'find');
  pushLog(mission, 'Vess subsurface ocean found +2 DATA', 'find');
  pushLog(mission, 'Mourning Bell star chart recovered +2 DATA', 'find');
  pushLog(mission, 'Star chart: hidden site revealed', 'info');
  state.ship.x = 2140;
  state.ship.y = 1240;
  state.ship.angle = 0.1;
  state.ship.vx = 40;
  state.ship.vy = 4;
  runSteps(state, stepGame, 24);
  mission.chartOpen = true;
  state.frozen = true;
}

export function stageDock(state, stepGame) {
  const mission = state.mission;
  mission.phase = 'flying';
  for (const id of ['halcyon', 'vess', 'loam', 'mourning', 'comet', 'relay', 'cinder']) markCharted(state, id);
  mission.data = 9;
  mission.fuel = 53;
  mission.hull = 84;
  mission.solLeft = 96;
  mission.elapsed = 264;
  mission.coolant = true;
  mission.chartRevealed = true;
  const quiet = siteById(state.sector, 'quiet');
  if (quiet) quiet.revealed = true;
  mission.solLeft = 300;
  pushLog(mission, 'Loam biosignatures logged +3 DATA', 'find');
  mission.solLeft = 240;
  pushLog(mission, 'Vess subsurface ocean found +2 DATA', 'find');
  mission.solLeft = 180;
  pushLog(mission, 'Mourning Bell star chart recovered +2 DATA', 'find');
  mission.solLeft = 150;
  pushLog(mission, 'Crystal Comet fuel cache tapped +25 FUEL', 'find');
  mission.solLeft = 120;
  pushLog(mission, 'Relay Spire signal synced +60s sol clock', 'find');
  mission.solLeft = 96;
  state.ship.x = 600;
  state.ship.y = 1800;
  state.ship.angle = 0.3;
  state.ship.vx = 0;
  state.ship.vy = 0;
  runSteps(state, stepGame, 12);
  if (mission.phase !== 'results') bankAtHome(mission);
  state.cameraOverride = { x: 514, y: 1610 };
  state.frozen = true;
}

export function stageShot(state, shotName, stepGame) {
  if (shotName === 'cover') stageCover(state, stepGame);
  else if (shotName === 'scan') stageScan(state, stepGame);
  else if (shotName === 'chart') stageChart(state, stepGame);
  else if (shotName === 'dock') stageDock(state, stepGame);
  else stageCover(state, stepGame);
  state.mission.phase = state.mission.phase === 'menu' ? 'flying' : state.mission.phase;
}
