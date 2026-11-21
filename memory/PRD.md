# MONTESILVANO BUGGY PRIX — PRD

## Original problem statement
3D arcade urban racing game "MONTESILVANO BUGGY PRIX" inspired by 1998 PS1 low-poly games (Radikal Bikers, Crazy Taxi). Third-person chase camera behind a character pushing a baby stroller; sidewalk/road hybrid racing with low curbs (curb-hop); retro low-poly sunny Italian coastal look, shadows, speed lines on boost; keyboard (Arrows/WASD + Space) + large touch buttons. 3 levels with auto-assigned characters: L1 Vestina & Mercato (Nonna, vintage pram, heavy), L2 Corso Umberto (Mamma, agile sport stroller), L3 Lungomare & Grandi Alberghi (Papà, 3-wheel jogger, drift). Power-ups: Biberon Energetico (turbo), Ciuccio d'Oro (invincibility), Arrosticini (+5s). HUD: countdown timer, progress bar, hearts, score. Title screen, level select, Facile/Difficile, local high scores.

## User choices
- Italian UI with English hints
- High scores on this device only (localStorage)
- Retro chiptune music + SFX (Web Audio, generated)

## Architecture
- Frontend-only game: React + three.js 0.170 (no backend usage)
- src/game: levels.js (data), textures.js (canvas textures), models.js (low-poly builders + geometry baking), world.js (track/level population), engine.js (Game loop, physics, traffic, collisions, camera), audio.js (chiptune synth), scores.js (localStorage)
- src/components/game: TitleScreen, LevelSelect, ScoresScreen, GameScreen, Hud, TouchControls, Modals, Controls
- Debug handle: window.__mbp (current Game instance)

## Implemented (2026-06)
- Title screen w/ key art, level select (3 character cards w/ stats & record), difficulty toggle, sound toggle
- 3 procedurally built levels with landmarks (market, monument park, roadworks, crosswalks, ramps, potholes, brick walls, hotels, palms median, beach, dogs, tourists), start/finish banners
- Curb-hop physics, turbo meter, power-ups, traffic AI with lane changes, knock-away physics, hearts, timer, scoring + bonuses
- HUD, popups, countdown, pause, end modal with 3-letter high score entry; adaptive quality for slow devices

## Backlog
- P1: Unlockable levels / championship mode; ghost of best run
- P2: Minimap, more pedestrian variety, rear-view mirror, gamepad support
