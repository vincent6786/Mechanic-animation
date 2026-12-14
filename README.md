# Mechanic-animation
DA40 Lycoming IO-360-M1A

An interactive flat-four engine for studying the relationship between pistons, connecting rods, crankshaft and valves. The editable Blender scene and the Three.js viewer share one baked eight-second cycle.

![Three-quarter cutaway render of the engine with front pistons exposed](assets/cutaway.jpg)

## Open in Blender

Download [IO-360-M1A.blend](assets/IO-360-M1A.blend), open it in Blender and press **Space**. The default view exposes the two front pistons. Use the view-layer menu for the full engine or the isolated mechanism.

## Open the viewer

Run these commands from the repository root with Node.js 20 or newer.

```sh
npm ci
npm test
npm run build
```

Open `dist/index.html` in a WebGL 2 browser. The build embeds the model, decoder, fonts and JavaScript. You can copy that single file to another computer and open it offline. The two reference links in the information panel use the internet.

| Control | Action |
| --- | --- |
| Assembled / Cutaway / Mechanism | Switch the housing and support geometry |
| Drag / scroll / pinch | Orbit and zoom |
| Camera menu / R | Choose a projection direction or return to the initial perspective |
| Space / arrow keys | Play or pause / step 15 crank degrees |
| Crank-angle slider | Pause at any whole degree from 0° through 720° |
| Cylinder in the firing order | Follow one cylinder with the shared crank and cam. Select again to return |
| Parts or a visible surface | Read a description, highlight the part and optionally isolate it |
| Strokes | Show the changing chamber volume with a color for each stroke |

Try **Mechanism → Cyl. 1** and scrub from 180° to 540°. Follow the pushrods to the rocker arms and watch the exhaust and intake valves open in succession. A full 720° cycle takes eight seconds at 1×. Playback speed is scaled for observation.

## Build the Blender source

This project was built with Blender 4.3.2 and Node.js 24. Make the `blender` executable available on your PATH. The modeling script runs inside Blender's Python interpreter with the bundled glTF exporter. It resets the active scene, so use the background command in a fresh process.

```sh
npm ci
npm run rebuild
```

For the Blender scene alone, without Node.js, run the following command from the project root.

```sh
blender --background --factory-startup --python-exit-code 1 --python blender/build.py
```

| Output | Contents |
| --- | --- |
| `build/IO-360-M1A.blend` | Editable meshes, named materials, studio lighting, camera, three view layers and keyed motion |
| `build/engine.glb` | All section and exterior meshes with metadata for the viewer |
| `build/IO-360-M1A-cutaway.glb` | Animated standalone cutaway with standard glTF attributes |
| `assets/engine.glb` | Bundled viewer asset with EXT_meshopt_compression and KHR_mesh_quantization |
| `dist/index.html` | Single-file interactive viewer |

In Blender, use the **View Layer** selector at top right to choose Cutaway, Assembled or Mechanism. Press **Space** in the viewport to play frames 1–240 at 30 fps. Frame 241 duplicates the opening pose for interpolation at the loop boundary. The keyframes work without running scripts when the file opens. Save manual edits under a new name before regenerating the scene.

## How the model works

- `blender/motion.py` defines the cylinder stations, slider-crank equations and illustrative valve lift. Dimensions use millimeters and convert to meters in the mesh builder.
- `blender/geometry.py` constructs profiles, annuli, section faces, fasteners, hoses and the material palette. The assemblies combine multiple surfaces into named mesh objects.
- `blender/mechanism.py` builds and keys the crank, flange, cam, four connecting rods, four pistons and eight sets of valve components. The follower and pushrod move together.
- `blender/exterior.py` models the cylinder fins, rocker boxes, induction pipes, case, sump, fuel lines, plugs and rear accessories.
- `tools/optimize.mjs` validates the interchange file, resamples redundant keys and encodes the web model. The medium Meshoptimizer setting retains floating-point animation channels.
- `web/viewer.js` drives the embedded glTF clip and the cylinder display from the same crank angle. `web/engine.js` contains the part descriptions and visibility rules.

The native axes are +X toward aircraft right, +Y toward the propeller and +Z upward. In glTF, +Y is up and −Z points toward the propeller. From the cockpit, cylinders 1 and 3 are on the right and cylinders 2 and 4 are on the left.

| Start angle | Cylinder beginning its power stroke |
| --- | --- |
| 0° | 1 |
| 180° | 3 |
| 360° | 2 |
| 540° | 4 |

The crank radius is half the 4.375 in stroke. For a local crank angle θ and connecting rod length L, the wrist pin distance from the crank axis is `r cos θ + √(L² − r² sin² θ)`. The cam rotates once per two crank revolutions. The diagram uses equal 180° strokes and defines 0° as cylinder 1 power TDC.

## Scope and references

The [Lycoming operation and installation manual, 60297-36](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf) gives the horizontally opposed layout, 5.125 in bore, 4.375 in stroke, 361 in³ displacement, 8.5 to 1 compression ratio and 180 hp rating at 2,700 rpm. The [M1A illustrated parts catalog](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Parts%2520Catalog%2520PC-LIO-360-M1A.pdf) describes cylinder numbering, the 1-3-2-4 firing order and the component families. See also [Diamond's DA40 overview](https://www.diamondaircraft.com/en/private-owners/aircraft/da40/overview/).

This independent educational model uses illustrative dimensions for the rod length (193 mm), head and case shapes, valve lift (11 mm), cam lobes, gears, cylinder stagger and accessory layout. Its colors distinguish materials and strokes. Ports, clearances, seals, internal passages and routing are simplified. The chamber colors do not model ignition advance, fluid flow, pressure or heat. The model omits propeller blades, airframe installation, baffling and downstream exhaust. Use approved aircraft and engine documents for operation, maintenance and manufacturing.

## Checks

- `python blender/motion.py` checks rod length, pin alignment, stroke range and phase relationships at every whole crank degree.
- `npm run test:blender` reopens the native file to check view layers, animation count, dead centers and cam rotation.
- `npm test` decodes the optimized asset with Three.js and Meshoptimizer. It checks loop closure, the drive and cam, piston travel, rod endpoints, valve motion, springs and rocker travel at 721 positions including 720°.

The viewer embeds Three.js and Meshoptimizer under their MIT licenses. Inter and IBM Plex Mono use the SIL Open Font License. The build includes their notices in the HTML.
