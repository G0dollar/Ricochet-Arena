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
  document.querySelectorAll(".pad").forEach((pad) => {
    pad.hidden = game.cpu[Number(pad.dataset.p)];
  });
  previousTime = null;
}
function toMenu() {
  game = null;
  document.querySelectorAll(".pad").forEach((pad) => { pad.hidden = false; });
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
window.addEventListener("blur", () => {
  input.forEach((keys) =>
    Object.assign(keys, { u: 0, d: 0, l: 0, r: 0, jx: 0, jy: 0 }),
  );
  document.querySelectorAll(".joystick-knob").forEach((knob) => {
    knob.style.left = "50%";
    knob.style.top = "50%";
  });
});

// ---------- touch controls ----------
document.querySelectorAll(".joystick").forEach((joystick) => {
  const p = Number(joystick.dataset.p);
  const knob = joystick.querySelector(".joystick-knob");
  let pointerId = null;

  function setJoystick(event) {
    const bounds = joystick.getBoundingClientRect();
    const dx = event.clientX - (bounds.left + bounds.width / 2);
    const dy = event.clientY - (bounds.top + bounds.height / 2);
    const maxOffset = bounds.width * 0.3;
    const distance = Math.hypot(dx, dy);
    const scale = distance > maxOffset ? maxOffset / distance : 1;
    const x = dx * scale;
    const y = dy * scale;

    knob.style.left = `calc(50% + ${x}px)`;
    knob.style.top = `calc(50% + ${y}px)`;
    input[p].jx = x / maxOffset;
    input[p].jy = y / maxOffset;
  }

  function resetJoystick() {
    pointerId = null;
    input[p].jx = 0;
    input[p].jy = 0;
    knob.style.left = "50%";
    knob.style.top = "50%";
  }

  joystick.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (pointerId !== null) return;
    pointerId = event.pointerId;
    joystick.setPointerCapture(pointerId);
    setJoystick(event);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointerId) setJoystick(event);
  });
  joystick.addEventListener("pointerup", (event) => {
    if (event.pointerId === pointerId) resetJoystick();
  });
  joystick.addEventListener("pointercancel", resetJoystick);
  joystick.addEventListener("lostpointercapture", resetJoystick);
});

document.querySelectorAll(".pad .ab").forEach((button) => {
  const p = Number(button.dataset.p);
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    input[p].ab = 1;
    button.classList.add("down");
  });
  for (const eventName of ["pointerup", "pointercancel", "pointerleave"]) {
    button.addEventListener(eventName, () => button.classList.remove("down"));
  }
  button.addEventListener("contextmenu", (event) => event.preventDefault());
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
