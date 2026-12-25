// Every character is drawn in code: body colour + ears/horns/spikes + marking + eyes + hat.

function mix(hex, t, to = 255) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (to - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function poly(ctx, pts) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawSprite(ctx, def, x, y, r, face = { x: 1, y: 0 }) {
  const { ears, mark, hat, eyes } = def.look;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(0,0,0,.55)";

  // ears / horns / spikes sit behind the body
  ctx.fillStyle = ears === 3 ? "#ece6d6" : def.color;
  if (ears === 1) for (const s of [-1, 1]) poly(ctx, [[x + s * r * 0.85, y - r * 0.35], [x + s * r * 0.7, y - r * 1.3], [x + s * r * 0.1, y - r * 0.95]]);
  if (ears === 2) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.7, y - r * 0.75, r * 0.33, 0, 7); ctx.fill(); ctx.stroke(); }
  if (ears === 3) for (const s of [-1, 1]) poly(ctx, [[x + s * r * 0.45, y - r * 0.8], [x + s * r * 1.0, y - r * 1.45], [x + s * r * 0.95, y - r * 0.5]]);
  if (ears === 4) for (let k = 0; k < 5; k++) {
    const a = ((-150 + k * 30) * Math.PI) / 180, b = 0.2;
    poly(ctx, [[x + Math.cos(a - b) * r, y + Math.sin(a - b) * r], [x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4], [x + Math.cos(a + b) * r, y + Math.sin(a + b) * r]]);
  }

  // body
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, mix(def.color, 0.4));
  g.addColorStop(1, def.color);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();

  // markings, clipped to the body
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  ctx.fillStyle = "rgba(0,0,0,.28)";
  if (mark === 1) for (const k of [-1, 0, 1]) ctx.fillRect(x - r, y + k * r * 0.5 + r * 0.25, r * 2, r * 0.15);
  if (mark === 2) for (const [dx, dy, s] of [[-0.5, 0.3, 0.2], [0.45, 0.5, 0.15], [0.1, -0.6, 0.13]]) { ctx.beginPath(); ctx.arc(x + dx * r, y + dy * r, s * r, 0, 7); ctx.fill(); }
  if (mark === 3) { ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(x - r, y - r * 0.4, r * 2, r * 0.5); }
  if (mark === 4) { ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.moveTo(x + r * 0.2, y - r * 0.8); ctx.lineTo(x + r * 0.6, y + r * 0.4); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();

  // eyes look toward the facing direction
  const px = face.x * r * 0.09, py = face.y * r * 0.09;
  const eye = (ex, ey, er) => {
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 7); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(ex + px * (er / (r * 0.24)), ey + py * (er / (r * 0.24)), er * 0.5, 0, 7); ctx.fill();
  };
  if (eyes === 2) eye(x, y - r * 0.1, r * 0.38);
  else {
    eye(x - r * 0.34, y - r * 0.12, r * 0.24);
    eye(x + r * 0.34, y - r * 0.12, r * 0.24);
    ctx.strokeStyle = "#111"; ctx.lineWidth = 2;
    ctx.beginPath();
    if (eyes === 1) { // angry brows
      ctx.moveTo(x - r * 0.6, y - r * 0.5); ctx.lineTo(x - r * 0.1, y - r * 0.3);
      ctx.moveTo(x + r * 0.6, y - r * 0.5); ctx.lineTo(x + r * 0.1, y - r * 0.3);
    } else { // little smile
      ctx.arc(x, y + r * 0.2, r * 0.3, 0.2, Math.PI - 0.2);
    }
    ctx.stroke();
  }

  // hats
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(0,0,0,.55)";
  if (hat === 1) { ctx.fillStyle = "#2c3e50"; ctx.beginPath(); ctx.arc(x, y - r * 0.5, r * 0.75, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillRect(x - r * 0.9, y - r * 0.55, r * 1.8, r * 0.13); }
  if (hat === 2) { ctx.fillStyle = "#f1c40f"; poly(ctx, [[x - r * 0.6, y - r * 0.75], [x - r * 0.6, y - r * 1.35], [x - r * 0.3, y - r * 1.05], [x, y - r * 1.4], [x + r * 0.3, y - r * 1.05], [x + r * 0.6, y - r * 1.35], [x + r * 0.6, y - r * 0.75]]); }
  if (hat === 3) { ctx.fillStyle = "#5b3fa6"; poly(ctx, [[x - r * 0.8, y - r * 0.6], [x + r * 0.8, y - r * 0.6], [x + r * 0.1, y - r * 1.95]]); ctx.fillStyle = "#f1c40f"; ctx.fillRect(x - r * 0.65, y - r * 0.75, r * 1.3, r * 0.15); }
  if (hat === 4) { ctx.fillStyle = "#95a5a6"; ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 1.02, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#34495e"; ctx.fillRect(x - r * 0.7, y - r * 0.32, r * 1.4, r * 0.14); }
  ctx.restore();
}

// A small icon of the held weapon, drawn just outside the body in the facing direction.
function drawGlyph(ctx, kind, x, y, r, face, color = "#ddd") {
  ctx.save();
  ctx.translate(x + face.x * (r + 3), y + face.y * (r + 3));
  ctx.rotate(Math.atan2(face.y, face.x));
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 3;
  const line = (len, w = 3) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke(); };
  if (kind === "blade") { line(18, 4); ctx.fillStyle = "#8b5a2b"; ctx.fillRect(-3, -5, 4, 10); }
  else if (kind === "spear") { line(30, 2); ctx.beginPath(); ctx.moveTo(30, -4); ctx.lineTo(38, 0); ctx.lineTo(30, 4); ctx.fill(); }
  else if (kind === "pulse") { ctx.beginPath(); ctx.arc(4, 0, 6, 0, 7); ctx.stroke(); }
  else if (kind === "gun") ctx.fillRect(0, -3, 16, 6);
  else if (kind === "shotgun") { ctx.fillRect(0, -5, 18, 4); ctx.fillRect(0, 1, 18, 4); }
  else if (kind === "bow") { ctx.beginPath(); ctx.arc(2, 0, 11, -1.2, 1.2); ctx.stroke(); }
  else if (kind === "orb") { ctx.beginPath(); ctx.arc(8, 0, 6, 0, 7); ctx.fill(); }
  else if (kind === "boom") { ctx.beginPath(); ctx.arc(6, 0, 8, -2.2, 2.2); ctx.stroke(); }
  else if (kind === "bomb") { ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(8, 0, 7, 0, 7); ctx.fill(); ctx.fillStyle = "#f66"; ctx.fillRect(13, -2, 5, 4); }
  else if (kind === "laser") { ctx.fillStyle = "#222"; ctx.fillRect(0, -4, 14, 8); ctx.fillStyle = "#7df9ff"; ctx.fillRect(12, -2, 6, 4); }
  ctx.restore();
}
