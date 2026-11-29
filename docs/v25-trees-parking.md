# v25 — parked cars (light) and better trees (Nov 29)

Source: `realcity/src/realcity10.js`, inlined after realcity9 by `tools/inline_realcity.py`.

## Parked cars
- Collector (class 2) and residential (class 3) streets ≥ 7.5 m wide get kerbside parking lanes: collectors and one-way streets on both
  kerbs, two-way residential on one. This sets `rd.pk`, so traffic now drives in the lanes between them (`r5Lane`, stubbed since v20).
- Kept deliberately sparse (Paris: "a few, don't overload"): ~6.5% of slots on desktop, 4% on phones, none within a junction's clearance.
- Each design is one merged geometry (body + static wheels, vertex colours, paint takes the instance colour), instanced per 250 m cell,
  drawn only within ~240 m of the camera (160 m on phones). Typical: 40–90 drawn.
- Parked cars are solid (colliders) and can be taken on foot like traffic (`r5StreetCars`, △ / F).

## Trees
- Near canopies: 5 lobes of a once-subdivided icosahedron with a smooth lump field and normals blended to the crown sphere (~400 tris, was ~100).
- Far LOD and phones: same triangle counts as before, but smooth-shaded so they no longer read as polyhedra.
- Trunks get three limbs reaching into the crown.

## Cost
- Same Center City views vs v24: +0.6–0.7M scene triangles (~5%), mostly near canopies.
- Headless desktop + mobile profile: no page errors. Not yet profiled on a real GPU / iPhone.
