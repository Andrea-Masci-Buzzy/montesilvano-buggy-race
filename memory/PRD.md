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

## Update (2026-12)
- Title renamed "MONTESILVANO BUGGY RACE", new subtitle; pointed-roof skyscraper horizon
- L1 no traffic, Poste Italiane start, Parco Verde finish, road stalls, vendors, arrosticini grills with smoke
- L2 Asilo Nido finish, parked/crashed cars on sidewalk; L3 retro BAR start, Porto Allegro mall finish, bikes/monopattini/scooters, barking dogs
- Background music: user MP3s (menu: asphalt_teeth, race: Redline_Torque) via HTML5 Audio with fade, pause/resume, autoplay unlock

## 2026-12-15 — Start/finish GIF cutscenes
- Livello 3 skyline: Grand Hotel a gradoni (models.js grandHotel, engine makeMountains lungomare).
- Cutscene GIF partenza/arrivo per livello: game/cutscenes.js (mappa CUTSCENES, L3 = null fino all'upload di 03_partenza/03_arrivo), components/game/Cutscene.jsx, engine `hold` + state "intro" + begin().
- Arrivo GIF solo su vittoria. Tap per saltare. Tested iteration_5.
- L3 GIF 03_partenza (BAR) / 03_arrivo (Porto Allegro) collegate; verificati tutti e 3 i livelli.
- Backlog: hint "tocca per saltare" più leggibile.

## 2026-12-15 — Vite per difficoltà
- FACILE = 5 cuori, DIFFICILE = 3 (engine maxLives, HUD dinamico). Verificato game over e riprova.
- Redline_Torque suona anche durante GIF partenza/arrivo; continua senza riavvio nella gara; fade out dopo GIF arrivo (stopMusic(true)).
- Title screen: rimosso 1998 e descrizione, logo oro/rosso su 3 righe (MONTESILVANO/BUGGY/RACE), credito "created by Andrea e Serena Masci" in basso a sinistra.
- Logo BUGGY con ruote SVG (BuggyLogo.jsx), intro rimbalzante (logo-drop) + suono "intro" una volta per sessione (parte al primo tocco se autoplay bloccato).
- Logo: le due G di BUGGY sono G dorate dentro ruote scure con raggi (asse rimosso).
- Ruote G del logo girano su hover/tocco/focus di GIOCA.
- FACILE = 6 vite (DIFFICILE 3). Touch: SX in basso a sinistra, DX in basso a destra, TURBO+SALTA al centro; cuori su 2 righe in portrait.
- MiniLogo (BuggyLogo.jsx) in testa a SCEGLI IL LIVELLO e nella schermata risultati (EndModal).
- Traguardo 3D rimosso (striscia, banner ARRIVO, cancello parco, asilo+arcobaleno, facciata Porto Allegro). Fine gara a finishZ = len-55 (~3s prima), GIF arrivo parte subito (endT 0.05).
- PWA: public/manifest.json, icon-192/512.png (maskable), sw.js (navigate network-first, static/media cache-first, precache asset-manifest + GIF/MP3 + Google Fonts), registrato in index.js solo in production. Offline verificato su build.
- game/pwa.js: pulsante INSTALLA IL GIOCO (install-btn) via beforeinstallprompt; schermo intero su telefono (pointer coarse, non standalone) all avvio livello/riprova, uscita su Esci.
