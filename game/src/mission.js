// Mission state for Kestrel Drift: fuel, sol clock, banking and grades.
// createMission owns the run; bankAtHome and gradeMission close it out.

import { MISSION, formatSolClock } from './config.js';
import { homeSite, distanceBetween } from './sector.js';
import { shipSpeed } from './physics.js';

export function createMission() {
  return {
    phase: 'menu',
    fuel: MISSION.startFuel,
    hull: MISSION.startHull,
    data: 0,
    solLeft: MISSION.solSeconds,
    elapsed: 0,
    chartedCount: 0,
    coolant: false,
    chartRevealed: false,
    fuelCacheUsed: false,
    waypointId: null,
    chartOpen: false,
    banner: null,
    log: [],
    scan: { siteId: null, progress: 0, active: false },
    result: null,
    lowFuelWarned: false,
  };
}

export function pushLog(mission, text, kind) {
  mission.log.push({ text, kind: kind || 'info', at: formatSolClock(mission.solLeft), fresh: 1 });
  if (mission.log.length > 40) mission.log.shift();
}

export function liveScore(mission) {
  return mission.data * MISSION.scorePerData + mission.chartedCount * MISSION.scorePerSite + Math.floor(mission.fuel) * MISSION.scorePerFuel;
}

export function gradeMission(chartedCount, stranded) {
  let grade = 'C';
  if (chartedCount >= 8) grade = 'S';
  else if (chartedCount >= 6) grade = 'A';
  else if (chartedCount >= 4) grade = 'B';
  if (stranded && (grade === 'S' || grade === 'A' || grade === 'B')) grade = 'C';
  return grade;
}

export function finishMission(mission, reason) {
  const stranded = reason === 'stranded';
  let score = liveScore(mission);
  if (stranded) score = Math.floor(score * MISSION.strandedPenalty);
  mission.result = {
    reason,
    charted: mission.chartedCount,
    data: mission.data,
    fuelLeft: Math.floor(mission.fuel),
    hull: Math.round(mission.hull),
    score,
    grade: gradeMission(mission.chartedCount, stranded),
  };
  mission.phase = 'results';
  return mission.result;
}

export function bankAtHome(mission) {
  pushLog(mission, 'Banked survey at Kestrel Anchorage', 'dock');
  return finishMission(mission, 'banked');
}

export function checkStranded(ship, sector, mission) {
  if (mission.phase !== 'flying') return false;
  if (mission.fuel > 0.05) return false;
  if (shipSpeed(ship) > MISSION.strandedSpeed) return false;
  const home = homeSite(sector);
  const distHome = distanceBetween(ship.x, ship.y, home.x, home.y);
  if (distHome < MISSION.strandedHomeDistance) return false;
  pushLog(mission, 'STRANDED — tow dispatched', 'warn');
  finishMission(mission, 'stranded');
  return true;
}

export function checkSolEnded(mission) {
  if (mission.phase !== 'flying') return false;
  if (mission.solLeft > 0) return false;
  pushLog(mission, 'SOL ENDED — survey closed', 'warn');
  finishMission(mission, 'sol');
  return true;
}

export function routeFuelEstimate(ship, target) {
  const dist = distanceBetween(ship.x, ship.y, target.x, target.y);
  const cruise = dist * 0.021;
  const manoeuvre = 3 + dist * 0.004;
  return Math.max(2, Math.round(cruise + manoeuvre));
}

export function fuelRangeRadius(fuel) {
  return Math.max(0, (fuel - 4) / 0.025);
}

export function canReach(ship, target, fuel) {
  return routeFuelEstimate(ship, target) <= fuel;
}

export function tickMissionClock(mission, dt) {
  if (mission.phase !== 'flying') return;
  mission.elapsed += dt;
  mission.solLeft = Math.max(0, mission.solLeft - dt);
  for (const entry of mission.log) {
    if (entry.fresh > 0) entry.fresh = Math.max(0, entry.fresh - dt * 0.25);
  }
  if (mission.banner) {
    mission.banner.life -= dt;
    if (mission.banner.life <= 0) mission.banner = null;
  }
}
