# v26 — glsl-studies techniques (Nov 29)

Source: `realcity/src/realcity11.js`, inlined after realcity10 by `tools/inline_realcity.py`. Shader techniques adapted from
gokayfem/glsl-studies (MIT): construction/08, 10, 14 and wear/06, 12, 13, 16.

## Facades (patches the v24 facade material in place)
- Brick (TEX 0): Flemish bond (stretcher + header per course, half-module shift), per-brick fire tone, vitrified dark headers, pitted clay,
  raked lime mortar with grit, rounded arrises as bump. Far away it fades to the average colour (no shimmer).
- Ageing on every non-glass wall: rising damp with a tide line and salt bloom, ochre rain streaks under sills, rust bleed under a few sills,
  lichen on cut stone (rare, high up). Per-building age from `bId`.
- Flat roofs: tar membrane with seams, patches, occasional reflective coating, ponding when wet.
- Steep faces (mansards): slate coursing.

## Roads
- Sett pass in the asphalt shader: running-bond cobbles with crowned stones, sand joints, water standing in the joints when wet.
  Narrow lanes (atlas columns 3, 6) in Old City / Society Hill always; about one lane in four elsewhere; W8 streets in those districts.
  Lane paint is kept (luminance mask). `__r11.R11.cobAll.value = 1` forces setts on every strip for QA.

## Cost
- Shader only; no new geometry. Mobile skips the per-pixel brick pits/sand noise (`R9LO`).
- Headless desktop + mobile, day / golden / wet night: no page errors. Not profiled on a real GPU / iPhone.

## Open
- Blender neighbourhood-pack buildings still use their own materials (no new brick/ageing).
- Candidate next: sycamore bark mottling on trunks (plants/12), searchlight / fog from volumes/.
