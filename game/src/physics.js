// Ship dynamics for Kestrel Drift: drift, thrust, boost, gravity, heat.
// stepShip advances the ship one fixed timestep; it never reads the clock.

import { SHIP_TUNING, ZONES, WORLD, clampNumber } from './config.js';
import { siteById } from './sector.js';

export function createShip(home) {
  return {
    x: home.x + 200,
    y: home.y + 40,
    vx: 0,
    vy: 0,
    angle: -0.4,
    thrusting: false,
    boosting: false,
    braking: false,
    shake: 0,
    trail: [],
  };
}

export function shipSpeed(ship) {
  return Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
}

export function turnShip(ship, turn, dt) {
  ship.angle += turn * SHIP_TUNING.turnRate * dt;
  while (ship.angle > Math.PI) ship.angle -= Math.PI * 2;
  while (ship.angle < -Math.PI) ship.angle += Math.PI * 2;
}

export function applyThrust(ship, input, mission, dt) {
  const wantBoost = input.boost && mission.fuel > 0;
  const accel = SHIP_TUNING.thrustAccel * (wantBoost ? SHIP_TUNING.boostMultiplier : 1);
  ship.thrusting = input.thrust && mission.fuel > 0;
  ship.boosting = ship.thrusting && wantBoost;
  ship.braking = input.brake;
  if (!ship.thrusting) return 0;
  let burn = ship.boosting ? SHIP_TUNING.fuelBurnBoost : SHIP_TUNING.fuelBurnThrust;
  if (ship.boosting && mission.coolant) burn *= SHIP_TUNING.coolantBoostSaving;
  const dirX = input.dirX;
  const dirY = input.dirY;
  ship.vx += dirX * accel * dt;
  ship.vy += dirY * accel * dt;
  return burn * dt;
}

export function applyBrake(ship, dt) {
  if (!ship.braking) return;
  const damp = Math.exp(-SHIP_TUNING.brakeDamping * dt);
  ship.vx *= damp;
  ship.vy *= damp;
}

export function applyGravityWell(ship, sector, dt) {
  const giant = siteById(sector, 'halcyon');
  if (!giant) return false;
  const dx = giant.x - ship.x;
  const dy = giant.y - ship.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist < 30 || dist > ZONES.gravityRadius) return false;
  const falloff = 1 - dist / ZONES.gravityRadius;
  const pull = ZONES.gravityStrength * falloff * falloff;
  ship.vx += (dx / dist) * pull * dt;
  ship.vy += (dy / dist) * pull * dt;
  return true;
}

export function applyHeatZone(ship, sector, mission, dt) {
  const lava = siteById(sector, 'cinder');
  if (!lava) return false;
  const dx = ship.x - lava.x;
  const dy = ship.y - lava.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > ZONES.heatRadius) return false;
  const closeness = 1 - dist / ZONES.heatRadius;
  mission.hull = clampNumber(mission.hull - ZONES.heatHullPerSecond * closeness * dt, 0, 100);
  return true;
}

export function collideAsteroids(ship, sector, mission) {
  let hit = false;
  for (const rock of sector.asteroids) {
    const dx = ship.x - rock.x;
    const dy = ship.y - rock.y;
    const minDist = rock.r + SHIP_TUNING.shipRadius;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist || distSq === 0) continue;
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    ship.x = rock.x + nx * minDist;
    ship.y = rock.y + ny * minDist;
    const intoRock = ship.vx * nx + ship.vy * ny;
    if (intoRock < 0) {
      ship.vx -= 1.7 * intoRock * nx;
      ship.vy -= 1.7 * intoRock * ny;
      ship.vx *= 0.62;
      ship.vy *= 0.62;
      mission.hull = clampNumber(mission.hull - 5, 0, 100);
      hit = true;
    }
  }
  return hit;
}

export function clampSpeed(ship) {
  const speed = shipSpeed(ship);
  const cap = ship.boosting ? SHIP_TUNING.boostMaxSpeed : SHIP_TUNING.maxSpeed;
  if (speed > cap && speed > 0) {
    ship.vx = (ship.vx / speed) * cap;
    ship.vy = (ship.vy / speed) * cap;
  }
}

export function stepShip(ship, sector, mission, input, dt) {
  turnShip(ship, input.turn, dt);
  const burned = applyThrust(ship, input, mission, dt);
  applyBrake(ship, dt);
  const inGravity = applyGravityWell(ship, sector, dt);
  const inHeat = applyHeatZone(ship, sector, mission, dt);
  clampSpeed(ship);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clampNumber(ship.x, 40, WORLD.width - 40);
  ship.y = clampNumber(ship.y, 40, WORLD.height - 40);
  ship.shake = ship.boosting ? Math.min(1, ship.shake + dt * 6) : Math.max(0, ship.shake - dt * 4);
  ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
  if (ship.trail.length > 42) ship.trail.shift();
  for (const point of ship.trail) point.life -= dt * 0.9;
  ship.trail = ship.trail.filter((point) => point.life > 0);
  return { burned, inGravity, inHeat };
}

export function autopilotInput(ship, targetX, targetY, arriveRadius) {
  const dx = targetX - ship.x;
  const dy = targetY - ship.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const speed = shipSpeed(ship);
  const desiredSpeed = Math.min(300, Math.max(22, dist * 1.05));
  const inv = dist > 1 ? 1 / dist : 0;
  const steerX = dx * inv * desiredSpeed - ship.vx;
  const steerY = dy * inv * desiredSpeed - ship.vy;
  const steerMag = Math.sqrt(steerX * steerX + steerY * steerY);
  const steerAngle = steerMag > 1 ? Math.atan2(steerY, steerX) : ship.angle;
  let diff = steerAngle - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = clampNumber(diff * 2.6, -1, 1);
  const thrust = steerMag > 24 && Math.abs(diff) < 1.05;
  const brake = speed > desiredSpeed + 55 && dist < 280;
  return {
    turn,
    thrust,
    brake,
    boost: dist > 620 && speed < 250,
    dirX: Math.cos(ship.angle),
    dirY: Math.sin(ship.angle),
    scanHeld: dist < Math.max(arriveRadius, 170),
    dist,
    speed,
  };
}
