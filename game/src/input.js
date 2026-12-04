// Keyboard and mouse input for Kestrel Drift.
// readThrustVector turns held keys (or a held mouse) into one thrust order.

import { VIEW } from './config.js';
import { worldToScreen } from './render.js';

export function createInputState() {
  return {
    keys: new Set(),
    mouseDown: false,
    mouseX: VIEW.width / 2,
    mouseY: VIEW.height / 2,
    clicked: null,
    launchClicked: false,
  };
}

export function bindKeys(input, handlers) {
  window.addEventListener('keydown', (event) => {
    const code = event.code;
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault();
    input.keys.add(code);
    if (event.repeat) return;
    if (code === 'KeyC' || code === 'Tab') { event.preventDefault(); handlers.toggleChart(); }
    if (code === 'KeyP' || code === 'Escape') handlers.togglePause();
    if (code === 'KeyM') handlers.toggleMute();
    if (code === 'KeyR') handlers.restart();
    if (code === 'Enter') handlers.confirm();
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
}

export function bindMouse(canvas, input, handlers) {
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(canvas, event);
    input.mouseDown = true;
    input.mouseX = point.x;
    input.mouseY = point.y;
    handlers.press(point);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(canvas, event);
    input.mouseX = point.x;
    input.mouseY = point.y;
  });
}

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = VIEW.width / rect.width;
  const scaleY = VIEW.height / rect.height;
  return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
}

export function readThrustVector(input, ship, camera) {
  const keys = input.keys;
  let turn = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) turn -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) turn += 1;
  const thrustKey = keys.has('KeyW') || keys.has('ArrowUp');
  const brake = keys.has('KeyS') || keys.has('ArrowDown');
  const boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const scanHeld = keys.has('KeyE') || keys.has('Space');
  let thrust = thrustKey;
  let dirX = Math.cos(ship.angle);
  let dirY = Math.sin(ship.angle);
  if (input.mouseDown) {
    const shipScreen = worldToScreen(camera, ship.x, ship.y);
    const dx = input.mouseX - shipScreen.x;
    const dy = input.mouseY - shipScreen.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > 14) {
      thrust = true;
      dirX = dx / dist;
      dirY = dy / dist;
      const want = Math.atan2(dy, dx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      turn = Math.max(-1, Math.min(1, diff * 3));
    }
  }
  return { turn, thrust, brake, boost, scanHeld, dirX, dirY };
}

export function pickWaypoint(point, sector, camera, mission) {
  let best = null;
  let bestDist = 52;
  for (const site of sector.sites) {
    if (site.hidden && !mission.chartRevealed) continue;
    const pos = worldToScreen(camera, site.x, site.y);
    const dx = point.x - pos.x;
    const dy = point.y - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best;
}

export function pickChartSite(point, sector, mission) {
  const box = { x: 48, y: 116, width: 520, height: 300 };
  if (point.x < box.x || point.x > box.x + box.width || point.y < box.y || point.y > box.y + box.height) return null;
  let best = null;
  let bestDist = 30;
  for (const site of sector.sites) {
    if (site.hidden && !mission.chartRevealed) continue;
    const cx = box.x + (site.x / 4800) * box.width;
    const cy = box.y + (site.y / 3600) * box.height;
    const dx = point.x - cx;
    const dy = point.y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best;
}

export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}
