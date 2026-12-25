# VÓ BÃO — hợp đồng kỹ thuật (three.js r188 WebGL2 + GLSL + C++/WASM)

**Story.** Once a year the Old Storm returns to the valley. Twelve free horses run 2,000 m ahead of it to the Fire Tower (Đài Lửa). Nobody rides them; the player is a spectator.
**Look.** Photoreal, cinematic, "AAA": golden hour. The low sun is AHEAD (towards +Z, slightly right), the black storm wall is BEHIND (-Z) and chases the pack. Strong rim/back light, dust, wet dirt, long shadows, haze. No cartoon colours, no flat untextured surfaces, no plastic look. Real-world scale and proportions.
**Gameplay.** 12 AI horses, 2,000 m, all finish (as in the Unity original): form re-rolled every 100 m, sprint in the last 200 m, slow motion at the line. The player picks a horse to follow, camera, weather/wind/hour (both looks and forces change, see WEATHERS/WINDS in src/world.js), time rate, and horse decorations. No jockeys.

## Coordinates (src/course.js is the ONLY source of geometry truth; do not edit it)
Y up, metres, running direction ≈ +Z, `d` > 0 is the runner's RIGHT = -X. `toWorld(s,d,h)`, `frame(s)` ({x,y,z,yaw,pitch}; rotation.y=yaw for things facing +Z), `height(x,z)` ground, `BRIDGE`, `ZONES`, `HALF_W`=11 (track half width), `GATES`. Dirt track |d|<11, rails at |d|=11.6, clear grass verge to |d|≈16. Zones: farm (-160..400), forest (400..900), river+wooden bridge (912..1008, water y=-9), meadow hills (1020..1600), arena finish (1600..2260). Start line s=0, finish line s=2000, Fire Tower at s=2070 d=0 (track ends in a round plaza around it, radius ~35).

## Module shape
`export async function create(ctx)` returns `{ group, update(dt, t, st), setQuality(q) }`, where
`ctx = { renderer, scene, camera, quality, U, loadGLB(bytes)->Promise<gltf> }`.
- `quality` 0 low (phone), 1 mid, 2 high, 3 film (offline intro render, no fps limit).
- `ctx.U` = shared uniforms, always `{value}` objects, reference them directly in shaders: `uTime`, `uWind` (vec3 dir*speed), `uStorm` (0..1 storm intensity at the camera), `uFlash` (0..1 lightning flash), `uWet` (0..1), `uSunDir` (vec3, towards sun), `uSunColor` (linear HDR vec3), `uCam` (vec3), `uFocusS` (float).
- `st` = `{ focusS, stormS, horses:[{s,d,h,speed,...}] , phase }`; every field may be missing at load time, be defensive.
- Assets are imported as bytes/strings: `import bytes from '../public/models/x.glb'` (Uint8Array), .wasm/.mp3 likewise, .jpg/.png/.webp = data URL, .glsl = text. Everything ends in ONE html file. Total budget for all assets: 9 MB; each owner stays under ~1.5 MB. No network access at run time.
- Materials: `MeshStandardMaterial`/`MeshPhysicalMaterial` + `onBeforeCompile` (GLSL) so lights, shadows and fog keep working, or ShaderMaterial for effects. Output linear HDR; tone mapping happens in post. `fog: true` on everything that is not an effect (fog chunk is replaced globally by src/atmosphere.js). Set castShadow/receiveShadow deliberately.
- Real-time budget at quality 1 for the WHOLE game: 250 draw calls, 700k triangles. Merge static geometry by material, use InstancedMesh, chunk along s (~100-200 m) for culling. No per-frame allocations.
- Deterministic: no Math.random/Date.now/performance.now in modules; use a seeded rng and the passed `t`.

## Files and owners (edit only your own)
| Owner | Files |
|---|---|
| sim (C++) | native/race.cpp, native/build.sh, native/test.mjs, src/sim.js, public/race.wasm |
| land | src/land.js, src/veg.js, src/water.js, src/shaders/land*.glsl |
| build | models/*.py, models/*.sculta, public/models/{stable,arena,props}.glb, src/buildings.js |
| horse | src/horse.js, public/models/horse.glb (may re-export through tools/convert_horse.mjs), src/decor.js, src/breeds.js, src/showcase.js, src/gear/*, src/tattoo.js, src/surface.js, models/gear.*, models/decor*, public/models/decor.glb |
| sky | src/atmosphere.js, src/fx.js, src/post.js |
| ui | src/ui.js, src/audio.js, src/ui.css |
| lead | src/main.js, src/cameras.js, src/world.js, src/prints.js, src/course.js, src/director.js, tools/build.mjs, tools/shot.mjs, this file |

## Tools
- Build a test page: `node tools/build.mjs dev/<you>.js dev/out/<you>.html --dev` (bundles your dev entry into src/shell.html, which has `<canvas id="gl">` and `<div id="ui">`).
- Screenshot: `node tools/shot.mjs dev/out/<you>.html /tmp/<you>/a.jpg 1280 720 "optional js"`; the page must set `window.READY=true`. Expose `window.view(name)` or similar so one page load can shoot many angles; do NOT run an animation loop in dev pages, render single frames on demand. Then LOOK at the picture with the Read tool.
- The machine has 4 CPU cores, NO GPU (software WebGL) and six agents share it. Keep dev shots at 1280x720 or less, render few frames, never leave processes running.
- `sculta` CLI (modeling): /home/user/tools/sculta/target/release/sculta (`sculta spec`, `sculta spec --topic curves`).
- No git commands that change state; the lead commits. No comments or text in English inside the UI: UI text is Vietnamese.
