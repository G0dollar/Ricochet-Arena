# Balls Go

Open `index.html` in a browser. No server or build step needed (plain script tags).

## Controls
| | Move | Ability |
|---|---|---|
| Player 1 | W A S D | E |
| Player 2 | Arrow keys | Enter (or /) |
| Touch | left pad = P1, right pad = P2 | ⚡ button |

P or Esc pauses. Weapons aim at the enemy and fire on their own when it is in range and in line of sight.
Tick "P1 is CPU" and "P2 is CPU" together to watch two AIs fight.

## Files
- `scripts/Vec2.js`, `scripts/wall.js` : your originals, unchanged
- `scripts/maps.js` : the 10 maps (edit the `walls` lists to make your own)
- `scripts/characters.js` : the 50 characters, weapon kinds, passives, abilities, damage multipliers
- `scripts/sprites.js` : procedural sprite and weapon-icon drawing
- `scripts/game.js` : fighters, combat, projectiles, abilities, AI, HUD, effects
- `main.js` : menu, keyboard and touch input, main loop

## Where to look when you want to change things
- New weapon behaviour: `Game.fire` and `Game.updateProj`
- New passive: `Game.damage` (and add a line to `PASSIVES`)
- New ability: `Game.ability` (and add it to `ABILITIES`)
- New character: add a row to `ROWS` in `characters.js`
