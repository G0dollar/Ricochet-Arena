// Weapon kinds and their default stats.
// d = damage, cd = seconds between attacks, rg = reach (melee/pulse/laser),
// sp = projectile speed, life = projectile lifetime, sz = projectile size,
// kb = knockback, n = projectile count, sx = spread in degrees.
const KIND = {
  blade:   { d: 22, cd: 0.5, rg: 30, kb: 260 },
  spear:   { d: 30, cd: 0.8, rg: 58, kb: 300 },
  pulse:   { d: 22, cd: 1.1, rg: 64, kb: 420 },
  gun:     { d: 8, cd: 0.2, sp: 620, life: 1.1, sz: 3, kb: 90 },
  shotgun: { d: 6, cd: 1, sp: 520, life: 0.5, sz: 3, n: 6, sx: 36, kb: 110 },
  bow:     { d: 26, cd: 1, sp: 420, life: 1.6, sz: 4, kb: 220, pierce: 1 },
  orb:     { d: 10, cd: 0.8, sp: 240, life: 2.5, sz: 6, kb: 130, home: 1 },
  boom:    { d: 14, cd: 0.9, sp: 360, life: 1.6, sz: 6, kb: 160, boom: 1 },
  bomb:    { d: 30, cd: 1.4, sp: 300, life: 0.9, sz: 7, kb: 420, aoe: 55 },
  laser:   { d: 18, cd: 0.9, rg: 380, kb: 140 },
};

// Per-weapon damage multipliers found by simulating thousands of CPU matches.
const DMG_MULT = { blade: 1.55, spear: 1.35, pulse: 1.8, gun: 0.7, shotgun: 1.0, bow: 1.0, orb: 1.3, boom: 1.0, bomb: 1.6, laser: 0.4 };

const PASSIVES = {
  regen: "Regenerates 2 HP per second",
  lifesteal: "Heals 30% of damage dealt",
  thorns: "Reflects 15% of damage taken",
  armor: "Takes 30% less damage",
  crit: "25% chance to deal double damage",
  burn: "Hits set the enemy on fire",
  slow: "Hits slow the enemy",
  knock: "60% extra knockback",
};

const ABILITIES = {
  dash: { name: "Dash", cd: 3, desc: "Burst of speed" },
  shield: { name: "Shield", cd: 8, desc: "Blocks 80% of damage for 1.5s" },
  heal: { name: "Heal", cd: 12, desc: "Restores 30 HP" },
  rage: { name: "Rage", cd: 10, desc: "+40% damage and speed for 4s" },
  blink: { name: "Blink", cd: 5, desc: "Teleports a short distance" },
  nova: { name: "Nova", cd: 9, desc: "Shockwave that damages and shoves" },
  freeze: { name: "Freeze", cd: 8, desc: "Slows the enemy for 3s" },
};

