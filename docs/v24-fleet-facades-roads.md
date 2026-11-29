# v24 — procedural fleet, facades with depth, wet roads (Nov 29)

Source: `realcity/src/realcity9.js` (inlined after realcity8 by `tools/inline_realcity.py`), plus edits to the realcity4 building generator inside `realcity/index.html`.
Techniques adapted from MengTo/Skills (MIT): `model-procedural-3d-cars` and `build-retrofuturistic-3d-worlds`.

## Cars
- Eight everyday designs built in code from station tables (station, half-beam, deck, shoulder, rocker) joined by a monotone cubic:
  Keystone Sedan, Fairmount Hatch, Wissahickon SUV, Delco Pickup, Port Richmond Van, Yellow Cab, PPD Interceptor, SEPTA Bus.
- Wheel openings cut from the lower edge with wheel-house liners; glazed greenhouse with A/B/C pillars, drip rail and roof skin;
  door shut lines, handles, mirrors; lamps with housing, reflector, emitter and running strip; grille, plates, pickup bed, van rear doors.
- Registered as extra `MODELS`, so traffic, the vehicle menu, G / □ car cycling and taking cars off the street all use them.
- Every car (AFTERHOURS bodies too) gets lathe tyres with sidewalls and tread grooves, 5-spoke alloys, rotors and calipers.
- Traffic: ~90% everyday fleet, steering front wheels from the yaw rate, brake lamps on deceleration and at a standstill.
- The procedural Yellow Cab is now the default car (the old box cab stays in the menu as "Philly Cab").

## Buildings
- Each wall quad carries `aFac` = (u along the wall, wall length [negative = front door], ground height, roof height).
- New facade shader per style: windows squared to each wall and centred, floors counted from the street, ground floor taller;
  parallax reveals (jambs, soffit, sill), a room behind every window (walls, floor, ceiling, furniture, blinds, curtains), lit at night;
  stone lintels and sills, grime streaks, rain wash under the roof, damp base course, wet darkening; brick / stucco / siding / ashlar / panel / curtain wall textures.
- Parapets with coping on flat roofs; rowhouse fronts get a panelled door with fanlight and three marble steps with iron rails.
- Shop windows show a store interior (shelving, counter, ceiling lights), some closed at night.

## Roads
- Gutter pans darker; puddles fill gutters, wheel ruts and low spots as wetness rises, mirror the sky, catch lamp light and show rain rings.
- Manhole covers in the lanes and storm-drain inlets at the kerb; finer asphalt aggregate.

## Cost
- Desktop, 8 tiles around Rittenhouse: facade data adds ~27 MB on ~93 MB of facade meshes. Phones use the lighter shader path (no room ray-march).
- Verified in headless Chrome (SwiftShader) desktop + mobile profile, no page errors. **Not yet checked on a real GPU / iPhone Safari for frame rate.**
