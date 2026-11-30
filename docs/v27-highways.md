# v27 — freeways, expressways, boulevards (+ v26 review) (Nov 29)

The game is now called **Philly Philly** (was "Slop Philadelphia"). Saved settings move to the new storage keys (`ppQ`, `ppPad`,
`ppWx`, `ppCam`, `ppSafe`) once, on first load.

Source: `realcity/src/realcity12.js` (new) and fixes in `realcity11.js`. `rcBuild` now passes `cls, ow, ln, brg, tr` to `rcStrip`.

## Surface codes per strip
Each road strip carries its surface in the integer part of uv.x (the atlas repeats, so texture sampling is unchanged):
`K = code * 64 + round(width * 2)`. Code 1 = setts, 2..7 = concrete one-way with code-1 lanes, 8..11 = concrete two-way with
code-7 lanes each way. Decided in JS by `rcSurfK(o, P, n)` (r11 cobbles, r12 wraps it for motorways).

## v26 review fixes
- Cobbles are chosen per street, not per pixel. v26 switched surface across streets at random angles, and cobbled the junction
  end-pieces of major roads in Old City (they share atlas column 3).
- Puddles keep their gloss on cobbles (min roughness instead of override).
- Brick fades to the true brick + mortar average at distance (no tone step).
- Salt bloom only on masonry, finer and fainter (v26 read as white blotches); salt, rust and lichen are skipped on phones.
- Flat-roof membrane seams follow the street grid instead of a random angle.

## Freeways (motorway + one-way ramps: I-95, I-676, I-76)
- Jointed concrete: 4.6 m slabs per lane with skewed sealed joints, per-slab tone, tyre polish, oil streak, tining, a few
  cracked and asphalt-patched slabs. Asphalt shoulders with milled rumble strips.
- Own markings from the real width: right white edge line, left yellow edge, 3 m / 9 m skip lines, raised reflective markers
  (white between dashes, amber on the yellow edge) that glow at night. Two-way motorways get a double yellow centre.
- Traffic: `rd.pk` set from the same layout (`r12Layout`), so cars drive in the painted lanes, not on the shoulders.
- No gutter pans, manholes or kerb inlets on freeways.
- Lights every ~52 m on the outer side (on the parapet of the viaducts), with light pools and coronas.
- W-beam guardrail on the outer edge at grade (posts every 4 m, 8 m on phones).
- Girders under elevated decks (not checked visually: the test camera snaps onto the deck).

## Medians
- Divided carriageways (motorway, trunk, primary, secondary): grass median found by probing for the other carriageway
  (2.2–32 m). Boulevards also get a kerb and plane / locust trees when the median is over 5.5 m.

## Not done
- Real-device frame rate. Roosevelt Blvd tiles are sparse in the data, so it barely benefits.
