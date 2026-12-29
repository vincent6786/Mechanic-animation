# Integrated aircraft study simulator

The classroom home page links to `public/integrated.html`. This self-contained HTML file runs locally with WebGL 2. It combines the aircraft, propeller, induction and fuel models in one scene. The 20 existing catalog entries keep their URLs. The other pages remain independent when opened separately.

## Try it

- Run the ground setup, select Cylinder, then use the colored stroke labels or the slider. Follow all four cylinders at the same instant. While paused, select ignition OFF during expansion and compare the chamber. Resume to let the shaft coast down.
- In flight, repeat and toggle windmilling under Systems. In Faults, lock the propeller to override the aerodynamic drive. Return to a ground setup to demonstrate a prepared start.
- Compare battery-only operation, essential bus isolation and a failed display. Select Cockpit and then Displays to compare panel indications with the persistent model readouts.
- Select Stage check to make a prediction. After answering, use Try in model and Return to debrief. Reset reloads the selected setup. A new stage check starts a new local score.

## Dependencies and conventions

`state.js` owns energy sources, fuel, control inputs, failure flags, timing and indications. `scene.js` renders these rigs. `charge.js` contains the common volumetric gas shader and the standalone bench controls. `glass.js` draws the study displays. `questions.js` contains the scenarios, source pointers and expected starting conditions.

The shared state angle starts at No. 1 power TDC, following the baked clip. The inspection slider starts at the selected cylinder’s intake TDC. For cylinder n, its local phase is (shaft angle − 180° × firing-order index + 360°) modulo 720°. This teaching model uses ideal 180° strokes. The valve, spark, flame and flow effects use the same local phase. Playback captures the charge at intake closure and the ignition event later in the same cycle. Scrubbing resets that history. The slower crank animation is distinct from the mean torque and thermal models. No gas transport or combustion chemistry is calculated.

Physical shaft motion comes from starter input, torque, windmilling or inertia. Electric fuel pump rotation follows the energized pump switch. Flow transducer travel integrates modeled flow. Manual crank inspection overrides the pose while paused. The independent fuel and induction tour sequences reload examples. Manual operation requires a separate restart once stopped.

## Rebuild

From the repository root, run the following commands with a recent Node.js installation.

```sh
cd labs
npm ci
node integrated/publish.mjs
```

This checks the state, engine, aircraft, fuel, induction, oil, electrical and both propeller models and publishes nine offline viewers. Keep the eight companion pages in a sibling `systems/` directory so the Labs menu works. The main page also works independently. To run the state tests alone, use `node --test integrated/test.mjs` inside `labs`. Rebuild the integrated demo alone with `node integrated/build.mjs`. Its output is `dist/DA40-Integrated.html`.

## Scope

For systems study and oral practice only. The guide lists the model assumptions and reference material. Controls and readings are illustrative. No flight dynamics, equipment approval, start procedure, airworthiness determination, endurance prediction or secondary damage calculation is implied. Verify aircraft serial number, equipment, current AFM and supplements, and school procedures independently before operational use.

## Engine monitor and oral drills

The trend recorder in `monitor.js` stores 101 samples from a moving 20-second window. A missing temperature creates a gap. The state retains the physical model value while the display channel is invalid. The four curves are synthetic. `trends.js` draws the auto-scaling recorder and highlights the first peak in lean assist. Re-enrichment, a change of throttle and loss of compatible display or ignition conditions reset the peak detector.

`practice.js` generates ten instrument-only snapshots from the same simulation. The evidence comes from eight seconds of normal simulation followed by twelve seconds with one injected condition. Inspecting an answer opens a frozen copy of the actual snapshot. Returning to the debrief preserves the quiz. The replay queue holds only missed cases. Nothing is uploaded or stored between sessions.


## Companion models

The integrated view accepts `#intake`, `#runners`, `#cylinder` and `#drive`. The standalone induction and fuel viewers accept `#port`. The propeller and governor accept `#prop` and `#hub`. These independent viewers do not share live state between tabs.

To refresh the optional G1000 package after publishing, run the following inside `labs/`.

```sh
cp ../public/systems/DA40-Electrical.html ../public/systems/DA40-Engine-Lab.html dist/
python3 cockpit/rebuild.py
cp dist/DA40-G1000-Simulator.html ../public/systems/
```

[Motion review and limits](REVIEW.md)
