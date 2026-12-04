// World rendering for Kestrel Drift: space, planets, stations and ship.
// Everything is drawn with Canvas 2D paths; no image assets are loaded.

import { PALETTE, VIEW, WORLD, FONT, clampNumber } from './config.js';

export function cameraFor(ship) {
  const halfW = VIEW.width / 2;
  const halfH = VIEW.height / 2;
  const x = clampNumber(ship.x, halfW - 120, WORLD.width - halfW + 120);
  const y = clampNumber(ship.y, halfH - 80, WORLD.height - halfH + 80);
  return { x, y };
}

export function worldToScreen(camera, wx, wy) {
  return { x: wx - camera.x + VIEW.width / 2, y: wy - camera.y + VIEW.height / 2 };
}

export function drawSpace(ctx, sector, camera, time) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.deepEdge);
  grad.addColorStop(0.55, PALETTE.deep);
  grad.addColorStop(1, '#03050f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const blob of sector.nebulae) {
    const pos = worldToScreen(camera, blob.x, blob.y);
    const radius = blob.r;
    if (pos.x < -radius || pos.x > VIEW.width + radius || pos.y < -radius || pos.y > VIEW.height + radius) continue;
    const glow = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius);
    if (blob.hue === 'teal') {
      glow.addColorStop(0, 'rgba(30, 160, 170, 0.20)');
      glow.addColorStop(0.6, 'rgba(20, 90, 130, 0.08)');
    } else {
      glow.addColorStop(0, 'rgba(120, 90, 220, 0.18)');
      glow.addColorStop(0.6, 'rgba(70, 50, 160, 0.07)');
    }
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const layer of sector.starLayers) {
    for (const star of layer) {
      const sx = star.x - camera.x * star.parallax + VIEW.width / 2;
      const sy = star.y - camera.y * star.parallax + VIEW.height / 2;
      const wrappedX = ((sx % VIEW.width) + VIEW.width) % VIEW.width;
      const wrappedY = ((sy % VIEW.height) + VIEW.height) % VIEW.height;
      const twinkle = 0.65 + 0.35 * Math.sin(time * 1.7 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.warm ? '#ffd9a0' : '#d9ecff';
      ctx.beginPath();
      ctx.arc(wrappedX, wrappedY, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawAsteroids(ctx, sector, camera, time) {
  for (const rock of sector.asteroids) {
    const pos = worldToScreen(camera, rock.x, rock.y);
    if (pos.x < -60 || pos.x > VIEW.width + 60 || pos.y < -60 || pos.y > VIEW.height + 60) continue;
    const angle = rock.angle + time * rock.spin;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);
    ctx.beginPath();
    const count = rock.vertices.length;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = rock.r * rock.vertices[i];
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(105, 96, 92, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 185, 165, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-rock.r * 0.25, -rock.r * 0.2, rock.r * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70, 64, 60, 0.8)';
    ctx.fill();
    ctx.restore();
  }
}

export function drawGasGiant(ctx, x, y, radius, time) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.4, x, y, radius * 1.7);
  glow.addColorStop(0, 'rgba(255, 190, 120, 0.28)');
  glow.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.85, radius * 0.42, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 215, 160, 0.75)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.62, radius * 0.34, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  const body = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.4, radius * 0.1, x, y, radius);
  body.addColorStop(0, '#ffe3b3');
  body.addColorStop(0.45, '#e8a86a');
  body.addColorStop(0.8, '#9a5f8f');
  body.addColorStop(1, '#4a3566');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  const bands = ['rgba(255,240,210,0.35)', 'rgba(190,110,90,0.35)', 'rgba(255,220,170,0.3)', 'rgba(140,90,150,0.35)', 'rgba(255,235,200,0.28)'];
  for (let i = 0; i < bands.length; i++) {
    ctx.fillStyle = bands[i];
    const bandY = y - radius + (i + 0.5) * (radius * 2 / bands.length) + Math.sin(time * 0.3 + i) * 2;
    ctx.fillRect(x - radius, bandY - radius * 0.14, radius * 2, radius * 0.28);
  }
  ctx.beginPath();
  ctx.ellipse(x + radius * 0.3, y + radius * 0.18, radius * 0.3, radius * 0.16, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 120, 80, 0.55)';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.85, radius * 0.42, 0, 0.15, Math.PI - 0.15);
  ctx.strokeStyle = 'rgba(255, 226, 175, 0.9)';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
}

