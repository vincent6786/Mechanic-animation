# DA40 Systems Lab | Classroom site

This standalone branch contains a static Vercel project. The entry point is public/index.html. Select the Other framework preset and public output directory. No installation, secrets, external data service or build command is required.

Run python3 check.py to verify all 19 module files, 15 model archives and video references. Use python3 -m http.server 8000 --directory public for a local preview.

Select the chain icon to share a particular system. The link opens a fresh simulation. Saved systems stay in the current browser. The site includes illustrative mechanisms and scenarios for study only. Use the approved aircraft documents for actual operations.

## Thermal modules

Run `python3 build-thermal.py` with Blender 4.3 available to regenerate both offline viewers and model archives. The input `public/systems/DA40-180.html` is read-only. Both thermal viewers use its existing Three.js renderer, cockpit, Lycoming engine, animation, responsive layout and controls. If that input changes, check the bootstrap bindings in the builder. The new meshes are generated from `thermal-model.py`. The Blender coordinates use metres with the nose near y = 0, aft toward negative y, right along positive x and up along positive z.

For a viewer-only rebuild, extract the model ZIPs to a working directory, copy Thermal-complete.glb to thermal.glb in that directory and run `python3 build-thermal.py <directory>`. Run `node test-thermal.cjs` and `python3 check.py`. Check both viewers in a WebGL 2 browser, including offline downloads. The linked modules carry settings through session storage on the classroom site. Browsers without hardware acceleration use a CPU triangle renderer with the same meshes, controls and cameras. A separate schematic is also available. Use --viewer-only after the export directory to skip repackaging the model ZIPs.

## Aerodynamics Lab

Open `#lab/aero` for the full lab or `#lab/aero/load` for the load factor lesson. The nine topic IDs are `flow`, `prop`, `spin`, `ground`, `yaw`, `slip`, `cg`, `load` and `power`. The link icon shares the current topic. Experiments start at the initial preset.

Edit `aero.html` and run `python3 build-aero.py`. The builder uses the DA40-180 model archive, the existing airframe viewer’s Three.js and meshoptimizer bundle, the thermal viewer’s software rasterizer and local fonts. It strips unrelated internal assemblies and animation data. The generated `public/systems/DA40-Aerodynamics.html` works offline. The model archive and all existing viewers remain independent.

Run `node test-aero.cjs` and `python3 check.py`. Optional rendering checks use the Node package `@napi-rs/canvas` with `AERO_PROOF` set to an existing temporary output directory. Set `SMALL=1` for compact render sizes. The viewer documents its models, assumptions and sources through the information button. All nine lessons illustrate principles. No DA40 performance data or spin procedures are supplied.
