const CW = 800, CH = 500;
const DMG = 0.75; // global damage scale, lower = longer fights
const rand = (a, b) => a + Math.random() * (b - a);

// One input slot per player. Keyboard and touch buttons both write here.
// u/d/l/r are held directions; ab is a one-shot "use ability" flag.
const input = [0, 1].map(() => ({ u: 0, d: 0, l: 0, r: 0, ab: 0, jx: 0, jy: 0 }));

class Fighter {
  constructor(def, team) {
    this.def = def;
    this.team = team;
    this.maxHealth = this.health = this.shown = def.hp;
    this.speed = def.sp;
    this.radius = def.r;
    this.position = new Vec2();
    this.velocity = new Vec2(); // used by Wall.reverseCollision
    this.knock = new Vec2();
    this.moveDir = new Vec2();
    this.facing = new Vec2(team === 1 ? 1 : -1, 0);
    this.cd = 0; this.abCd = 0;
    this.shield = this.rage = this.slow = this.burn = this.flash = 0;
  }
  get dead() { return this.health <= 0; }
}

class Game {
  constructor(defs, cpu, onEnd = () => {}) {
    this.defs = defs;
    this.cpu = cpu; // [p1IsCpu, p2IsCpu]
    this.onEnd = onEnd;
    this.score = [0, 0];
    this.round = 0;
    this.lastMap = -1;
    this.paused = false;
    this.newRound();
  }

  newRound() {
    let i;
    do { i = Math.floor(Math.random() * MAPS.length); } while (i === this.lastMap && MAPS.length > 1);
    this.lastMap = i;
    this.map = MAPS[i];
    // Thick border walls sit outside the arena so fast things can't tunnel through them.
    const T = 60;
    this.walls = [
      new Wall(-T, -T, CW + 2 * T, T), new Wall(-T, CH, CW + 2 * T, T),
      new Wall(-T, 0, T, CH), new Wall(CW, 0, T, CH),
      ...this.map.walls.map(([x, y, w, h]) => new Wall(x, y, w, h)),
    ];
    this.f = this.defs.map((d, n) => new Fighter(d, n + 1));
    this.f[0].position = new Vec2(90, CH / 2);
    this.f[1].position = new Vec2(CW - 90, CH / 2);
    this.projs = []; this.parts = []; this.texts = []; this.rings = []; this.beams = [];
    this.shake = 0; this.t = 0; this.round++;
    this.state = "intro"; this.timer = 1.6; this.msg = "";
  }