export function drawIceMoon(ctx, x, y, radius, time) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.5, x, y, radius * 1.9);
  glow.addColorStop(0, 'rgba(120, 230, 255, 0.35)');
  glow.addColorStop(1, 'rgba(120,230,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 1.9, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.1, x, y, radius);
  body.addColorStop(0, '#f4feff');
  body.addColorStop(0.55, '#bfe9f7');
  body.addColorStop(1, '#5d93b8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(40, 130, 180, 0.75)';
  ctx.lineWidth = 2;
  const cracks = [[-0.5, -0.2, 0.1, 0.15, 0.45, 0.05], [-0.2, 0.45, 0.2, 0.25, 0.55, 0.4], [0.05, -0.55, 0.25, -0.1, 0.6, -0.25]];
  for (const line of cracks) {
    ctx.beginPath();
    ctx.moveTo(x + line[0] * radius, y + line[1] * radius);
    ctx.lineTo(x + line[2] * radius, y + line[3] * radius);
    ctx.lineTo(x + line[4] * radius, y + line[5] * radius);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.15, y + radius * 0.3, radius * 0.5, radius * 0.22, 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(60, 190, 230, 0.4)';
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(220, 250, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawVerdantWorld(ctx, x, y, radius, time) {
  const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.35, radius * 0.1, x, y, radius);
  body.addColorStop(0, '#c8ffd8');
  body.addColorStop(0.5, '#4fbf7a');
  body.addColorStop(1, '#175f7a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(30, 110, 200, 0.55)';
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.3, y + radius * 0.25, radius * 0.55, radius * 0.35, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + radius * 0.4, y - radius * 0.3, radius * 0.4, radius * 0.28, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = x + Math.sin(time * 0.15 + i * 1.7) * radius * 0.4 + (i - 1.5) * radius * 0.3;
    const cy = y + (i % 2 === 0 ? -radius * 0.3 : radius * 0.2);
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 0.34, radius * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawLavaWorld(ctx, x, y, radius, time) {
  const glow = ctx.createRadialGradient(x, y, radius * 0.5, x, y, radius * 2.1);
  glow.addColorStop(0, 'rgba(255, 110, 40, 0.4)');
  glow.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
  body.addColorStop(0, '#6b4a3a');
  body.addColorStop(0.6, '#33242a');
  body.addColorStop(1, '#120d14');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#ff7a2e';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ff8c42';
  ctx.shadowBlur = 8;
  const veins = [[-0.6, -0.1, -0.1, 0.2, 0.4, 0.1], [-0.3, 0.5, 0.1, 0.2, 0.5, 0.45], [0.1, -0.6, 0.25, -0.1, 0.6, -0.3], [-0.55, -0.45, -0.15, -0.25, 0.2, -0.4]];
  for (const line of veins) {
    ctx.beginPath();
    ctx.moveTo(x + line[0] * radius, y + line[1] * radius);
    ctx.lineTo(x + line[2] * radius, y + line[3] * radius);
    ctx.lineTo(x + line[4] * radius, y + line[5] * radius);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlanet(ctx, site, x, y, time) {
  if (site.kind === 'gas') drawGasGiant(ctx, x, y, site.radius, time);
  else if (site.kind === 'ice') drawIceMoon(ctx, x, y, site.radius, time);
  else if (site.kind === 'verdant') drawVerdantWorld(ctx, x, y, site.radius, time);
  else if (site.kind === 'lava') drawLavaWorld(ctx, x, y, site.radius, time);
  else if (site.kind === 'comet') drawComet(ctx, x, y, site.radius, time);
  else if (site.kind === 'engine') drawQuietEngine(ctx, x, y, site.radius, time);
  else drawStation(ctx, site, x, y, time);
}

export function drawComet(ctx, x, y, radius, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.7);
  const tail = ctx.createLinearGradient(0, 0, -radius * 6, 0);
  tail.addColorStop(0, 'rgba(190, 250, 255, 0.75)');
  tail.addColorStop(1, 'rgba(140,220,255,0)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.5);
  ctx.lineTo(-radius * 6, -radius * 0.18);
  ctx.lineTo(-radius * 6, radius * 0.5);
  ctx.lineTo(0, radius * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const core = ctx.createRadialGradient(x - 6, y - 6, 2, x, y, radius);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, '#b8f4ff');
  core.addColorStop(1, '#4a9ec9');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawQuietEngine(ctx, x, y, radius, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 1.2);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(160, 150, 200, 0.95)';
  ctx.lineWidth = 12;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.68, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120, 110, 170, 0.8)';
  ctx.lineWidth = 6;
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * radius * 0.68, y + Math.sin(a) * radius * 0.68);
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
    ctx.strokeStyle = 'rgba(150,140,190,0.9)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.3, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(190, 230, 255, ' + (0.35 + pulse * 0.4) + ')';
  ctx.fill();
}

export function drawStation(ctx, site, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  if (site.kind === 'derelict') ctx.rotate(0.5);
  if (site.kind === 'home') {
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.strokeStyle = '#9fd8e8';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, site.radius * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = '#d7eef7';
    ctx.fill();
    ctx.strokeStyle = '#5a7f95';
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * site.radius * 0.45, Math.sin(a) * site.radius * 0.45);
      ctx.lineTo(Math.cos(a) * site.radius, Math.sin(a) * site.radius);
      ctx.strokeStyle = '#8fb8c9';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.fillStyle = '#2e6ea8';
    ctx.fillRect(-site.radius - 44, -10, 42, 20);
    ctx.fillRect(site.radius + 2, -10, 42, 20);
    ctx.strokeStyle = '#bfe6ff';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-site.radius - 44, -10, 42, 20);
    ctx.strokeRect(site.radius + 2, -10, 42, 20);
    const blink = Math.sin(time * 4) > 0 ? '#5df2a6' : '#1d7a52';
    ctx.fillStyle = blink;
    ctx.beginPath();
    ctx.arc(0, -site.radius, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, site.radius, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'derelict') {
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0.4, Math.PI * 1.7);
    ctx.strokeStyle = '#7a7f8c';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#5c606e';
    ctx.fillRect(-22, -16, 44, 32);
    ctx.strokeStyle = '#9aa0b0';
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, -16, 44, 32);
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(22, 8);
    ctx.strokeStyle = '#3c404c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,155,170,0.9)';
    ctx.fillRect(30, 22, 12, 7);
    ctx.fillRect(-48, -30, 9, 6);
    ctx.fillRect(12, -44, 7, 5);
    const flicker = Math.sin(time * 7) > 0.6 ? '#ffb347' : '#4a3a28';
    ctx.fillStyle = flicker;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (site.kind === 'relay') {
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(-10, 34);
    ctx.lineTo(-4, -30);
    ctx.lineTo(4, -30);
    ctx.lineTo(10, 34);
    ctx.closePath();
    ctx.fillStyle = '#a8c6d8';
    ctx.fill();
    ctx.strokeStyle = '#5a7f95';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16, -8);
    ctx.lineTo(16, -8);
    ctx.moveTo(-12, 10);
    ctx.lineTo(12, 10);
    ctx.strokeStyle = '#7fa8bd';
    ctx.stroke();
    const blink = Math.sin(time * 3.2) > 0 ? '#ff5a6e' : '#6e2430';
    ctx.fillStyle = blink;
    ctx.beginPath();
    ctx.arc(0, -36, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -36, 14 + 4 * Math.sin(time * 3.2), 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,90,110,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSiteLabel(ctx, site, x, y, mission) {
  const hiddenUnrevealed = site.hidden && !mission.chartRevealed;
  if (hiddenUnrevealed) return;
  const label = site.charted ? site.short + ' ✓' : site.short;
  ctx.font = FONT.label;
  ctx.textAlign = 'center';
  const width = ctx.measureText(label).width + 14;
  const lx = x;
  const ly = y + site.radius + 22;
  ctx.fillStyle = 'rgba(5, 10, 24, 0.78)';
  ctx.beginPath();
  ctx.roundRect(lx - width / 2, ly - 12, width, 19, 6);
  ctx.fill();
  ctx.strokeStyle = site.charted ? 'rgba(55,224,200,0.7)' : 'rgba(255,179,71,0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = site.charted ? '#8ff5e2' : '#ffd9a0';
  ctx.fillText(label, lx, ly + 2);
  ctx.textAlign = 'left';
}

export function drawScanRing(ctx, site, x, y, progress, time) {
  const ringR = site.radius + 22;
  ctx.beginPath();
  ctx.arc(x, y, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(120, 220, 255, 0.3)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, ringR, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, ringR + 7, time * 2, time * 2 + 1.2);
  ctx.strokeStyle = 'rgba(180, 245, 255, 0.8)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = FONT.hudSmall;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c9f7ff';
  ctx.fillText('SCANNING ' + Math.round(progress * 100) + '%', x, y - ringR - 12);
  ctx.textAlign = 'left';
}

export function drawWaypointLine(ctx, ship, camera, target) {
  if (!target) return;
  const from = worldToScreen(camera, ship.x, ship.y);
  const to = worldToScreen(camera, target.x, target.y);
  ctx.save();
  ctx.setLineDash([8, 7]);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.95)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(to.x, to.y, 12, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export function drawParticles(ctx, particles, camera) {
  for (const particle of particles) {
    const pos = worldToScreen(camera, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawShipTrail(ctx, ship, camera) {
  for (const point of ship.trail) {
    const pos = worldToScreen(camera, point.x, point.y);
    ctx.globalAlpha = Math.max(0, point.life * 0.35);
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 3.2 * point.life + 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawShip(ctx, ship, camera, time) {
  const pos = worldToScreen(camera, ship.x, ship.y);
  const shakeX = ship.shake > 0 ? Math.sin(time * 55) * ship.shake * 1.6 : 0;
  const shakeY = ship.shake > 0 ? Math.cos(time * 48) * ship.shake * 1.6 : 0;
  ctx.save();
  ctx.translate(pos.x + shakeX, pos.y + shakeY);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = ship.boosting ? 30 : 20;
    const flicker = 1 + Math.sin(time * 40) * 0.18;
    const grad = ctx.createLinearGradient(-14, 0, -14 - flame * flicker, 0);
    grad.addColorStop(0, '#fff3c4');
    grad.addColorStop(0.4, '#ffb347');
    grad.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flame * flicker, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(6, -6);
  ctx.lineTo(-8, -19);
  ctx.lineTo(-14, -12);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-15, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-14, 12);
  ctx.lineTo(-8, 19);
  ctx.lineTo(6, 6);
  ctx.closePath();
  const hull = ctx.createLinearGradient(24, 0, -15, 0);
  hull.addColorStop(0, '#f2f8ff');
  hull.addColorStop(0.5, '#b9d4e8');
  hull.addColorStop(1, '#6f93ad');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = '#dff2ff';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(4, -5);
  ctx.lineTo(-10, -16);
  ctx.lineTo(-12, -8);
  ctx.closePath();
  ctx.fillStyle = '#37b8d8';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 5);
  ctx.lineTo(-10, 16);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  ctx.fillStyle = '#37b8d8';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(10, 0, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#aef2ff';
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(-13, -4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-13, 4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, state) {
  const { sector, ship, mission, time, particles } = state;
  const camera = state.camera;
  drawSpace(ctx, sector, camera, time);
  const waypoint = mission.waypointId ? sector.sites.find((s) => s.id === mission.waypointId) : null;
  if (waypoint) drawWaypointLine(ctx, ship, camera, waypoint);
  for (const site of sector.sites) {
    if (site.hidden && !mission.chartRevealed) continue;
    const pos = worldToScreen(camera, site.x, site.y);
    if (pos.x < -260 || pos.x > VIEW.width + 260 || pos.y < -260 || pos.y > VIEW.height + 260) continue;
    drawPlanet(ctx, site, pos.x, pos.y, time);
    if (site.charted) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, site.radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(55, 224, 200, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    drawSiteLabel(ctx, site, pos.x, pos.y, mission);
  }
  drawAsteroids(ctx, sector, camera, time);
  drawShipTrail(ctx, ship, camera);
  drawParticles(ctx, particles, camera);
  if (mission.scan.active && mission.scan.siteId) {
    const site = sector.sites.find((s) => s.id === mission.scan.siteId);
    if (site) {
      const sitePos = worldToScreen(camera, site.x, site.y);
      const shipPos = worldToScreen(camera, ship.x, ship.y);
      ctx.save();
      ctx.strokeStyle = 'rgba(140, 240, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shipPos.x, shipPos.y);
      ctx.lineTo(sitePos.x, sitePos.y);
      ctx.stroke();
      ctx.restore();
      drawScanRing(ctx, site, sitePos.x, sitePos.y, mission.scan.progress, time);
    }
  }
  drawShip(ctx, ship, camera, time);
}
