// The Hollow Reach: nine survey sites, asteroid fields and star layers.
// buildSector turns a seed into the whole playable world.

import { WORLD } from './config.js';
import { makeRng } from './rng.js';

export const SITE_DEFS = [
  {
    id: 'anchorage',
    name: 'Kestrel Anchorage',
    short: 'ANCHORAGE',
    kind: 'home',
    x: 600,
    y: 1800,
    radius: 64,
    data: 0,
    blurb: 'Home dock. Bank your survey here.',
    discovery: 'Docked at Kestrel Anchorage',
  },
  {
    id: 'halcyon',
    name: 'Halcyon',
    short: 'HALCYON',
    kind: 'gas',
    x: 1440,
    y: 1500,
    radius: 92,
    data: 2,
    blurb: 'Banded gas giant with a tilted ring.',
    discovery: 'Halcyon ring survey complete',
  },
  {
    id: 'vess',
    name: 'Vess',
    short: 'VESS',
    kind: 'ice',
    x: 1800,
    y: 1780,
    radius: 60,
    data: 2,
    blurb: 'Cracked ice moon over a dark ocean.',
    discovery: 'Vess subsurface ocean found',
  },
  {
    id: 'loam',
    name: 'Loam',
    short: 'LOAM',
    kind: 'verdant',
    x: 950,
    y: 860,
    radius: 66,
    data: 3,
    blurb: 'Green-blue world under slow clouds.',
    discovery: 'Loam biosignatures logged',
  },
  {
    id: 'mourning',
    name: 'Mourning Bell',
    short: 'MOURNING BELL',
    kind: 'derelict',
    x: 2740,
    y: 1180,
    radius: 58,
    data: 2,
    blurb: 'A silent station, tilted in debris.',
    discovery: 'Mourning Bell star chart recovered',
  },
  {
    id: 'comet',
    name: 'Crystal Comet',
    short: 'CRYSTAL COMET',
    kind: 'comet',
    x: 3360,
    y: 2260,
    radius: 40,
    data: 1,
    blurb: 'Bright core dragging a crystal tail.',
    discovery: 'Crystal Comet fuel cache tapped',
  },
  {
    id: 'relay',
    name: 'Relay Spire',
    short: 'RELAY SPIRE',
    kind: 'relay',
    x: 1560,
    y: 2720,
    radius: 44,
    data: 2,
    blurb: 'Antenna spire blinking into the dark.',
    discovery: 'Relay Spire signal synced',
  },
  {
    id: 'cinder',
    name: 'Cinder',
    short: 'CINDER',
    kind: 'lava',
    x: 3840,
    y: 920,
    radius: 70,
    data: 4,
    blurb: 'Dark crust veined with orange fire.',
    discovery: 'Cinder mantle readings taken',
  },
  {
    id: 'quiet',
    name: 'The Quiet Engine',
    short: 'QUIET ENGINE',
    kind: 'engine',
    x: 4140,
    y: 2820,
    radius: 78,
    data: 5,
    blurb: 'An ancient ring, dim and patient.',
    discovery: 'The Quiet Engine answers',
    hidden: true,
  },
];

export function siteById(sector, siteId) {
  for (const site of sector.sites) {
    if (site.id === siteId) return site;
  }
  return null;
}

export function homeSite(sector) {
  return siteById(sector, 'anchorage');
}

export function generateStarfield(rng, count, parallax) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng.range(0, WORLD.width),
      y: rng.range(0, WORLD.height),
      r: rng.range(0.6, 2.2),
      twinkle: rng.range(0, Math.PI * 2),
      parallax,
      warm: rng.chance(0.18),
    });
  }
  return stars;
}

export function generateNebulae(rng) {
  const blobs = [];
  const anchors = [
    { x: 1200, y: 1100, hue: 'teal' },
    { x: 2500, y: 2000, hue: 'violet' },
    { x: 3600, y: 1400, hue: 'teal' },
    { x: 900, y: 2600, hue: 'violet' },
    { x: 4200, y: 2400, hue: 'teal' },
    { x: 3000, y: 3000, hue: 'violet' },
  ];
  for (const anchor of anchors) {
    blobs.push({
      x: anchor.x + rng.range(-160, 160),
      y: anchor.y + rng.range(-160, 160),
      r: rng.range(280, 520),
      hue: anchor.hue,
      drift: rng.range(0, Math.PI * 2),
    });
  }
  return blobs;
}

export function generateAsteroids(rng, sites) {
  const rocks = [];
  const derelictCluster = [
    { x: 2520, y: 1340 },
    { x: 2940, y: 1030 },
    { x: 2660, y: 1430 },
    { x: 2890, y: 1320 },
  ];
  for (const spot of derelictCluster) {
    const vertices = [];
    const points = rng.int(7, 10);
    for (let i = 0; i < points; i++) vertices.push(rng.range(0.72, 1.18));
    rocks.push({ x: spot.x, y: spot.y, r: rng.range(16, 26), angle: rng.range(0, Math.PI * 2), spin: rng.range(-0.22, 0.22), vertices, shade: rng.range(0.75, 1.15) });
  }
  let guard = 0;
  while (rocks.length < 38 && guard < 600) {
    guard += 1;
    const x = rng.range(220, WORLD.width - 220);
    const y = rng.range(220, WORLD.height - 220);
    let clear = true;
    for (const site of sites) {
      const dx = x - site.x;
      const dy = y - site.y;
      if (dx * dx + dy * dy < 240 * 240) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;
    const vertices = [];
    const points = rng.int(7, 10);
    for (let i = 0; i < points; i++) {
      vertices.push(rng.range(0.72, 1.18));
    }
    rocks.push({
      x,
      y,
      r: rng.range(13, 30),
      angle: rng.range(0, Math.PI * 2),
      spin: rng.range(-0.22, 0.22),
      vertices,
      shade: rng.range(0.75, 1.15),
    });
  }
  return rocks;
}

export function buildSector(seed) {
  const rng = makeRng('hollow-reach-' + seed);
  const sites = SITE_DEFS.map((def) => ({ ...def, charted: false, revealed: !def.hidden }));
  const asteroids = generateAsteroids(rng, sites);
  return {
    seed,
    sites,
    asteroids,
    starLayers: [
      generateStarfield(rng, 170, 0.25),
      generateStarfield(rng, 150, 0.5),
      generateStarfield(rng, 120, 0.8),
    ],
    nebulae: generateNebulae(rng),
  };
}

export function visibleSites(sector, mission) {
  return sector.sites.filter((site) => site.revealed || mission.chartRevealed);
}

export function distanceBetween(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return Math.sqrt(dx * dx + dy * dy);
}