  // ---------- effects ----------
  burst(p, c, n = 8, s = 160) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28), v = rand(s * 0.3, s);
      this.parts.push({ p: p.scale(1), v: new Vec2(Math.cos(a) * v, Math.sin(a) * v), life: 0.5, max: 0.5, c, s: rand(2, 4) });
    }
  }
  text(p, t, c) { this.texts.push({ p: p.add(new Vec2(rand(-10, 10), -30)), t, c, life: 0.8 }); }
  ring(p, r, c, life = 0.3, extra = {}) { this.rings.push({ p: p.scale(1), r, c, life, max: life, ...extra }); }
  beam(a, b, c) { this.beams.push({ a: a.scale(1), b: b.scale(1), c, life: 0.12 }); }

  updateFx(dt) {
    for (const q of this.parts) { q.life -= dt; q.p = q.p.add(q.v.scale(dt)); q.v = q.v.scale(Math.exp(-4 * dt)); }
    for (const q of this.texts) { q.life -= dt; q.p = q.p.add(new Vec2(0, -40 * dt)); }
    for (const q of [...this.rings, ...this.beams]) q.life -= dt;
    this.parts = this.parts.filter((q) => q.life > 0);
    this.texts = this.texts.filter((q) => q.life > 0);
    this.rings = this.rings.filter((q) => q.life > 0);
    this.beams = this.beams.filter((q) => q.life > 0);
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const f of this.f) f.shown = f.shown < f.health ? f.health : f.shown + (f.health - f.shown) * Math.min(1, dt * 3);
  }

  // ---------- combat ----------
  damage(src, dst, dmg, dir, kb) {
    if (dst.dead) return;
    dmg *= DMG;
    const sp = src.def.p;
    let crit = false;
    if (sp === "crit" && Math.random() < 0.25) { dmg *= 2; crit = true; }
    if (src.rage > 0) dmg *= 1.4;
    if (dst.def.p === "armor") dmg *= 0.7;
    if (dst.shield > 0) { dmg *= 0.2; kb *= 0.3; }
    dst.health = Math.max(0, dst.health - dmg);
    dst.flash = 0.12;
    if (sp === "knock") kb *= 1.6;
    dst.knock = dst.knock.add(dir.normalize().scale(kb));
    if (sp === "lifesteal") src.health = Math.min(src.maxHealth, src.health + dmg * 0.3);
    if (sp === "burn") dst.burn = 3;
    if (sp === "slow") dst.slow = 1.5;
    if (dst.def.p === "thorns" && !src.dead) src.health = Math.max(0, src.health - dmg * 0.15);
    this.text(dst.position, Math.max(1, Math.round(dmg)) + (crit ? "!" : ""), crit ? "#ffd23f" : "#fff");
    this.burst(dst.position, dst.def.color, 6);
    this.shake = Math.min(8, this.shake + dmg * 0.2);
  }

  los(a, b) {
    const diff = b.subtract(a), n = Math.ceil(diff.length() / 10);
    const probe = { radius: 3, position: a };
    for (let i = 1; i < n; i++) {
      probe.position = a.add(diff.scale(i / n));
      for (const w of this.walls) if (w.checkCollision(probe).collided) return false;
    }
    return true;
  }

  canFire(f, e) {
    const w = f.def.w, d = e.position.subtract(f.position).length();
    if (w.melee) return d <= f.radius + e.radius + w.reach;
    return d <= w.reach + e.radius && this.los(f.position, e.position);
  }

  fire(f, e) {
    const w = f.def.w, face = f.facing, k = w.k;
    f.cd = w.cd;
    if (k === "blade") {
      this.damage(f, e, w.d, face, w.kb);
      this.ring(f.position.add(face.scale(f.radius)), w.reach + f.radius, "#fff", 0.15, { ang: Math.atan2(face.y, face.x), arc: 1 });
    } else if (k === "spear") {
      this.damage(f, e, w.d, face, w.kb);
      this.beam(f.position, f.position.add(face.scale(f.radius + w.reach)), "#fff");
    } else if (k === "pulse") {
      this.damage(f, e, w.d, face, w.kb);
      this.ring(f.position, w.reach + f.radius, f.def.color, 0.3);
    } else if (k === "laser") {
      this.beam(f.position.add(face.scale(f.radius)), e.position, f.def.color);
      this.damage(f, e, w.d, face, w.kb);
    } else {
      const n = w.n || 1, base = Math.atan2(face.y, face.x);
      for (let i = 0; i < n; i++) {
        let a = base;
        if (n > 1) a += ((i / (n - 1) - 0.5) * w.sx * Math.PI) / 180;
        a += (Math.random() - 0.5) * (k === "gun" ? 0.05 : k === "shotgun" ? 0.08 : 0);
        const dir = new Vec2(Math.cos(a), Math.sin(a));
        this.projs.push({
          owner: f, w, radius: w.sz, age: 0, dead: false, back: false, rot: 0, hit: new Set(),
          position: f.position.add(dir.scale(f.radius + w.sz + 2)),
          vel: dir.scale(w.sp * (k === "shotgun" ? rand(0.9, 1.1) : 1)),
        });
      }
    }
  }

  explode(p) {
    const w = p.w, e = this.f[p.owner.team === 1 ? 1 : 0];
    this.ring(p.position, w.aoe, "#ff9f43", 0.35);
    this.burst(p.position, "#ff9f43", 14, 260);
    this.shake = Math.min(10, this.shake + 4);
    if (!e.dead && e.position.subtract(p.position).length() <= w.aoe + e.radius) {
      this.damage(p.owner, e, w.d, e.position.subtract(p.position), w.kb);
    }
    p.dead = true;
  }

  updateProj(p, dt) {
    const w = p.w, e = this.f[p.owner.team === 1 ? 1 : 0];
    p.age += dt; p.rot += dt * 14;
    if (w.home && !e.dead) {
      const want = e.position.subtract(p.position).normalize();
      p.vel = p.vel.add(want.scale(w.sp * 4 * dt)).normalize().scale(w.sp);
    }
    if (w.boom) {
      if (!p.back && p.age > w.life / 2) { p.back = true; p.hit.clear(); }
      if (p.back) {
        const to = p.owner.position.subtract(p.position);
        if (to.length() < p.owner.radius + 8 || p.owner.dead) { p.dead = true; return; }
        p.vel = to.normalize().scale(w.sp * 1.1);
      }
    }
    p.position = p.position.add(p.vel.scale(dt));
    if (Math.random() < dt * 40) this.parts.push({ p: p.position.scale(1), v: new Vec2(), life: 0.2, max: 0.2, c: p.owner.def.color, s: 2 });

    if (!e.dead && !p.hit.has(e) && e.position.subtract(p.position).length() < p.radius + e.radius) {
      if (w.aoe) return this.explode(p);
      this.damage(p.owner, e, w.d, p.vel, w.kb);
      p.hit.add(e);
      if (!w.pierce && !w.boom) { p.dead = true; return; }
    }
    if (!w.boom) {
      for (const wall of this.walls) {
        if (wall.checkCollision(p).collided) { if (w.aoe) this.explode(p); else p.dead = true; return; }
      }
    }
    if (p.age >= w.life) { if (w.aoe) this.explode(p); else p.dead = true; }
  }

  ability(f, e) {
    const a = f.def.a;
    if (f.abCd > 0 || f.dead) return;
    const dir = f.moveDir.lengthSquared() > 0 ? f.moveDir : f.facing;
    if (a === "dash") { f.knock = f.knock.add(dir.scale(750)); this.burst(f.position, "#fff", 8, 120); }
    else if (a === "shield") f.shield = 1.5;
    else if (a === "heal") { f.health = Math.min(f.maxHealth, f.health + 30); this.text(f.position, "+30", "#5dffa0"); this.burst(f.position, "#5dffa0", 10, 100); }
    else if (a === "rage") { f.rage = 4; this.ring(f.position, 50, "#ff4d4d", 0.4); }
    else if (a === "blink") {
      this.burst(f.position, f.def.color, 10, 150);
      f.position = f.position.add(dir.scale(140));
      f.position = new Vec2(Math.min(CW - f.radius - 2, Math.max(f.radius + 2, f.position.x)), Math.min(CH - f.radius - 2, Math.max(f.radius + 2, f.position.y)));
      for (let n = 0; n < 2; n++) for (const w of this.walls) w.reverseCollision(f);
      this.burst(f.position, f.def.color, 10, 150);
    } else if (a === "nova") {
      this.ring(f.position, 100, "#fff59d", 0.35);
      const to = e.position.subtract(f.position);
      if (!e.dead && to.length() <= 100 + e.radius) this.damage(f, e, 20, to, 520);
    } else if (a === "freeze") {
      if (!e.dead) { e.slow = 3; this.ring(e.position, 40, "#8fd3ff", 0.4); this.text(e.position, "FROZEN", "#8fd3ff"); }
    }
    f.abCd = ABILITIES[a].cd;
  }

  // ---------- control ----------
  humanDir(i) {
    const k = input[i];
    const direction = new Vec2(
      k.jx + (k.r ? 1 : 0) - (k.l ? 1 : 0),
      k.jy + (k.d ? 1 : 0) - (k.u ? 1 : 0),
    );
    const magnitude = direction.length();
    return magnitude > 1 ? direction.scale(1 / magnitude) : direction;
  }

  ai(i, f, e, dt) {
    const w = f.def.w, to = e.position.subtract(f.position), d = to.length(), n = to.normalize();
    // melee fighters must close to within their hit range; ranged ones keep their distance
    const ideal = w.melee ? (f.radius + e.radius + w.reach) * 0.8 : Math.min(w.reach * 0.65, 260);
    const gap = w.melee ? 4 : 25;
    let dir = new Vec2();
    if (d > ideal + gap) dir = n;
    else if (d < ideal - gap && !w.melee) dir = n.scale(-1);
    f.aiT = (f.aiT || 0) - dt;
    if (f.aiT <= 0) { f.aiT = rand(0.6, 1.4); f.aiSide = Math.random() < 0.5 ? -1 : 1; }
    dir = dir.add(new Vec2(-n.y, n.x).scale(f.aiSide * (w.melee ? 0.4 : 0.8)));
    const p = f.position, m = 70;
    if (p.x < m || p.x > CW - m || p.y < m || p.y > CH - m) dir = dir.add(new Vec2(CW / 2 - p.x, CH / 2 - p.y).normalize().scale(1.2));
    // if stuck behind an obstacle, wander for a moment
    f.stuckT = (f.stuckT || 0) + dt;
    if (f.stuckT > 0.6) {
      if (f.lastPos && p.subtract(f.lastPos).length() < 15 && d > ideal) f.wander = 0.7;
      f.lastPos = p.scale(1); f.stuckT = 0;
    }
    if (f.wander > 0) { f.wander -= dt; f.wanderDir = f.wanderDir || new Vec2(rand(-1, 1), rand(-1, 1)); dir = f.wanderDir; } else f.wanderDir = null;
    if (f.abCd <= 0) {
      const a = f.def.a, hp = f.health / f.maxHealth;
      let use = false;
      if (a === "heal") use = hp < 0.5;
      else if (a === "shield") use = d < 220 && Math.random() < 0.02;
      else if (a === "rage") use = d < w.reach + 60;
      else if (a === "nova") use = d < 110;
      else if (a === "freeze") use = d < 320 && Math.random() < 0.03;
      else use = Math.random() < 0.01;
      if (use) input[i].ab = 1;
    }
    return dir.normalize();
  }

  step(i, dt) {
    const f = this.f[i], e = this.f[1 - i];
    if (f.dead) return;
    f.cd = Math.max(0, f.cd - dt); f.abCd = Math.max(0, f.abCd - dt);
    f.shield = Math.max(0, f.shield - dt); f.rage = Math.max(0, f.rage - dt);
    f.slow = Math.max(0, f.slow - dt); f.flash = Math.max(0, f.flash - dt);
    if (f.def.p === "regen") f.health = Math.min(f.maxHealth, f.health + 2 * dt);
    if (f.burn > 0) {
      f.burn -= dt; f.health = Math.max(0, f.health - 6 * dt);
      if (Math.random() < dt * 12) this.burst(f.position, "#ff7a00", 1, 60);
    }
    if (this.sd) f.health = Math.max(0, f.health - this.sd * dt);

    const dir = this.cpu[i] ? this.ai(i, f, e, dt) : this.humanDir(i);
    f.moveDir = dir;
    if (input[i].ab) { input[i].ab = 0; this.ability(f, e); }

    const spd = f.speed * (f.slow > 0 ? 0.55 : 1) * (f.rage > 0 ? 1.35 : 1);
    f.velocity = dir.scale(spd);
    f.position = f.position.add(f.velocity.add(f.knock).scale(dt));
    f.knock = f.knock.scale(Math.exp(-5 * dt));
    for (const w of this.walls) w.reverseCollision(f);
  }

  separate() {
    const [a, b] = this.f;
    if (a.dead || b.dead) return;
    const diff = b.position.subtract(a.position), min = a.radius + b.radius, d = diff.length();
    if (d >= min) return;
    const n = d === 0 ? new Vec2(1, 0) : diff.scale(1 / d), push = n.scale((min - d) / 2);
    a.position = a.position.subtract(push);
    b.position = b.position.add(push);
    for (const f of this.f) for (const w of this.walls) w.reverseCollision(f);
  }

  update(dt) {
    if (this.paused) return;
    this.updateFx(dt);
    if (this.state === "intro") {
      this.timer -= dt;
      if (this.timer <= 0) this.state = "fight";
      return;
    }
    if (this.state === "over") {
      this.timer -= dt;
      if (this.timer <= 0) this.afterRound();
      return;
    }
    if (this.state !== "fight") return;

    this.t += dt;
    this.sd = this.t > 45 ? (this.t - 45) * 0.3 : 0; // sudden death so fights always end
    this.step(0, dt); this.step(1, dt);
    this.separate();

    for (let i = 0; i < 2; i++) {
      const f = this.f[i], e = this.f[1 - i];
      if (f.dead || e.dead) continue;
      f.facing = e.position.subtract(f.position).normalize(); // auto-aim at the enemy
      if (f.cd <= 0 && this.canFire(f, e)) this.fire(f, e);
    }
    for (const p of this.projs) this.updateProj(p, dt);
    this.projs = this.projs.filter((p) => !p.dead);

    if (this.f[0].dead || this.f[1].dead) {
      const w = this.f[0].dead && this.f[1].dead ? -1 : this.f[0].dead ? 1 : 0;
      if (w >= 0) this.score[w]++;
      this.msg = w < 0 ? "DRAW" : `PLAYER ${w + 1} WINS THE ROUND`;
      this.state = "over"; this.timer = 2.2;
      this.shake = 8;
      for (const f of this.f) if (f.dead) this.burst(f.position, f.def.color, 24, 300);
    }
  }

  afterRound() {
    if (this.score[0] >= 2 || this.score[1] >= 2) {
      this.state = "match";
      this.onEnd(this.score[0] > this.score[1] ? 0 : 1);
    } else this.newRound();
  }

  // ---------- drawing ----------
  draw(ctx) {
    ctx.save();
    if (this.shake > 0) ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.5);
    ctx.fillStyle = this.map.bg; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = "rgba(255,255,255,.04)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 0; x <= CW; x += 40) { ctx.moveTo(x, 0); ctx.lineTo(x, CH); }
    for (let y = 0; y <= CH; y += 40) { ctx.moveTo(0, y); ctx.lineTo(CW, y); }
    ctx.stroke();
    ctx.strokeStyle = this.map.ob; ctx.lineWidth = 4; ctx.strokeRect(2, 2, CW - 4, CH - 4);
    for (const w of this.walls.slice(4)) w.draw(ctx, this.map.ob);

    for (const b of this.beams) {
      ctx.globalAlpha = b.life / 0.12; ctx.lineCap = "round";
      ctx.strokeStyle = b.c; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(b.a.x, b.a.y); ctx.lineTo(b.b.x, b.b.y); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (const r of this.rings) {
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = r.life / r.max; ctx.strokeStyle = r.c; ctx.lineWidth = 4; ctx.beginPath();
      if (r.arc) ctx.arc(r.p.x, r.p.y, r.r, r.ang - r.arc, r.ang + r.arc); else ctx.arc(r.p.x, r.p.y, r.r * Math.min(1, k + 0.15), 0, 7);
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    for (const q of this.parts) { ctx.globalAlpha = Math.max(0, q.life / q.max); ctx.fillStyle = q.c; ctx.fillRect(q.p.x - q.s / 2, q.p.y - q.s / 2, q.s, q.s); }
    ctx.globalAlpha = 1;

    for (const p of this.projs) this.drawProj(ctx, p);
    for (const f of this.f) if (!f.dead) this.drawFighter(ctx, f);
    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 2); ctx.fillStyle = t.c; ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";
      ctx.strokeStyle = "#000"; ctx.lineWidth = 3; ctx.strokeText(t.t, t.p.x, t.p.y); ctx.fillText(t.t, t.p.x, t.p.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    this.drawHud(ctx);
  }

  drawProj(ctx, p) {
    const w = p.w, c = p.owner.def.color, { x, y } = p.position;
    ctx.save();
    if (w.home) { ctx.shadowColor = c; ctx.shadowBlur = 14; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y, p.radius, 0, 7); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.stroke(); }
    else if (w.boom) { ctx.translate(x, y); ctx.rotate(p.rot); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, p.radius + 2, -2.2, 2.2); ctx.stroke(); }
    else if (w.aoe) { ctx.fillStyle = "#222"; ctx.beginPath(); ctx.arc(x, y, p.radius, 0, 7); ctx.fill(); ctx.strokeStyle = Math.sin(p.age * 25) > 0 ? "#f55" : "#fff"; ctx.lineWidth = 2; ctx.stroke(); }
    else if (w.pierce) { const d = p.vel.normalize(); ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - d.x * 12, y - d.y * 12); ctx.lineTo(x + d.x * 6, y + d.y * 6); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + d.x * 6, y + d.y * 6, 2.5, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = "#fff"; ctx.shadowColor = c; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(x, y, p.radius, 0, 7); ctx.fill(); }
    ctx.restore();
  }

  drawFighter(ctx, f) {
    const { x, y } = f.position, r = f.radius;
    if (f.rage > 0) { ctx.fillStyle = "rgba(255,60,60,.25)"; ctx.beginPath(); ctx.arc(x, y, r + 8 + Math.sin(this.t * 20) * 2, 0, 7); ctx.fill(); }
    drawGlyph(ctx, f.def.w.k, x, y, r, f.facing, "#ddd");
    drawSprite(ctx, f.def, x, y, r, f.facing);
    if (f.flash > 0) { ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    if (f.slow > 0) { ctx.strokeStyle = "#8fd3ff"; ctx.lineWidth = 3; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (f.shield > 0) { ctx.strokeStyle = "rgba(120,200,255,.9)"; ctx.fillStyle = "rgba(120,200,255,.2)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r + 7, 0, 7); ctx.fill(); ctx.stroke(); }
    // health bar above the fighter, with a pale "ghost" showing recent damage
    const bw = Math.max(36, r * 2 + 8), by = y - r * 1.55 - 14;
    ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x - bw / 2 - 1, by - 1, bw + 2, 8);
    ctx.fillStyle = "#fff"; ctx.fillRect(x - bw / 2, by, bw * (f.shown / f.maxHealth), 6);
    const hp = f.health / f.maxHealth;
    ctx.fillStyle = hp > 0.5 ? "#4cd964" : hp > 0.25 ? "#ffcc00" : "#ff3b30";
    ctx.fillRect(x - bw / 2, by, bw * hp, 6);
  }

  drawHud(ctx) {
    ctx.textBaseline = "top";
    this.f.forEach((f, i) => {
      const left = i === 0, bx = left ? 14 : CW - 14 - 300, d = f.def;
      ctx.textAlign = left ? "left" : "right";
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px sans-serif";
      ctx.fillText(`P${i + 1} ${d.name}${this.cpu[i] ? " (CPU)" : ""}`, left ? bx : bx + 300, 10);
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx, 30, 300, 16);
      const hp = f.health / f.maxHealth;
      const fillW = 300 * hp, gw = 300 * (f.shown / f.maxHealth);
      const ox = (w) => (left ? bx : bx + 300 - w);
      ctx.fillStyle = "#fff"; ctx.fillRect(ox(gw), 30, gw, 16);
      ctx.fillStyle = hp > 0.5 ? "#4cd964" : hp > 0.25 ? "#ffcc00" : "#ff3b30"; ctx.fillRect(ox(fillW), 30, fillW, 16);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px sans-serif";
      ctx.fillText(`${Math.ceil(f.health)} / ${f.maxHealth}`, left ? bx + 4 : bx + 296, 32);
      const ready = f.abCd <= 0, cdw = 300 * (ready ? 1 : 1 - f.abCd / ABILITIES[d.a].cd);
      ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(bx, 50, 300, 8);
      ctx.fillStyle = ready ? "#ffd23f" : "#8a7a3a"; ctx.fillRect(ox(cdw), 50, cdw, 8);
      ctx.fillStyle = "#ddd"; ctx.font = "11px sans-serif";
      ctx.fillText(`${ABILITIES[d.a].name}${ready ? " READY" : ""}`, left ? bx : bx + 300, 61);
      for (let s = 0; s < 2; s++) { // round pips
        ctx.fillStyle = s < this.score[i] ? "#ffd23f" : "rgba(255,255,255,.25)";
        ctx.beginPath(); ctx.arc(left ? bx + 8 + s * 18 : bx + 292 - s * 18, 82, 6, 0, 7); ctx.fill();
      }
    });
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.font = "12px sans-serif";
    ctx.fillText(`Round ${this.round} · ${this.map.name}`, CW / 2, 10);
    if (this.sd > 0) { ctx.fillStyle = "#ff3b30"; ctx.font = "bold 14px sans-serif"; ctx.fillText("SUDDEN DEATH", CW / 2, 28); }

    ctx.textBaseline = "middle"; ctx.font = "bold 44px sans-serif"; ctx.lineWidth = 6; ctx.strokeStyle = "#000"; ctx.fillStyle = "#fff";
    const big = (t, y = CH / 2 - 20) => { ctx.strokeText(t, CW / 2, y); ctx.fillText(t, CW / 2, y); };
    if (this.state === "intro") {
      big(`ROUND ${this.round}`);
      ctx.font = "bold 20px sans-serif"; ctx.lineWidth = 4;
      ctx.strokeText(this.map.name, CW / 2, CH / 2 + 20); ctx.fillText(this.map.name, CW / 2, CH / 2 + 20);
    }
    if (this.state === "over" || this.state === "match") big(this.msg);
    if (this.paused) big("PAUSED");
    ctx.textBaseline = "alphabetic";
  }
}