// name, colour, health, speed, radius, weapon kind, passive, ability, weapon overrides
const ROWS = [
  // blades (melee arc)
  ["Ronin", "#e74c3c", 100, 190, 18, "blade", "crit", "dash", { d: 22, cd: 0.45 }],
  ["Paladin", "#f1c40f", 140, 150, 24, "blade", "armor", "shield", { d: 20, cd: 0.7, rg: 34, kb: 320 }],
  ["Vampire", "#8e44ad", 95, 185, 17, "blade", "lifesteal", "blink", { d: 16, cd: 0.35 }],
  ["Berserker", "#e67e22", 120, 175, 21, "blade", "knock", "rage", { d: 30, cd: 0.9, kb: 420 }],
  ["Ninja", "#566573", 75, 240, 14, "blade", "burn", "dash", { d: 12, cd: 0.22, rg: 26 }],
  // spears (long melee thrust)
  ["Lancer", "#16a085", 110, 170, 19, "spear", "knock", "dash", { d: 28, cd: 0.75 }],
  ["Hoplite", "#b9770e", 150, 140, 25, "spear", "armor", "shield", { d: 26, cd: 0.9, rg: 62 }],
  ["Skewer", "#7d8c2f", 85, 200, 15, "spear", "crit", "blink", { d: 20, cd: 0.5, rg: 70 }],
  ["Impaler", "#a93226", 100, 165, 20, "spear", "burn", "rage", { d: 34, cd: 1.1 }],
  ["Harpoon", "#1f4e79", 105, 175, 18, "spear", "slow", "freeze", { d: 24, cd: 0.7, rg: 80 }],
  // pulses (shockwave around the body)
  ["Thumper", "#7b4a2d", 160, 130, 28, "pulse", "thorns", "nova", { d: 24, cd: 1.1, rg: 64 }],
  ["Shockwave", "#17c3d9", 90, 190, 16, "pulse", "slow", "freeze", { d: 16, cd: 0.8, rg: 70 }],
  ["Cinder", "#d35400", 115, 165, 21, "pulse", "burn", "rage", { d: 18, cd: 1.2, rg: 72 }],
  ["Leech", "#8bc34a", 120, 160, 20, "pulse", "lifesteal", "heal", { d: 12, cd: 0.6, rg: 55 }],
  ["Quake", "#7f8c8d", 170, 120, 30, "pulse", "knock", "nova", { d: 34, cd: 1.6, rg: 80, kb: 600 }],
  // guns (fast bullets)
  ["Gunner", "#5d6d7e", 100, 170, 18, "gun", "regen", "dash", {}],
  ["Minigun", "#922b21", 130, 130, 24, "gun", "armor", "shield", { d: 4, cd: 0.1, sp: 700 }],
  ["Sniper", "#1e8449", 70, 180, 14, "gun", "crit", "blink", { d: 34, cd: 1.3, sp: 1000, life: 1.2 }],
  ["Pistolero", "#c9a26b", 95, 200, 17, "gun", "burn", "dash", { d: 10, cd: 0.28 }],
  ["Gatling", "#f06292", 110, 150, 22, "gun", "slow", "freeze", { d: 6, cd: 0.14, sp: 560 }],
  // shotguns (spread)
  ["Blaster", "#8e2b4a", 110, 175, 20, "shotgun", "knock", "dash", {}],
  ["Scattershot", "#f4d03f", 100, 185, 19, "shotgun", "burn", "rage", { n: 9, sx: 50, d: 4, cd: 1.1 }],
  ["Buckshot", "#cd853f", 130, 150, 23, "shotgun", "thorns", "shield", { n: 5, sx: 25, d: 8, cd: 0.9, life: 0.6 }],
  ["Hailstorm", "#85c1e9", 90, 195, 16, "shotgun", "slow", "freeze", { n: 7, sx: 60, d: 4, cd: 0.8 }],
  ["Ripper", "#4d4d4d", 105, 170, 20, "shotgun", "lifesteal", "blink", { n: 4, sx: 18, d: 9, cd: 0.7, sp: 600 }],
  // bows (slow, piercing arrows)
  ["Archer", "#27ae60", 90, 185, 16, "bow", "crit", "dash", {}],
  ["Longbow", "#935116", 80, 170, 15, "bow", "regen", "blink", { d: 38, cd: 1.4, sp: 520, life: 2 }],
  ["Ranger", "#556b2f", 100, 195, 17, "bow", "burn", "rage", { d: 22, cd: 0.8 }],
  ["Hunter", "#c0763c", 115, 165, 19, "bow", "lifesteal", "heal", { d: 24, cd: 0.9, kb: 300 }],
  ["Frostbow", "#a9dfee", 95, 180, 17, "bow", "slow", "freeze", { d: 20, cd: 0.75, sp: 380 }],
  // orbs (homing)
  ["Mage", "#9b59b6", 85, 175, 16, "orb", "crit", "blink", {}],
  ["Wisp", "#48c9b0", 70, 200, 13, "orb", "regen", "dash", { d: 7, cd: 0.5, sp: 200, sz: 5 }],
  ["Warlock", "#4b3f8f", 110, 155, 21, "orb", "lifesteal", "nova", { d: 14, cd: 1.1, sz: 8 }],
  ["Pyromancer", "#ff5722", 95, 170, 18, "orb", "burn", "rage", { d: 9, cd: 0.7 }],
  ["Cryomancer", "#5dade2", 100, 160, 19, "orb", "slow", "freeze", { d: 8, cd: 0.75, sp: 260 }],
  // boomerangs (go out and come back)
  ["Boomer", "#1abc9c", 105, 175, 19, "boom", "knock", "dash", {}],
  ["Chakram", "#bdc3c7", 90, 195, 16, "boom", "crit", "blink", { d: 12, cd: 0.7, sp: 420 }],
  ["Reaper", "#512e5f", 100, 170, 18, "boom", "lifesteal", "rage", { d: 18, cd: 1.1, sz: 9 }],
  ["Discus", "#e59866", 95, 185, 17, "boom", "thorns", "shield", { d: 16, cd: 1 }],
  ["Glaive", "#cb4335", 110, 165, 20, "boom", "burn", "nova", { d: 15, cd: 0.85 }],
  // bombs (area damage)
  ["Bomber", "#c0392b", 120, 150, 22, "bomb", "knock", "dash", {}],
  ["Demolisher", "#6c7a89", 150, 125, 27, "bomb", "armor", "shield", { d: 40, cd: 2, aoe: 70 }],
  ["Grenadier", "#3d8b37", 100, 165, 19, "bomb", "burn", "blink", { d: 24, cd: 1.2, aoe: 60, life: 0.8 }],
  ["Sapper", "#d2b48c", 90, 185, 16, "bomb", "slow", "freeze", { d: 20, cd: 1, aoe: 50, sp: 360 }],
  ["Kamikaze", "#ff80ab", 70, 230, 14, "bomb", "thorns", "rage", { d: 50, cd: 2.2, aoe: 85, sp: 200, life: 1 }],
  // lasers (instant beam)
  ["Laser", "#2e86de", 90, 175, 17, "laser", "crit", "dash", {}],
  ["Photon", "#ecf0f1", 80, 200, 14, "laser", "regen", "blink", { d: 7, cd: 0.25, rg: 300 }],
  ["Railgun", "#95a5a6", 100, 150, 21, "laser", "knock", "shield", { d: 45, cd: 2, rg: 480 }],
  ["Prism", "#e056fd", 95, 175, 18, "laser", "burn", "rage", { d: 10, cd: 0.5 }],
  ["Overlord", "#b7950b", 160, 135, 26, "laser", "lifesteal", "nova", { d: 18, cd: 0.9, rg: 420 }],
];

const CHARS = ROWS.map(([name, color, hp, sp, r, k, p, a, opts], i) => {
  const w = { k, ...KIND[k], ...opts };
  w.d = Math.round(w.d * DMG_MULT[k]); // balance pass: instant/ranged hits are easier to land than melee
  w.melee = k === "blade" || k === "spear" || k === "pulse";
  w.reach = w.sp !== undefined ? w.sp * w.life * 0.8 : w.rg; // how far it can usefully hit
  // Sprite = colour + a unique mix of ears, mark, hat and eyes (no two characters share all four).
  const look = { ears: i % 5, mark: Math.floor(i / 5) % 5, hat: i < 25 ? i % 3 : 3 + (i % 2), eyes: i % 3 };
  return { id: i, name, color, hp, sp, r, w, p, a, look };
});
