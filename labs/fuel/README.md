# Diamond DA40-180 fuel system

![RSA injection servo and pressure regulator](assets/servo.jpg)

The offline viewer follows fuel from the two wing tanks to the Lycoming IO-360-M1A. It combines the airframe and engine geometry in this repository with new fuel lines, an enlarged RSA servo and a separate intake port cutaway.

## Open the viewer

Run these commands in the repository root with Node.js 20 or newer.

```sh
npm ci
npm run fuel:test
npm run fuel:build
```

Open **dist/DA40-Fuel.html** in a WebGL 2 browser. The model, fonts, Three.js and meshoptimizer decoder are embedded. Only the references in the guide open external sites.

Select a tab to hold a view and experiment with the controls. Drag to orbit, scroll or pinch to zoom and select a component or label to see its function. The circular arrow replays the tour. Use the time slider to scrub. With reduced motion enabled, press Play to start.

| Tour time | View | What to watch |
|---|---|---|
| 0–4 s | Tanks | The selected tank turns amber. The handle and the moving fuel switch to the other wing. Use Full span to see the complete aircraft. |
| 4–8 s | Pumps | A supply bench shows the tanks, selector, gascolator, electric pump with bypass, firewall and engine-driven pump cut open. It also shows the tank vents, level probes, three drains and the fuel flow sensor. With the electric pump off, the bypass opens. |
| 8–12 s | Servo | The throttle butterfly and idle linkage move together. Pressure differences act on the two diaphragms, which share a stem with the outlet ball. |
| 12–15 s | Servo | The mixture plate turns while the throttle stays fixed. Compare relative air and fuel flow. |
| 15–19 s | Divider | Follow the metered fuel from one inlet through the divider to four individual lines. |
| 19–23 s | Intake | Follow a complete four-stroke cycle. The nozzle sprays into the intake port even when the intake valve is closed. |
| 23–28 s | Servo | Idle cutoff ends metered flow. The animation then resets for replay. |

Amber identifies supply fuel, green identifies metered fuel and blue represents induction air. Moving runs and streamlines show flow. A colored pipe remains visible when flow stops. Each tap on the air side communicates pressure to a diaphragm chamber.

**When a pump or a vent fails** opens a page about the two pumps and the two vents of each tank (`#feed`). Pressures inside the green band, flow and times are examples.

## Scope

This model uses the standard-tank DA40-180 layout and a simplified Precision Airmotive RSA mechanism. The metering section, pressure passages and mechanical travel are enlarged for visibility. The regulator is illustrated by a common moving stem. The relationship between control positions and flow is a normalized animation law. It has no calibrated units. The electric pump switch shows auxiliary pump status with a functioning mechanical supply.

The airframe, fittings, engine plumbing, timing, diaphragm displacement and four-stroke motion are schematic. Vents, level probes, drains and the flow sensor appear on the supply bench. Bleed lines and the overboard line are left out. The model omits residual fuel, the idle spring, optional enrichment details, pressure transients and engine shutdown dynamics. In manual mode the piston continues cycling independently at cutoff. The guided tour is an illustration of component behavior. Use the approved documents for an individual aircraft for operating procedures.

## Blender and interchange files

With Blender 4.3.2 on PATH, run `npm run fuel:rebuild`. This generates the editable **build/DA40-Fuel.blend**, the standard animated **build/DA40-Fuel.glb**, the optimized browser model, the motion data and the offline viewer.

- In Blender, use the scene menu to choose **Servo**, **Aircraft**, **Fuel supply**, **Injection lines** or **Intake port**. Each has its own camera. The **Guided tour** scene uses the Video Sequencer to combine six shots over 672 frames at 24 fps. The saved project opens on the servo.
- The standard GLB contains one 28-second motion clip. General-purpose GLB readers display the aircraft and both enlarged cutaways together. The HTML isolates each assembly and adds controls and labels.
- **model/system.py** reuses the airframe and engine. **model/cutaways.py** defines the servo and port geometry. **model/program.py** supplies the animation and **model/build.py** exports the assets. **web/control.js** handles live movement. **tools/check.mjs** compares the browser animation with the optimized clip and checks all combinations of three selector positions, two pump states, three mixture settings and three throttle settings. It also checks the tank vents, the flow sensor wheel, the way to OFF and the part texts.

## Reproduce the captioned video

After building, use Python with Playwright and a WebGL 2 capable Chromium installation. Use `--proof` on the capture command for seven sample frames, or run the full commands for the movie.

```sh
python -m pip install playwright
python -m playwright install chromium
python fuel/tools/film.py
ffmpeg -framerate 24 -i build/fuel-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Fuel.mp4
```

## Technical references

- [Diamond DA 40 AFM, 6.01.01-E, Rev. 9, §7.10](https://www.aircarriageinc.com/aircraft/ewExternalFiles/60101e-r9-package.pdf) covers the wing tanks, outlet filters, gascolator, selector and pumps.
- [Lycoming 60297-36, Section I](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf) identifies the RSA injection system used on the IO-360-M1A.
- [Precision Airmotive 15-338E, Section I](https://precisionairmotive.com/wp-content/uploads/2019/06/15-338e.pdf) explains the regulator, mixture and idle valves, flow divider and nozzles.
- [Precision Airmotive RSA schematic](https://precisionairmotive.com/wp-content/uploads/2019/06/WALLCHART_rsa.pdf) shows the pressure connections and fuel metering path.
