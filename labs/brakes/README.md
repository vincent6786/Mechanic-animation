# DA40-180 wheel brakes

Open **dist/DA40-Brakes.html** in a WebGL 2 browser. The file includes the model, Three.js renderer, controls, meshoptimizer decoder, and fonts. Only the reference links require a connection.

## Explore the five views

| View | Try this in the model | Watch for |
| --- | --- | --- |
| Circuit | Choose Left, then change the seat from Pilot to Copilot | The same wheel responds. The inter-seat line brightens when the copilot applies pressure. |
| Pedal | Choose Pilot and move Left toe slowly | The pushrod moves the piston and displaces fluid toward the valve. This section always shows the pilot’s left cylinder. |
| Caliper | Increase Left toe, then select Feet off | The pressure plate and the sliding caliper bring the linings toward opposite faces of the disc. |
| Taxi | With parking released, compare Left, Right and Both | The arrows represent relative drag. The nose turns toward the more heavily braked side during a roll. The nosewheel follows the turn. |
| Parking | Select Feet off, Lock, then Pump both. Repeat the pump gesture and then choose Release. | Compare the toe sliders and the caliper bars. Lock alone gives zero pressure. The valve holds pressure when the pedals come back up. |

Blue identifies the left system and amber identifies the right. Each reservoir is mounted on the corresponding copilot master cylinder. The copilot outlet feeds the pilot cylinder, followed by the parking brake valve and the wheel brake. The circuits stay separate. White dots enlarge with relative pressure. The web viewer also varies line brightness. There is no continuous flow around a loop.

Select **Trace pressure** for six teaching steps. Selecting a part pauses motion to show its description. Drag to orbit and pinch or scroll to zoom. Changing a view or control enters manual mode. Dragging the time slider restores the tour, and the circular arrow replays it.

## Model scope

This is a teaching animation. The exploded routing, cable length, valve indicators, pedal linkage, pad clearances, and gear layout are schematic. The mint bars symbolize return paths. The detail views isolate the left brake. The internal passage through the resting pilot master cylinder is omitted. The two seats are demonstrated separately.

The percentages represent input settings. Relative pressure, pressure retention, wheel rotation, caster angle and yaw are illustrative. The gear view shows the direction of a braking moment during a roll. The animation does not calculate stopping distance, parking duration, brake temperature, actual pressure, friction, or steering angles. Pump both demonstrates a stroke in the viewer. The number of strokes in the tour is an animation choice. Use the applicable AFM and school checklist for actual operations.

## Technical basis

- [Diamond DA 40 AFM, 6.01.01-E, Rev. 8, §7.5, pages 7-13 and 7-14](https://flygenesis.ca/wp-content/uploads/2014/12/DA40_POH.pdf#page=239) covers individual toe brakes, the main-wheel discs, free-castering nosewheel, parking lever, pressure retention and hydraulic schematic.
- [Diamond DA 40 Series AMM, 6.02.01, Rev. 5, 32-40-00, pages 1–6](https://www.scribd.com/document/544980002/Da40-Maintenance-Manual) describes the two independent systems, reservoirs, pressure routing and sliding caliper. The parking paragraph in the available AMM transcript inconsistently labels both positions as up. This animation uses the AFM’s upper release and lower lock positions.

## Rebuild and verify

Use Node.js 20 or later from the repository root. The included browser asset is compressed with meshoptimizer.

```sh
npm ci
npm run brakes:test
npm run brakes:build
```

With Blender 4.3.2 on the command path, run **npm run brakes:rebuild**. The Python generator builds five linked scenes and a seven-cut Guided tour, exports the animated GLB and saves the editable project. The checks reopen Blender, validate the uncompressed GLB, read the optimized asset and compare the motion tracks to the manual control code over 673 samples.

- **build/DA40-Brakes.blend** opens in Circuit. The other scenes include Master, Caliper, Parking, Taxi and Guided tour.
- **build/DA40-Brakes.glb** has one 28-second clip. A generic viewer displays the assemblies together. The HTML selects each assembly and supplies the labels and controls.
- **brakes/model/program.py** contains the motion curves. **brakes/web/control.js** implements manual input and interpolates the scripted controls.

To record the guided tour with Python, Playwright, Chromium and FFmpeg, run the following commands after the viewer build.

```sh
python -m pip install playwright
python -m playwright install chromium
python brakes/tools/film.py
ffmpeg -framerate 24 -i build/brakes-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Brakes.mp4
```
