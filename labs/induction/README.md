# DA40-180 induction and alternate air

![DA40-180 six-port alternate air valve with its Bowden cable and control lever](assets/valve.jpg)

## Compare the intake sources

Open **dist/DA40-Induction.html** in a WebGL 2 browser. The 3D model, fonts, Three.js and meshoptimizer decoder are embedded. Only the reference links require internet access.

Start with **Intake** and **Trace air**. Follow the outside air from the duct in the bottom cowling through the paper filter. Select **Blocked**. The red cross represents an obstruction. Switch to **Alt air** and select **Open**. The wire moves the operating arm, rotating the inner valve body until six holes line up with the stationary flange. Warm, unfiltered air from the engine bay can enter downstream of the filter.

Return to **Intake** with the filter still blocked and alternate air open. Amber markers pass through the same venturi and throttle that received the filtered air. Change the throttle setting while holding the source constant to see the two controls act independently.

| Filter | Alternate air | What the viewer shows |
| --- | --- | --- |
| Clear | Closed | Outside air passes through the paper filter. The side ports are covered. |
| Restricted | Closed | Less air reaches the common passage. |
| Blocked | Closed | There is no incoming flow in this simplified example. The moving parts continue for inspection. |
| Blocked | Open | The obstruction remains. The six ports supply engine-bay air around the filter. |
| Clear or restricted | Open | The model shows both routes available. Their actual contributions are unknown. |

## Follow a charge into the cylinders

The RSA servo uses airflow information to meter fuel. Air passes through the common induction passage and four individual pipes. The fuel nozzles deliver fuel at the intake ports. In the cylinder cutaway the opening intake valve and retreating piston admit the charge.

- In **Engine**, select **Next intake** to pause halfway through each cylinder's intake event. The illuminated pipe advances in the sequence 1, 3, 2, 4. The view looks up at the engine from below.
- In **Cylinder**, select **Next stroke** to step through intake, compression, power and exhaust for cylinder 1. Green markers represent the incoming charge, yellow indicates fuel and red indicates exhaust. The nozzle continues to deliver fuel between intake events in the running example.
- Set playback to **0.25×** for a slower view. Drag to orbit and scroll or pinch to zoom. Select a label or component to pause and read about it.
- Tabs and controls enter manual mode. Scrub the timeline to return to the scripted example. The circular arrow restarts the guided tour.

## Guided tour

| Time | Camera | Focus |
| --- | --- | --- |
| 0–7 s | Intake | Filtered air, then progressive obstruction |
| 7–12 s | Valve | Cable motion and six openings aligning |
| 12–15 s | Intake | Alternate path with the filter still blocked |
| 15–18 s | Throttle | Air passing the throttle butterfly at different angles |
| 18–22 s | Engine | Four intake events over two crankshaft turns |
| 22–26 s | Cylinder | The four strokes in cylinder 1 |
| 26–28 s | Intake | Comparison with the filter clear and alternate ports open |

## Scope

This educational model depicts a DA40-180 with the Lycoming IO-360-M1A. It uses a schematic section through the lower duct, filter and fuel servo. The control lever sits beside the valve to make its motion visible. Cable length, port geometry, valve travel, marker positions and valve timing are illustrative. The flight controls, governor and starting system are outside the model.

The flow bar and relative marker sizes illustrate changes in air availability. The model does not predict manifold pressure, air mass, mixture ratio, RPM, power loss, actual airflow split, or engine response to complete blockage. Keeping the mechanism in motion with no airflow allows comparison of the paths. The normal path reappears near the end of the tour because the scripted example clears the obstruction independently. Opening alternate air does not clear a blocked filter. Follow the approved manual and checklist for the actual aircraft.

## Build and verify

Run from the repository root using Node.js 20 or newer.

```sh
npm ci
npm run induction:test
npm run induction:build
```

With Blender 4.3.2 available on the command path, run **npm run induction:rebuild**. This regenerates the Blender and GLB files, checks the reopened Blender scenes, validates the GLB, optimizes the browser asset, runs the motion and route tests and bundles the offline viewer.

- **build/DA40-Induction.blend** opens in Intake. The scene selector includes Valve, Throttle, Engine, Cylinder and Guided tour. The last one uses seven camera cuts.
- **build/DA40-Induction.glb** includes the assemblies and one 28-second clip. Generic GLB viewers show the different cutaways together. The meshopt-compressed GLB in **induction/assets** is used by the HTML viewer.
- **model/assembly.py** creates geometry and materials with the shared engine helpers. **model/program.py** drives the levers, valve, pistons and flow paths. **web/control.js** implements live controls. The web viewer adds labels, component highlighting, source-dependent tracer colors, and manual stepping.
- **tools/check.mjs** compares 24 Hz mechanical samples and 12 Hz flow samples with the exported clip. It checks the port count, cable travel and runner order under 18 combinations of controls.

To record the captioned video, install Playwright for Python, Chromium and FFmpeg, then run the following commands. You can pass the path of an existing Chromium installation using the optional `--chromium` argument.

```sh
python -m pip install playwright
python -m playwright install chromium
python induction/tools/film.py
ffmpeg -framerate 24 -i build/induction-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Induction.mp4
```

## Technical references

- [DA40 General Description, Air Intakes, Lycoming Engine, pages 13–14](https://propwash.yolasite.com/resources/DA40%20General%20Description.pdf#page=13). Training reference for the normal inlet, paper element, Bowden linkage, rotating valve and source of alternate air.
- [Lycoming (L)IO-360-M1A Operation and Installation Manual, 60297-36, Section I](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf). Engine reference for induction, RSA metering, individual pipes and firing order.
