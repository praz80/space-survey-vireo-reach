// planets.js — one job: draw planets, the star, the belt, anomalies and
// the station so each reads as a place in a single frame.

import { CONFIG } from './config.js';

function shadeColor(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

export function drawStar(ctx, star, time) {
  const pulse = 1 + Math.sin(time * 0.8) * 0.02;
  const glow = ctx.createRadialGradient(star.x, star.y, star.radius * 0.2, star.x, star.y, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 60, 0.18)');
  glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * 3.2, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(star.x - 20, star.y - 20, 10, star.x, star.y, star.radius * pulse);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.6, '#ffd166');
  body.addColorStop(1, '#ff8c2e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,246,216,0.9)';
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VIREO', star.x, star.y + star.radius + 26);
}

export function drawOrbitRings(ctx, planets) {
  ctx.save();
  ctx.strokeStyle = 'rgba(160, 190, 255, 0.13)';
  ctx.lineWidth = 1;
  for (const p of planets) {
    ctx.beginPath();
    ctx.arc(0, 0, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawPlanet(ctx, planet, pos, time) {
  const { radius: r, color } = planet;
  // Atmosphere halo.
  const halo = ctx.createRadialGradient(pos.x, pos.y, r * 0.7, pos.x, pos.y, r * 1.7);
  halo.addColorStop(0, shadeColor(color, 1.1).replace('rgb', 'rgba').replace(')', ', 0.28)'));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Body: light from the star (top-left of the system) with a dark limb.
  const body = ctx.createRadialGradient(pos.x - r * 0.4, pos.y - r * 0.4, r * 0.1, pos.x, pos.y, r);
  body.addColorStop(0, shadeColor(color, 1.25));
  body.addColorStop(0.55, color);
  body.addColorStop(1, shadeColor(color, 0.45));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Seeded surface marks.
  for (const m of planet.marks) {
    const mx = pos.x + Math.cos(m.a) * r * m.d;
    const my = pos.y + Math.sin(m.a) * r * m.d;
    ctx.fillStyle = m.shade === 'dark' ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(mx, my, r * m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Rings for the ringed giant.
  if (planet.kind === 'ringed giant') {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 205, 150, 0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 240, 200, 0.4)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Name label, and a check mark once surveyed.
  ctx.fillStyle = planet.scanned ? '#8fe3a0' : '#dfe8ff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(planet.scanned ? `✓ ${planet.name}` : planet.name, pos.x, pos.y - r - 12);
  if (!planet.scanned) {
    ctx.fillStyle = 'rgba(223, 232, 255, 0.55)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`${planet.value} data`, pos.x, pos.y + r + 20);
  }
}

export function drawBelt(ctx, belt, time) {
  ctx.save();
  for (const rock of belt) {
    const a = rock.angle + time * 0.004 * (rock.spin >= 0 ? 1 : -1);
    const x = Math.cos(a) * rock.orbit;
    const y = Math.sin(a) * rock.orbit;
    ctx.fillStyle = rock.shade > 0.5 ? '#8a7f74' : '#6e655c';
    ctx.beginPath();
    ctx.arc(x, y, rock.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAnomaly(ctx, anomaly, time) {
  const pulse = 0.6 + Math.sin(time * 2.2 + anomaly.x) * 0.4;
  ctx.save();
  ctx.strokeStyle = anomaly.scanned ? 'rgba(143, 227, 160, 0.7)' : `rgba(255, 214, 110, ${0.35 + pulse * 0.4})`;
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(anomaly.x, anomaly.y, anomaly.radius + 14 + pulse * 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = anomaly.scanned ? '#8fe3a0' : '#ffd66e';
  ctx.beginPath();
  ctx.arc(anomaly.x, anomaly.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Signal glyph: a small diamond for the anomaly.
  ctx.strokeStyle = anomaly.scanned ? '#8fe3a0' : '#ffd66e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(anomaly.x, anomaly.y - 10);
  ctx.lineTo(anomaly.x + 8, anomaly.y);
  ctx.lineTo(anomaly.x, anomaly.y + 10);
  ctx.lineTo(anomaly.x - 8, anomaly.y);
  ctx.closePath();
  ctx.stroke();
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = anomaly.scanned ? '#8fe3a0' : '#ffd66e';
  ctx.fillText(anomaly.scanned ? `✓ ${anomaly.name}` : `? ${anomaly.name}`, anomaly.x, anomaly.y - anomaly.radius - 24);
  ctx.restore();
}

export function drawStation(ctx, station, time) {
  const blink = Math.sin(time * 3) > 0;
  ctx.save();
  // Docking ring.
  ctx.strokeStyle = '#7fb2ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 178, 255, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(station.x, station.y, station.radius + 12, 0, Math.PI * 2);
  ctx.stroke();
  // Hub and spokes.
  ctx.fillStyle = '#a9c6ee';
  ctx.beginPath();
  ctx.arc(station.x, station.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a9c6ee';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + time * 0.15;
    ctx.beginPath();
    ctx.moveTo(station.x + Math.cos(a) * 12, station.y + Math.sin(a) * 12);
    ctx.lineTo(station.x + Math.cos(a) * station.radius, station.y + Math.sin(a) * station.radius);
    ctx.stroke();
  }
  if (blink) {
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(station.x, station.y - station.radius - 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PORT MERIDIAN · refuel', station.x, station.y - station.radius - 20);
  ctx.restore();
}

export { CONFIG };
