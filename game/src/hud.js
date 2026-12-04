// Heads-up display for Kestrel Drift: resource bar, survey log, chart.
// drawHud is the top strip; the right panel carries log and minimap.

import { PALETTE, VIEW, WORLD, FONT, formatSolClock, formatScore, clampNumber } from './config.js';
import { liveScore, routeFuelEstimate, fuelRangeRadius } from './mission.js';
import { shipSpeed } from './physics.js';

export const PANEL = { x: VIEW.width - 212, y: 52, width: 204, height: 420 };

export function drawPanelBox(ctx, x, y, width, height) {
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawMeter(ctx, x, y, width, fraction, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, 10, 5);
  ctx.fill();
  ctx.fillStyle = color;
  const filled = clampNumber(fraction, 0, 1) * width;
  if (filled > 2) {
    ctx.beginPath();
    ctx.roundRect(x, y, filled, 10, 5);
    ctx.fill();
  }
}

export function drawHud(ctx, state) {
  const { mission, ship, sector, time } = state;
  ctx.fillStyle = 'rgba(5, 10, 24, 0.9)';
  ctx.fillRect(0, 0, VIEW.width, 46);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 46);
  ctx.lineTo(VIEW.width, 46);
  ctx.stroke();
  ctx.font = FONT.hud;
  ctx.textAlign = 'left';
  const lowFuel = mission.fuel < 20 && mission.phase === 'flying';
  const fuelColor = lowFuel && Math.sin(time * 8) > 0 ? PALETTE.danger : PALETTE.amber;
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('FUEL', 12, 20);
  drawMeter(ctx, 62, 11, 92, mission.fuel / 100, fuelColor);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.floor(mission.fuel)), 160, 20);
  ctx.fillStyle = '#b9f4d8';
  ctx.fillText('HULL', 200, 20);
  drawMeter(ctx, 248, 11, 64, mission.hull / 100, PALETTE.good);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.round(mission.hull)), 318, 20);
  ctx.fillStyle = '#aef2ff';
  ctx.fillText('DATA', 356, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(mission.data), 404, 20);
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('SOL', 444, 20);
  ctx.fillStyle = mission.solLeft < 45 ? PALETTE.danger : '#ffffff';
  ctx.fillText(formatSolClock(mission.solLeft), 482, 20);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('SCORE', 544, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(formatScore(liveScore(mission)), 606, 20);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('SITES ' + mission.chartedCount + '/9 · SPEED ' + Math.round(shipSpeed(ship)), 12, 39);
  const waypoint = mission.waypointId ? sector.sites.find((s) => s.id === mission.waypointId) : null;
  if (waypoint) {
    const cost = routeFuelEstimate(ship, waypoint);
    ctx.fillStyle = '#ffd76a';
    ctx.fillText('→ ' + waypoint.name.toUpperCase() + ' ≈' + cost + ' FUEL', 250, 39);
  }
  if (lowFuel) {
    ctx.fillStyle = Math.sin(time * 8) > 0 ? PALETTE.danger : '#ffffff';
    ctx.font = FONT.hud;
    ctx.fillText('LOW FUEL', 650, 39);
  }
  if (mission.scan.active) {
    ctx.fillStyle = '#8ff5e2';
    ctx.font = FONT.hudSmall;
    ctx.fillText('SCAN ' + Math.round(mission.scan.progress * 100) + '%', 480, 39);
  }
  ctx.textAlign = 'left';
}

export function drawSurveyLog(ctx, mission, x, y, width) {
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aef2ff';
  ctx.fillText('SURVEY LOG', x, y);
  ctx.strokeStyle = 'rgba(90,180,210,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y + 5);
  ctx.lineTo(x + width, y + 5);
  ctx.stroke();
  const entries = mission.log.slice(-5);
  let lineY = y + 24;
  for (const entry of entries) {
    const isFresh = entry.fresh > 0.3;
    if (isFresh) {
      ctx.fillStyle = 'rgba(55, 224, 200, 0.16)';
      ctx.beginPath();
      ctx.roundRect(x - 4, lineY - 11, width + 8, 34, 5);
      ctx.fill();
    }
    ctx.font = FONT.log;
    ctx.fillStyle = entry.kind === 'warn' ? '#ffb3ba' : entry.kind === 'find' ? '#8ff5e2' : '#d7e6f5';
    const usedLines = wrapLogText(ctx, entry.text, x, lineY, width - 52, 13);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(entry.at, x + width, lineY);
    ctx.textAlign = 'left';
    lineY += usedLines * 13 + 14;
  }
  if (entries.length === 0) {
    ctx.font = FONT.log;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('No discoveries yet.', x, lineY);
  }
}

