# DA40-180 flight controls

From the repository root, run with Node 20 or newer. The included compressed asset is sufficient for the web build.

```sh
npm ci
node controls/test.mjs
node controls/build.mjs
```

Open dist/DA40-Flight-Controls.html offline in a WebGL 2 browser. Select a control and compare Aircraft, Control path, Cockpit, Linkage and Surface. Drag the sticks, pedals, trim wheel, flap selector or a surface in the picture, or use the panel. The other parts of the same path follow. Drag the stick for combined roll and pitch. Moving a control starts a run along its rods or cables, which shows the order in which the parts pass the movement on. The five manual controls remain independent. Use Play tour for the short guided animation. The stick pad is available on larger screens. Mobile users can combine inputs using the sliders.

To regenerate the asset, use Blender 4.3 from the repository root. The generator uses the shared aircraft/model and blender geometry modules.

```sh
blender -b --factory-startup --python-exit-code 1 -P controls/model.py
node controls/optimize.mjs
node controls/test.mjs
node controls/build.mjs
```

The native scene contains the airframe and a separate Linkages view layer. Its 20-second timeline animates one control at a time. The interchange GLB has a single merged clip. The viewer samples each control channel independently. It uses a separate 25-second sequence with moving cameras, annotations, and a flap command independent of surface travel. For the silent movie, install Python Playwright, Chromium and FFmpeg.

```sh
python controls/film.py
ffmpeg -framerate 15 -i build/controls-film/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart build/DA40-Flight-Controls.mp4
```

**How the flaps stop by themselves** opens a page about the flap drive (`#flapdrive`): micro switches, limit switches, mechanical stop, lights and breaker. Travel time and motor current are examples.

## Study scope

The model represents stick-operated ailerons and elevator, rudder pedal cables, electrically powered flaps with three detents and manual pitch trim via a Bowden cable. The trim tab is carried by the elevator. Slider values are normalized inputs, not measured angles. Geometry and linkage proportions, color coding, selector timing, and surface movement are illustrative. Rod endpoints track animated joints with simplified geometry. No aerodynamic loads, force feedback, rigging tolerances, autopilot servos or electric trim are simulated.

References include [DA40 AFM §7.3](https://www.scribd.com/document/46687540/DA40-POH) and [DA40 AMM chapter 27](https://www.scribd.com/document/544980002/Da40-Maintenance-Manual). Use the applicable aircraft documentation for operation.
