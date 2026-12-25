const $ = (s) => document.querySelector(s);
const canvas = $("#canvas");
const ctx = canvas.getContext("2d");

let picks = [Math.floor(Math.random() * CHARS.length), Math.floor(Math.random() * CHARS.length)];
let active = 0; // which slot the next card click fills
let game = null;
let previousTime = null;

// ---------- character select ----------
function describe(def) {
  const w = def.w;
  const dmg = (w.n ? `${w.d}×${w.n}` : w.d) + " dmg";
  return `<b>${def.name}</b> · ${def.hp} HP · speed ${def.sp} · size ${def.r}<br>
    Weapon: ${w.k} (${dmg}, ${(1 / w.cd).toFixed(1)}/s)<br>
    Passive: ${PASSIVES[def.p]}<br>
    Ability: ${ABILITIES[def.a].name}, ${ABILITIES[def.a].desc}`;
}

function showInfo(id) { $("#info").innerHTML = describe(CHARS[id]); }

function renderSlots() {
  [0, 1].forEach((i) => {
    const def = CHARS[picks[i]], el = $(`#slot${i}`);
    el.classList.toggle("active", active === i);
    el.innerHTML = `<canvas width="64" height="64"></canvas><div><b>Player ${i + 1}</b><b>${def.name}</b><small>${def.w.k} · ${def.p} · ${def.a}</small></div>`;
    drawSprite(el.querySelector("canvas").getContext("2d"), def, 32, 40, 18);
  });
  document.querySelectorAll(".card").forEach((c, id) => {
    c.classList.toggle("p0", picks[0] === id);
    c.classList.toggle("p1", picks[1] === id);
  });
}

const grid = $("#grid");
CHARS.forEach((def) => {
  const b = document.createElement("button");
  b.className = "card";
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  drawSprite(c.getContext("2d"), def, 32, 40, 18);
  const label = document.createElement("span");
  label.textContent = def.name;
  b.append(c, label);
  b.onclick = () => { picks[active] = def.id; showInfo(def.id); active = 1 - active; renderSlots(); };
  b.onmouseenter = () => showInfo(def.id);
  grid.append(b);
});
[0, 1].forEach((i) => ($(`#slot${i}`).onclick = () => { active = i; showInfo(picks[i]); renderSlots(); }));
$("#random").onclick = () => {
  picks = picks.map(() => Math.floor(Math.random() * CHARS.length));
  renderSlots(); showInfo(picks[0]);
};

// ---------- starting / leaving a match ----------
function startGame() {
  $("#menu").hidden = true;
  $("#game").hidden = false;
  $("#over").hidden = true;
  game = new Game([CHARS[picks[0]], CHARS[picks[1]]], [$("#cpu0").checked, $("#cpu1").checked], (winner) => {
    $("#overText").textContent = `Player ${winner + 1} (${CHARS[picks[winner]].name}) wins the match!`;
    $("#over").hidden = false;
  });
  previousTime = null;
}
function toMenu() {
  game = null;
  $("#game").hidden = true;
  $("#menu").hidden = false;
}
$("#start").onclick = startGame;
$("#rematch").onclick = startGame;
$("#change").onclick = toMenu;
$("#back").onclick = toMenu;

// ---------- keyboard ----------
const KEYS = {
  KeyW: [0, "u"], KeyA: [0, "l"], KeyS: [0, "d"], KeyD: [0, "r"], KeyE: [0, "ab"],
  ArrowUp: [1, "u"], ArrowLeft: [1, "l"], ArrowDown: [1, "d"], ArrowRight: [1, "r"], Enter: [1, "ab"], Slash: [1, "ab"],
};
function onKey(event, down) {
  if (!game) return;
  if (down && (event.code === "KeyP" || event.code === "Escape")) { game.paused = !game.paused; return; }
  const m = KEYS[event.code];
  if (!m) return;
  event.preventDefault();
  if (m[1] === "ab") { if (down) input[m[0]].ab = 1; }
  else input[m[0]][m[1]] = down ? 1 : 0;
}
document.addEventListener("keydown", (e) => onKey(e, true));
document.addEventListener("keyup", (e) => onKey(e, false));
window.addEventListener("blur", () => input.forEach((k) => Object.assign(k, { u: 0, d: 0, l: 0, r: 0 })));

// ---------- touch buttons (left pad = player 1, right pad = player 2) ----------
document.querySelectorAll(".pad button").forEach((b) => {
  const p = +b.dataset.p, k = b.dataset.k;
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); input[p][k] = 1; b.classList.add("down"); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) {
    b.addEventListener(ev, () => { if (k !== "ab") input[p][k] = 0; b.classList.remove("down"); });
  }
  b.addEventListener("contextmenu", (e) => e.preventDefault());
});
const touchBox = $("#touch");
const coarse = matchMedia("(pointer: coarse)").matches;
touchBox.checked = coarse;
document.body.classList.toggle("touch", coarse);
touchBox.onchange = () => document.body.classList.toggle("touch", touchBox.checked);

// ---------- main loop ----------
function loop(now) {
  if (previousTime === null) previousTime = now;
  const dt = Math.min((now - previousTime) / 1000, 0.05);
  previousTime = now;
  if (game) { game.update(dt); game.draw(ctx); }
  requestAnimationFrame(loop);
}

renderSlots();
showInfo(picks[0]);
requestAnimationFrame(loop);