export function wrapLogText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  const shown = lines.slice(0, 3);
  for (let i = 0; i < shown.length; i++) {
    ctx.fillText(shown[i], x, y + i * lineHeight);
  }
  return Math.max(1, shown.length);
}

export function chartScale(box) {
  return { sx: box.width / WORLD.width, sy: box.height / WORLD.height };
}

export function drawSectorChart(ctx, state, box, detailed) {
  const { sector, ship, mission } = state;
  const scale = chartScale(box);
  const toX = (wx) => box.x + wx * scale.sx;
  const toY = (wy) => box.y + wy * scale.sy;
  ctx.fillStyle = 'rgba(6, 12, 28, 0.95)';
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(40, 90, 140, 0.12)';
  ctx.fillRect(box.x, box.y, box.width, box.height);
  const range = fuelRangeRadius(mission.fuel);
  ctx.beginPath();
  ctx.ellipse(toX(ship.x), toY(ship.y), range * scale.sx, range * scale.sy, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,215,106,0.06)';
  ctx.fill();
  const waypoint = mission.waypointId ? sector.sites.find((s) => s.id === mission.waypointId) : null;
  if (waypoint) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toX(ship.x), toY(ship.y));
    ctx.lineTo(toX(waypoint.x), toY(waypoint.y));
    ctx.stroke();
    ctx.restore();
  }
  for (const site of sector.sites) {
    if (site.hidden && !mission.chartRevealed) continue;
    const cx = toX(site.x);
    const cy = toY(site.y);
    ctx.beginPath();
    ctx.arc(cx, cy, detailed ? 7 : 5, 0, Math.PI * 2);
    if (site.kind === 'home') ctx.fillStyle = '#ffffff';
    else if (site.charted) ctx.fillStyle = PALETTE.teal;
    else ctx.fillStyle = PALETTE.amber;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
    if (detailed) {
      ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = site.charted ? '#8ff5e2' : '#ffd9a0';
      const mark = site.charted ? ' ✓' : site.kind === 'home' ? ' ⌂' : ' ?';
      const label = site.short + mark;
      const labelWidth = ctx.measureText(label).width;
      if (cx + 10 + labelWidth > box.x + box.width - 4) {
        ctx.fillText(label, cx - 10 - labelWidth, cy + 4);
      } else {
        ctx.fillText(label, cx + 10, cy + 4);
      }
    }
  }
  ctx.save();
  ctx.translate(toX(ship.x), toY(ship.y));
  ctx.rotate(ship.angle);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawSidePanel(ctx, state) {
  const { mission } = state;
  drawPanelBox(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  drawSurveyLog(ctx, mission, PANEL.x + 12, PANEL.y + 22, PANEL.width - 24);
  const chartBox = { x: PANEL.x + 12, y: PANEL.y + 232, width: PANEL.width - 24, height: 118 };
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aef2ff';
  ctx.fillText('SECTOR CHART', chartBox.x, chartBox.y - 8);
  drawSectorChart(ctx, state, chartBox, false);
  ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('C chart · click site waypoint', chartBox.x, chartBox.y + chartBox.height + 16);
  ctx.fillText('E scan · Shift boost · R restart', chartBox.x, chartBox.y + chartBox.height + 30);
}

export function drawDiscoveryBanner(ctx, mission) {
  if (!mission.banner) return;
  const fade = clampNumber(mission.banner.life / 0.6, 0, 1);
  ctx.save();
  ctx.globalAlpha = fade;
  const width = 430;
  const x = (VIEW.width - width) / 2 - 60;
  const y = 58;
  ctx.fillStyle = 'rgba(8, 30, 34, 0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, width, 52, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = FONT.banner;
  ctx.fillStyle = '#8ff5e2';
  ctx.fillText(mission.banner.title, x + width / 2, y + 22);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText(mission.banner.detail, x + width / 2, y + 41);
  ctx.restore();
  ctx.textAlign = 'left';
}

export function drawChartOverlay(ctx, state) {
  const { mission, ship, sector } = state;
  ctx.fillStyle = 'rgba(3, 6, 16, 0.82)';
  ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
  drawPanelBox(ctx, 28, 58, VIEW.width - 56, 392);
  ctx.textAlign = 'left';
  ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aef2ff';
  ctx.fillText('HOLLOW REACH — SECTOR CHART', 48, 88);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Gold ring = fuel range · teal = charted · amber ? = uncharted · click a site to set waypoint · C/Esc close', 48, 106);
  const box = { x: 48, y: 116, width: 520, height: 300 };
  drawSectorChart(ctx, state, box, true);
  const listX = 586;
  let listY = 132;
  ctx.font = '800 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#aef2ff';
  ctx.fillText('SITES', listX, listY);
  listY += 18;
  ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
  for (const site of sector.sites) {
    if (site.hidden && !mission.chartRevealed) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('??? — uncharted signal', listX, listY);
      listY += 17;
      continue;
    }
    const cost = routeFuelEstimate(ship, site);
    ctx.fillStyle = site.charted ? '#8ff5e2' : '#ffd9a0';
    const tag = site.kind === 'home' ? 'HOME' : site.charted ? '✓ ' + site.data + ' DATA' : '≈' + cost + ' FUEL';
    ctx.fillText(site.short + ' · ' + tag, listX, listY);
    listY += 17;
  }
  const waypoint = mission.waypointId ? sector.sites.find((s) => s.id === mission.waypointId) : null;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd76a';
  if (waypoint) {
    ctx.fillText(waypoint.name.toUpperCase() + ' ≈' + routeFuelEstimate(ship, waypoint) + ' FUEL', 48, 440);
  } else {
    ctx.fillText('No waypoint set — click a site.', 48, 440);
  }
}

