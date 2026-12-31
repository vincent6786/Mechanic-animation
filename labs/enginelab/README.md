# DA40-180 · IO-360-M1A engine lab

The offline viewer combines the four-cylinder Lycoming model with a cutaway starter drive and a projected view of cylinder 1. Drag to orbit, pinch or scroll to zoom and select a part or label to pause for an explanation. Use the bottom timeline for the 32-second tour. Select a tab for independent playback, then use the shorter slider to inspect the current mechanism.

## Three comparisons

1. **What turns first?** Choose **Normal start**, then **Pinion**. Step through solenoid travel and full engagement. Watch the pinion turn the flywheel ring, then disengage when the engine takes over. Choose **No power** to see the switch move without the relay closing. In **No ignition**, the starter turns the crankshaft but there is no spark in this example.
2. **What is moving on each stroke?** Choose **Cutaway**, select cylinder 3, then step the crank in 5° increments. **Valve train** exposes the pushrods, rockers, springs and valves. Each complete four-stroke cycle spans 720° of crank rotation. The cam turns at half speed.
3. **Which event came first?** Choose **Preignition** and **Key moment**, then switch to **Normal** while paused. Both show the same piston position. In the early-burn example a hot spot has already lit the mixture at 40° BTDC. In **Detonation**, choose **Key moment** again to see abnormal end-gas ignition following the spark. Compare **Single plug** and **Misfire** at that same angle. **Replay** restarts the active case.

The orange regions are the normal flame fronts. Blue represents unburned mixture. Red shows a separate ignition site. The schematic plot compares the selected case with a dotted normal reference. In the interactive desktop view a side diagram follows the piston. It hides on narrow screens and when labels are off or the chamber is enlarged.

## Build

Run from the project root with Node 20 or later. Blender 4.3 is needed for regeneration. The checked-in compressed GLB and motion JSON are sufficient for the standalone viewer.

```sh
npm ci
npm run enginelab:test
npm run enginelab:build
npm run enginelab:rebuild
```

The rebuild runs the Blender generator, verifies the native scenes in a new process, validates the interchange GLB, compresses the web copy with meshoptimizer, checks the engine and starter transforms against the exported clip, and bundles the offline HTML. The generator reuses the project’s shared geometry, crank, cylinder and airframe utilities. No Blender driver scripts need to run on file open.

| Output | Contents |
| --- | --- |
| dist/DA40-Engine-Lab.html | Three.js viewer, fonts, compressed mesh and all controls in one file |
| build/DA40-Engine-Lab.blend | Six editable camera scenes and a Guided tour sequence |
| build/DA40-Engine-Lab.glb | Animated model with a separate enlarged chamber beside the engine |

The GLB contains all parts together. Use the HTML or Blender scenes to isolate the mechanism. The native and interchange files use discrete flame bands. The web viewer adds continuously drawn flame fronts, interactive scenarios and a pressure sketch. The three guided burns reuse the same angular window in cylinder 1. The crank angle resets between examples.

For the silent movie, install Python Playwright, Chromium and FFmpeg. Supply a Chromium path with `--chromium` if needed.

```sh
python enginelab/tools/film.py
ffmpeg -framerate 20 -i build/enginelab-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart build/DA40-Engine-Lab.mp4
```

## References and limits

- [Lycoming 60297-36, PDF page 15](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf#page=15) gives the firing order 1-3-2-4 and 25° BTDC ignition reference for the IO-360-M1A. The chamber uses running timing. Starting ignition timing is omitted.
- [Diamond DA 40 AMM 6.02.01, chapter 80](https://www.scribd.com/document/544980002/Da40-Maintenance-Manual) describes the starter relay, pre-engagement solenoid, motor contact closure and drive disengagement.
- [FAA Pilot’s Handbook of Aeronautical Knowledge, chapter 7](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/faa-h-8083-25c.pdf#page=179) covers abnormal combustion and the possibility that detonation and preignition occur together.

This is a conceptual teaching model. Crank and cam motion follow a slider-crank model and idealized valve phases. The 149 teeth of the ring gear and 9 of the pinion give the starter ratio in Lycoming 60297-36 [UNVERIFIED — check p.6-1]. Layout, starter linkage, wiring paths, internal clearances and event speeds are illustrative. The starter master feed, ground return and internal reduction gears are omitted. The plotted pressure, flame speed, temperature colors and fault angles are illustrative. The cases do not simulate cockpit indications, actual damage, engine performance or diagnosis. Use the applicable aircraft manuals and operator guidance for operation.
