// Scanning and discoveries for Kestrel Drift.
// Holding position inside scan range fills the ring; completion pays out
// data and applies the site effect that changes the next decision.

import { MISSION } from './config.js';
import { distanceBetween } from './sector.js';
import { shipSpeed } from './physics.js';
import { pushLog } from './mission.js';

export const DISCOVERY_EFFECTS = {
  halcyon: { note: 'Gravity lanes mapped', apply(mission) { mission.data += 2; } },
  vess: { note: 'Coolant: boost burns 30% less', apply(mission) { mission.data += 2; mission.coolant = true; } },
  loam: { note: 'Biosignatures +3 DATA', apply(mission) { mission.data += 3; } },
  mourning: { note: 'Star chart: hidden site revealed', apply(mission, sector) { mission.data += 2; mission.chartRevealed = true; const q = sector.sites.find((s) => s.id === 'quiet'); if (q) q.revealed = true; } },
  comet: { note: 'Fuel cache +25 FUEL', apply(mission) { mission.data += 1; if (!mission.fuelCacheUsed) { mission.fuel = Math.min(100, mission.fuel + 25); mission.fuelCacheUsed = true; } } },
  relay: { note: 'Signal sync +60s sol clock', apply(mission) { mission.data += 2; mission.solLeft += 60; } },
  cinder: { note: 'Mantle readings +4 DATA', apply(mission) { mission.data += 4; } },
  quiet: { note: 'Ancient engine +5 DATA', apply(mission) { mission.data += 5; } },
};

export function nearestScannableSite(ship, sector, mission) {
  let best = null;
  let bestDist = Infinity;
  for (const site of sector.sites) {
    if (site.kind === 'home') continue;
    if (site.charted) continue;
    if (site.hidden && !mission.chartRevealed) continue;
    const dist = distanceBetween(ship.x, ship.y, site.x, site.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return { site: best, dist: bestDist };
}

export function scanConditionsMet(ship, site) {
  if (!site) return false;
  const dist = distanceBetween(ship.x, ship.y, site.x, site.y);
  return dist <= MISSION.scanRadius + site.radius * 0.4 && shipSpeed(ship) <= MISSION.scanMaxSpeed;
}

export function completeDiscovery(mission, sector, site) {
  site.charted = true;
  mission.chartedCount += 1;
  const effect = DISCOVERY_EFFECTS[site.id];
  let note = '';
  if (effect) {
    effect.apply(mission, sector);
    note = effect.note;
  } else {
    mission.data += site.data;
  }
  mission.banner = {
    title: 'DISCOVERY — ' + site.name.toUpperCase(),
    detail: '+' + site.data + ' DATA · ' + note,
    life: 4.2,
  };
  pushLog(mission, site.discovery + ' +' + site.data + ' DATA', 'find');
  if (note) pushLog(mission, note, 'info');
  mission.scan = { siteId: null, progress: 0, active: false };
  return site;
}

export function updateScan(ship, sector, mission, scanHeld, dt) {
  const { site } = nearestScannableSite(ship, sector, mission);
  const inRange = scanConditionsMet(ship, site);
  if (!site || !inRange) {
    if (mission.scan.active) {
      mission.scan.progress = Math.max(0, mission.scan.progress - dt * 0.35);
      if (mission.scan.progress <= 0) mission.scan = { siteId: null, progress: 0, active: false };
    }
    return { scanning: false, site, completed: null };
  }
  const wantsScan = scanHeld || mission.scan.siteId === site.id || mission.scan.active;
  if (!wantsScan) {
    return { scanning: false, site, completed: null, ready: true };
  }
  if (mission.scan.siteId !== site.id) {
    mission.scan = { siteId: site.id, progress: 0, active: true };
    pushLog(mission, 'Scanning ' + site.name + '…', 'scan');
  }
  mission.scan.active = true;
  mission.scan.progress += dt / MISSION.scanSeconds;
  if (mission.scan.progress >= 1) {
    const done = completeDiscovery(mission, sector, site);
    return { scanning: false, site, completed: done };
  }
  return { scanning: true, site, completed: null };
}

export function beginScan(mission, sector, ship) {
  const { site } = nearestScannableSite(ship, sector, mission);
  if (!site) return false;
  if (!scanConditionsMet(ship, site)) return false;
  mission.scan = { siteId: site.id, progress: Math.max(mission.scan.progress, 0.01), active: true };
  return true;
}