export function drawResultsPanel(ctx, mission) {
  const result = mission.result;
  if (!result) return;
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
  const x = 118;
  const y = 96;
  const width = 380;
  const height = 290;
  drawPanelBox(ctx, x, y, width, height);
  ctx.textAlign = 'center';
  const titles = { banked: 'SURVEY BANKED', stranded: 'STRANDED — TOW DISPATCHED', sol: 'SOL ENDED' };
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = result.reason === 'banked' ? '#8ff5e2' : '#ffb3ba';
  ctx.fillText(titles[result.reason] || 'SURVEY COMPLETE', x + width / 2, y + 38);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Kestrel Anchorage survey report', x + width / 2, y + 58);
  ctx.textAlign = 'left';
  ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
  const rows = [
    ['SITES CHARTED', result.charted + '/9'],
    ['DATA CORES', String(result.data)],
    ['FUEL LEFT', String(result.fuelLeft)],
    ['HULL', String(result.hull)],
    ['SCORE', formatScore(result.score)],
  ];
  let rowY = y + 96;
  for (const row of rows) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(row[0], x + 36, rowY);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(row[1], x + width - 110, rowY);
    ctx.textAlign = 'left';
    rowY += 30;
  }
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('GRADE', x + width - 96, y + 104);
  ctx.font = '800 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(result.grade, x + width - 92, y + 158);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('S = 8+ sites · A = 6+ · B = 4+ · stranded caps at C', x + 36, rowY + 8);
  ctx.fillStyle = '#aef2ff';
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press R or Enter to fly again', x + 36, rowY + 34);
}

export function drawMenu(ctx, state) {
  const { time } = state;
  ctx.fillStyle = 'rgba(3, 6, 16, 0.45)';
  ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
  const x = 92;
  const y = 92;
  drawPanelBox(ctx, x, y, 440, 300);
  ctx.textAlign = 'center';
  ctx.font = FONT.title;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('KESTREL DRIFT', x + 220, y + 52);
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8ff5e2';
  ctx.fillText('Chart the Hollow Reach', x + 220, y + 76);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = '#d7e6f5';
  const lines = [
    'One tank of fuel. One sol clock. Nine sites.',
    'Scan planets and wrecks, learn what changes',
    'your next move, then bank it all at Anchorage.',
    '',
    'WASD / arrows fly · Shift boost · E scan',
    'C chart · click site = waypoint · hold mouse = thrust',
    'P pause · M mute · R restart',
  ];
  let lineY = y + 108;
  for (const line of lines) {
    ctx.fillText(line, x + 220, lineY);
    lineY += 19;
  }
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#1b8f82';
  ctx.beginPath();
  ctx.roundRect(x + 120, y + 238, 200, 40, 10);
  ctx.fill();
  ctx.strokeStyle = '#8ff5e2';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LAUNCH SURVEY', x + 220, y + 264);
  ctx.restore();
  ctx.textAlign = 'left';
  return { x: x + 120, y: y + 238, width: 200, height: 40 };
}

export function drawPauseNote(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 16, 0.55)';
  ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
  ctx.textAlign = 'center';
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', VIEW.width / 2 - 60, 250);
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P or Esc to resume', VIEW.width / 2 - 60, 274);
  ctx.textAlign = 'left';
}
