# DA40-180 engine oil circulation and cooler

![Air crossing the fin stack between oil passages](assets/cooler.jpg)

## Follow the oil

Open **dist/DA40-Oil.html** in a WebGL 2 browser. The viewer works offline. Use **Circuit → Trace oil**, then **Next** to follow the pump supply, cooler circuit, filter, galleries and return. The fourth step responds to the oil state controls. Selecting a component or its label pauses the scene for inspection. Drag to orbit and scroll or pinch to zoom.

The circular arrow starts a 28-second tour. Scrub the timeline to examine a point in the tour. Selecting a tab or changing a control enters manual mode. In manual mode you can hold a view while the mechanism moves.

| Time | View | What to look for |
| --- | --- | --- |
| 0–4 s | Circuit | The screen in the sump feeds the pump. Amber markers follow the supply. Green markers return to the sump. |
| 4–8 s | Pump | Separating teeth admit oil. Spaces around the outside of the gears carry it to the discharge. |
| 8–14 s | Bypass | The thermostatic element extends as the oil warms. Its cone seats and closes the short passage parallel to the cooler. |
| 14–21 s | Cooler | Air crosses between plates. Compare the outlet colors as airflow falls and recovers. |
| 21–25 s | Engine | The galleries feed crank and cam bearings and the valve train. Follow the highlighted hollow pushrods to the rocker boxes. |
| 25–28 s | Circuit | Gravity returns residual oil to the wet sump. The separate relief branch shows how excess oil can return directly to the sump. |

## Try four comparisons

1. In **Bypass**, select **Cold**, **Warming**, then **Hot**. Watch the gap at the cone. Oil taking the shortcut still goes through filtration before it reaches the bearings.
2. In **Cooler**, select **Hot** and move the airflow control from high to low. The oil route stays the same. With less air crossing the metal fins, the model shows less heat removal. The arrows indicate airflow across the channels and change from blue to orange as air gains heat.
3. Hold **Hot** and select **Block cooler oil path**. In this example differential pressure unseats the bypass valve. Follow the shortcut to the filter. Clear the checkbox to restore the cooler path.
4. Return to **Circuit** and compare the two valves. The temperature-controlled bypass routes oil around the cooler. The engine pressure relief valve regulates pressure by spilling excess oil to the sump.

**Oil pressure drops: real or not?** opens a page (`#trouble`) that compares a leak, a relief valve that sticks, a cooler without air and wrong sensors over 15 minutes. Times and speeds of the failures are examples.

## Model scope

The flow topology follows Lycoming's pressure wet-sump description for the IO-360-M1A. The installation is shown as an exploded teaching model. The placement of the cooler, header layout, filter cutaway, hoses, oil passages and moving parts are representative. The Lycoming diagram depicts an oil filter and the text describes a pressure screen. The viewer uses one symbol for pressure-side filtration. One pushrod route per cylinder is highlighted. Some parallel feeds and accessory branches are omitted.

Oil state and airflow are independent inputs. Marker sizes, colors, motion and the heat indicator show qualitative trends. The cold view emphasizes the open bypass and retains faint markers in the connected cooler branch. The green pressure relief path represents a regulating condition. The blocked path illustrates a complete restriction with bypass available. The model does not calculate temperatures, pressures, mass flow, valve calibration, or response times. Use the applicable approved aircraft and engine documentation for operating or maintenance decisions.

## Build and test

With Node.js 20 or newer, run from the repository root.

```sh
npm ci
npm run oil:test
npm run oil:build
```

With Blender 4.3.2 on the command path, **npm run oil:rebuild** generates the editable source project, checks its cameras and motion, validates the standard GLB, runs meshoptimizer, compares the JavaScript and exported animation, and bundles the offline viewer.

- **build/DA40-Oil.blend** opens in Circuit. Choose Pump, Bypass, Cooler, Engine or Guided tour from the scene selector. The guided sequence has six cuts. The component scenes have separate cameras.
- **build/DA40-Oil.glb** includes a 28-second animation. Generic model viewers show all of the spaced assemblies together. The compressed GLB in **oil/assets** requires a meshopt decoder.
- **model/assembly.py** builds the meshes and flow paths. **model/program.py** defines the tour clock and mechanical motion. **web/control.js** drives the live model. The browser adds the warm and cool colors, labels, selectable parts, eight-step trace and manual controls.
- **tools/check.mjs** checks motion at 24 Hz, tracer samples at 12 Hz and 18 combinations of heat, airflow and restriction. **tools/check_blend.py** tests the saved Blender scenes.

To record the captioned tour with Playwright for Python, Chromium and FFmpeg, run the following commands after building. Pass an existing Chromium binary with the optional `--chromium` argument.

```sh
python -m pip install playwright
python -m playwright install chromium
python oil/tools/film.py
ffmpeg -framerate 24 -i build/oil-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Oil.mp4
```

## Technical references

- [Lycoming (L)IO-360-M1A Operation and Installation Manual, 60297-36](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf), Section I, Figure 1-1 and the lubrication system description. Primary reference for the oil circuit.
- [FAA AC 65-12A, Powerplant Handbook](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_65-12A.pdf), chapter 6. General lubrication and cooling principles.
- [Piper Flyer, November 2023](https://www.piperflyer.com/wp-content/uploads/2026/04/1123_PiperFlyer-1.pdf), section on Vernatherm valves. General thermostat and spring operation only.
