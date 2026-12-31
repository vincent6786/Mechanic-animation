# DA40-180 G1000 Simulator

[Download the offline simulator](https://raw.githubusercontent.com/vincent6786/Mechanic-animation/da40-g1000-simulator/DA40-G1000-Simulator.html) and open **DA40-G1000-Simulator.html** in a current desktop browser. If GitHub displays source text, use **Download raw file** on the [file page](DA40-G1000-Simulator.html). No server or sign-in is needed after download. The four embedded 3D views require WebGL 2 and browser gzip decompression.

![The PFD and MFD side by side with the engine page and mixture sweep](cockpit/preview.png)

This single cockpit replaces DA40-Integrated-Lab, DA40-MFD-Lab and DA40-Dual-G1000. Switch between Cockpit, PFD and MFD without resetting the case. Press Guide for the menu differences and references.

## Try a first session

1. Choose **Engine** and **Run sweep**. Watch the EGT peaks appear. Use the mixture slider to compare temperatures and Δ peak.
2. Choose **Oil pressure loss**. Pause after the pressure drops. Select **Fail MFD**, then press **ENGINE → SYSTEM** on the PFD. Restore **Both online** and compare **Oil pressure sensor bias**. The cases illustrate different scripted outcomes and cannot distinguish real faults in flight.
3. Choose **Radios & XPDR**. Tune a standby frequency, swap it, then select XPDR and CODE. Use the audio panel to change the selected microphone. No signals are transmitted.
4. Select **Blind challenge**. Watch the instruments and submit a diagnosis in **Case review**. The signal paths and case explanation appear after debrief.
5. Choose **Flight instruments** and a preset such as **Slow flight**. Attitude and power change first, the airspeed follows last. The magenta trend lines show airspeed, altitude and heading in 6 seconds. **Practice: set it yourself** names a condition, and you set pitch, RPM, manifold pressure and airspeed.
6. Open **3D systems** to inspect electrical distribution, the engine, oil circuit or propeller. These mechanical views run their own timelines. Returning preserves the paused cockpit.

Keyboard shortcuts work when focus is outside a form control. Use 1, 2 and 3 for cockpit, PFD and MFD, E for the engine menu, B for display backup and Space for the case timeline.

## Scope

For familiarization only. The simulator uses synthetic readings, fictional map geometry and compressed failure timing. It models normal cruise and 21 faults, and shows the standby instruments. The standby altimeter has its own pressure knob. Flight inputs are instrument stimuli. It does not model aircraft dynamics, a navigation database, complete FMS or autopilot operation. The FTA menu is a reconstruction. Check the installed configuration, approved aircraft documents and applicable operator procedures before flight.

Reference editions include Garmin DA40/40F Pilot’s Guide 190-00592-07 Rev D, sections 1.4 and 3.3–3.4 and chapter 4, G1000 AFMS 190-00303-02 Rev 9, and DA40 FCTM Rev 10. The in-app Guide identifies the selected sections and layout differences.

## Rebuild and test

The editable files are under [cockpit](cockpit/). With Node.js, npm and Python 3 available, run from the repository root.

~~~sh
npm ci
npm run build:cockpit
python3 -m pip install playwright
python3 -m playwright install chromium
npm run test:cockpit
~~~

The build uses the checked-in models, bundles four viewers and writes **dist/DA40-G1000-Simulator.html**. Copy the tested file to the repository root to update the downloadable version. The browser suite runs offline and checks the 22 cases, display reversion, engine menus, control changes, transponder entry, responsive layout and 3D return paths.

---

# Diamond DA40-180 • Mechanical explorer

![Animated DA40-180 airframe with T-tail and three-blade propeller](aircraft/assets/airframe.jpg)

Explore the airframe, inspect the cockpit and trace control inputs to the moving parts. The Three.js viewer uses the same keyframes as the Blender project. The original standalone engine viewer is included below.

## Operate the parts in the picture

The 3D labs share these controls. Their code is the [lab kit](kit/README.md).

| To do this | Use |
| --- | --- |
| Read about a part | Point at it to see its name. Click it for the description, then choose **Zoom to part** |
| Operate a part | Drag a part with a round marker. A switch also answers a click |
| Practise the part names | Press **F**. The lab names a part and you click it |
| Change the view | Press **1** to **9**, or open the view by link, for example `DA40-Oil.html#pump` |
| Turn the view | Drag the background and scroll or pinch to zoom. **H** returns to the start |
| Show or hide the labels | Press **L** |

## IO-360-M1A starter and combustion lab

Open **dist/DA40-Engine-Lab.html** after building. Select **Starter** to follow the battery and relay, then **Pinion** to see the teeth engage. Compare **Preignition** and **Detonation** with **Key moment** or pause and switch cases at the same crank angle. The [engine lab guide](enginelab/README.md) covers the controls, build steps, references and simplifications.

## Electrical power and G1000

Build and open **dist/DA40-Electrical.html**. Choose **G1000**, then compare **Normal**, **Fail ALT** and **ESS only**. View **Buses** to see power change direction across the tie. Inspect individual feeds in **Equipment** and the independent emergency pack in **Standby**. The [electrical guide](electrical/README.md) describes the legacy GFC 700 installation, source documents, model limits and build commands.

## Hydraulic wheel brakes

Build and open **dist/DA40-Brakes.html**. Compare the pilot and copilot circuits, move the left master piston, inspect the floating caliper and try differential braking. Select **Parking**, then **Feet off**, **Lock** and **Pump both** to compare toe input with held pressure. See the [brake model guide](brakes/README.md) for controls, sources and build steps.

## Engine induction and alternate air

![The cable rotates the alternate air valve to admit unfiltered engine-bay air](induction/assets/valve.jpg)

Build and open **dist/DA40-Induction.html**. In **Intake**, set the filter to **Blocked**. Switch to **Alt air** and select **Open** to watch the six ports line up. Use **Next intake** in **Engine** and **Next stroke** in **Cylinder** to study the sequence. See the [induction model guide](induction/README.md) for sources, controls and build steps.

## Engine oil circulation and cooling

![Air crosses the fin stack as hot oil travels between the headers](oil/assets/cooler.jpg)

Build and open **dist/DA40-Oil.html**. Select **Trace oil** in Circuit to follow the eight stages of circulation. Use the **Bypass** and **Cooler** views to change oil temperature and airflow independently. See the [oil model guide](oil/README.md) for controls, rebuild steps and references.

## Dual ignition and magneto check

![Magneto cutaway showing the breaker points, coil and distributor](ignition/assets/section.jpg)

Open **dist/DA40-Ignition.html** after building. Select **P-leads** and switch to **L** to watch the right side ground. Compare **L** and **BOTH** in **Combustion**. The [ignition model guide](ignition/README.md) explains the four run-up examples, RPM limits, and editable Blender scenes.

## Fuel system and injection servo

![Section through the RSA fuel servo with the throttle and diaphragm regulator](fuel/assets/servo.jpg)

After building, open **dist/DA40-Fuel.html**. Follow the selected wing tank to the four intake ports, or open **Servo** and compare the throttle and mixture controls. The [fuel model guide](fuel/README.md) covers the five views, the 28-second tour, the Blender project and technical references.

## Constant-speed propeller

![Governor and hub cutaway with pressurized oil entering the hub](propeller/assets/cutaway.jpg)

Open **dist/DA40-Propeller.html** after building. Select **Overspeed** and press **Play** to follow the oil through the shaft and watch the blades turn. Or change the blue RPM lever and engine power independently.

The [propeller guide](propeller/README.md) covers the model, four views, Blender files, film rendering, checks and source references. The propeller cutaway runs separately so the aircraft and engine controls stay available in their original viewers.

## Open the aircraft

Use Node.js 20 or newer in the repository root.

```sh
npm ci
npm test
npm run build
```

Open **dist/index.html** in a browser with WebGL 2. You can copy **dist/DA40-180.html** to another computer and run it offline. Both files contain the whole aircraft, the Meshoptimizer decoder, scripts and fonts. Only the reference links use the network.

1. Press Space to play or pause. Drag the timeline to scrub the 16-second motion cycle.
2. Choose **Cutaway → Linkages**. Select a colored dot next to a flight control to isolate its path. Move the slider to switch to manual control. The other controls hold their current positions.
3. Use the camera menu to inspect the left wing, tail, pedals, lever quadrant or brakes. Drag to orbit, right-drag to pan, scroll to zoom, and select a part for identification.
4. Choose **Engine → Internals** and drag the crank through 720°. Use the **Propeller** camera to see the blades turn with the crankshaft. Select **Run mechanism** to run the engine while retaining manual settings.
5. Choose **Ground** to move the caster or brakes separately. Under **Cabin**, compare the forward canopy and left rear door motions. **Reset** returns to the opening pose.

| System | What moves or becomes visible |
| --- | --- |
| Flight controls | Twin nested sticks, four pedals, differential ailerons, elevator, rudder, pitch trim wheel and elevator-mounted tab |
| Flaps | Selector, illustrated electric drive and rods, flaps at UP, T/O or LDG |
| Power | Engine levers, cable ends, variable blade pitch, direct propeller drive, crank, rods, pistons, half-speed cam, pushrods, rockers, springs and valves |
| Ground handling | Fixed gear, individual wheel rotation, nose fork, toe pedals, separate caliper pistons and removable wheel fairings |
| Structure and fuel | Exposed ribs, spar caps, frames, tanks, fuel selector and schematic feed lines |
| Cabin | Four seats and harnesses, front canopy, left rear door and extending dampers |

## Build the editable aircraft

Blender 4.3.2 was used for this project. From the root, after installing the Node dependencies, run the following command.

```sh
npm run aircraft:rebuild
```

- **build/DA40-180.blend** is the editable project. It has 50 materials, 131 animated objects and a 480-frame loop at 30 fps. Space starts playback. The six view layers are Exterior, Control paths, Open engine, Flight deck, Running gear and Structure.
- **build/DA40-180.glb** is the portable uncompressed export. Its animation uses one additional closing key at 16 seconds. A generic player can play the clip. The independent controls and visibility presets belong to the HTML viewer.
- **aircraft/assets/DA40-180.glb** is the web asset with Meshoptimizer compression. **aircraft/assets/channels.json** contains the control curves in frame offsets.
- **aircraft/model/** contains the airframe generator. It reuses the Lycoming generator in **blender/**. The native axes are X right, Y forward and Z up. Drawing dimensions in the Python code are millimeters and Blender coordinates are meters.
- **aircraft/web/motion.js** samples each animation group separately. The interface and visibility rules live in **aircraft/web/viewer.js**. The section and camera definitions live in **aircraft/web/data.js**.
- **npm run aircraft:tour** renders the nine-shot camera sequence into **build/tour/** for editing at 24 fps. Use **npm run aircraft:tour -- -- --proof** to render shot endpoints only. Delete earlier frames in the output directory before rerendering edited shots.

## Configuration and limits

The custom white, navy and teal livery, cabin, systems and dimensions represent a Lycoming-powered DA40-180 with an optional three-blade constant-speed propeller. This project does not model an individual registration or serial number. The mesh measures approximately 11.94 m in span and 8.01 m in length. Camera framing includes the propeller blade envelope.

The demonstration uses one set of nominal DA40 travels. The [EASA type certificate data sheet, issue 24, page 7](https://www.easa.europa.eu/en/downloads/44254/en#page=7) lists different limits for other installations. This model uses the values for standard tanks and a take-off mass of 1,200 kg (2,646 lb), and the later trim-tab values [UNVERIFIED — check p.7].

| Surface | Nominal travel in this visualization |
| --- | --- |
| Ailerons | 20° up and 13° down |
| Elevator | 18° up and 17° down |
| Rudder | 24° left and 26° right |
| Flaps | 0°, 20° and 42° |
| Trim tab with elevator neutral | 12° down for nose-up trim and 39° up for nose-down trim |

The independent demonstrations combine control positions solely for inspection. The glass displays are static artwork. Rods and cables use schematic routing and animated endpoints. The simulation omits loads, hydraulic pressure, actual braking dynamics, propeller governor regulation, fuel flow, electrical logic, detailed plumbing, manufacturing tolerances and collision checks. The nosewheel caster is independent of the rudder. Wheel and crank speed are slowed for study. This model is unsuitable for rigging, maintenance, flight procedures or part fabrication.

The dimensional and system references include [Diamond’s DA40 brochure](https://www.diamondaircraft.com/fileadmin/diamondaircraft/documents/da40/DA40_NG_Product_Folder_2025_SCREEN.pdf#page=12), [DA40-180 flight manual, dimensions](https://static1.squarespace.com/static/55e33900e4b01c33a57ae0cc/t/67e5d45ed491200f44dc12d4/1743115372471/DA40-180-flight-manual.pdf#page=22) and [DA40 flight manual, aircraft description, section 7](https://www.norcalflight.com/pdfs/poh/POH_DA40.pdf). The engine sources are listed below.

## Verification

**npm run aircraft:blender** checks the native hierarchy, saved layers and drive relationships. **npm run aircraft:test** decodes the actual web GLB, checks its 131 animated targets and 191 tracks, verifies the closing poses, tests direct drive, cam and piston motion, samples control positions at all 481 timeline boundaries and exercises manual control combinations. The offline browser viewer was also checked at desktop, tablet and phone viewport sizes.

---

# Standalone Lycoming IO-360-M1A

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

Open `dist/engine.html` in a WebGL 2 browser. The build embeds the model, decoder, fonts and JavaScript. You can copy that single file to another computer and open it offline. The two reference links in the information panel use the internet.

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
| Labels | Name the parts in view. A part that is hidden gets no label |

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
- `blender/exterior.py` models the cylinder fins, rocker boxes, induction pipes, case, sump, fuel lines, plugs and rear accessories. `front_accessories()` adds the propeller governor (front left), the alternator (front right) and its belt. Their positions follow DA40 AMM 80-00-00 [UNVERIFIED — check p.3]. Shapes, pulley sizes and the 3:1 belt ratio are illustrative.
- `tools/optimize.mjs` validates the interchange file, resamples redundant keys and encodes the web model. The medium Meshoptimizer setting retains floating-point animation channels.
- `tools/overlap.cjs` and `tools/overlap.py` list parts that run into each other in the finished pages: how deep, where, and which two parts. Run them after moving a part. Contacts under about 4 mm are mostly fitted joints; bearings, bolts and grommets also appear.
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

The standalone engine uses illustrative dimensions for the rod length (193 mm), head and case shapes, valve lift (11 mm), cam lobes, gears, cylinder stagger and accessory layout. Its colors distinguish materials and strokes. Ports, clearances, seals, internal passages and routing are simplified. The chamber colors do not model ignition advance, fluid flow, pressure or heat. The standalone engine omits propeller blades, airframe installation, baffling and downstream exhaust. Use approved aircraft and engine documents for operation, maintenance and manufacturing.

## Checks

- `python blender/motion.py` checks rod length, pin alignment, stroke range and phase relationships at every whole crank degree.
- `npm run test:blender` reopens the native file to check view layers, animation count, dead centers and cam rotation.
- `npm test` decodes the optimized asset with Three.js and Meshoptimizer. It checks loop closure, the drive and cam, piston travel, rod endpoints, valve motion, springs and rocker travel at 721 positions including 720°.

The viewer embeds Three.js and Meshoptimizer under their MIT licenses. Inter and IBM Plex Mono use the SIL Open Font License. The build includes their notices in the HTML.
