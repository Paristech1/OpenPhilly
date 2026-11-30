# v28: lifelike on foot (Nov 30)

Source: `realcity/src/realcity13.js` (inlined after realcity12 by `tools/inline_realcity.py`) plus small edits in `realcity5.js` (marked `v28`).
Plan and repo vetting: project doc `repo-recon-npc-walking-2026-11-29.md`. Wardrobe: project doc `npc-wardrobe-spec.md`.

## Player
- Planted feet: foot locking + two-bone leg IK after `r5Pose`; the lock lasts only as long as the leg can reach; between locks the foot swings in an arc clear of the pavement.
- Hips sink to reach a lower foot (kerbs, Germantown slopes); a step up eases in over ~0.1 s instead of snapping.
- Gait: jog pose from ~2 m/s, sprint on top; step length grows with speed (0.66 / 1.06 / 1.6 m); hip swing matched to stride.
- Turns: head and chest lead the turn; speed eases off in sharp turns at speed. The hood lags the stride and flops on landing.
- Headless measurement (Walnut St, 5 s runs): foot slide per ground contact, median: jog 0.59 m → 0.055 m, sprint 0.70 m → 0.026 m.

## Pedestrians
- 15 archetypes picked by district (downtown / university / rowhome / park / nightlife), light preset and season; colours and pieces from the wardrobe spec.
  **No SEPTA uniforms in the street crowd.** Eagles gear goes up on football Sundays (Sep–Feb); Phillies caps Apr–Oct.
- New instanced pieces (one per ped): puffer/jacket, knee-length coat, vest (hi-vis / police), hood (also hijab), beanie, cap + brim, hard hat, backpack, sling, delivery cube, umbrella + shaft.
- Skin tones from a continuous 9-step ramp weighted by area; clothing never depends on it.
- Own build, height, stride and pace per ped; own line on the sidewalk; predictive sidestep around each other and you.
- Wait at signalled corners for their phase (about 15% jaywalk when no car is near); commuters carry straight on at corners.
- Pairs and families (kids follow a parent; officers in pairs); glance at you when you're close in front; heads down at phones; umbrellas or hoods in rain; the odd line as you pass.

## Security
- three.js 0.169.0, the addons the game uses, the Draco decoder and 3d-tiles-renderer 0.4.28 are now served from `vendor/` (see `vendor/README.md`, npm integrity checked). The pages no longer run code from jsdelivr or gstatic.

## QA hooks
`__r13.step(sec)`, `__r13.soles()`, `__r13.census()`, `__r13.redress()`, `__r13.R13.on` (IK), `__r13.R13P.on` (ped layer), `__r13.R13P.season = 'summer'`, `__r13.R13P.gameDay = true`, `__r13.setRain(true)`, `__r13.pump(ms)`.

## Open
- Not yet seen on a real GPU / iPhone Safari (frame rate). Headless tile builds take ~45 s each in the cloud sandbox.
- Deferred (large): skinned human with three-procedural-locomotion, impostor crowds, navmesh crowds for plazas, ragdolls, destination routines.
