# DA40-180 dual ignition and magneto check

![A rotating magnet, windings, points and a geared distributor in the cutaway](assets/section.jpg)

## Explore the system

Open **dist/DA40-Ignition.html** in a WebGL 2 browser. The HTML file includes the model, fonts, Three.js, meshoptimizer decoder and controls. Only the reference links require a connection.

Play the 28-second guided example or select a view for manual control. Drag to orbit, pinch or scroll to zoom and click a label or part to pause and inspect it. Use the circular arrow to replay the current example. The timeline returns to guided mode. Select 0.25× to watch individual pulses.

| View | What to try |
| --- | --- |
| Engine | Follow the blue and amber leads. Orbit underneath to see the lower plugs. Watch cylinders 1, 3, 2 and 4 fire in sequence. |
| Magneto | Watch the cam separate the breaker contacts and the distributor finger pass the numbered terminals. Select L, then inspect R. The parts continue to turn even though the output pulses stop. Hold START on the left magneto: the late contact below the cam decides, and three sparks follow. Inspect R: the right magneto has no such contact. |
| P-leads | Select L. The right contact closes the path to ground. On BOTH, the two ground contacts open. Select R to see the left side ground. |
| Combustion | Compare the two flame fronts on BOTH with one on a single magneto. The remaining plug still ignites the charge in each cylinder. |

Each engine-driven magneto supplies one plug in each cylinder. Opening the points interrupts the primary current, causing the field to collapse and inducing a high voltage in the secondary winding. The distributor routes the pulse to the appropriate plug. When the switch grounds a P-lead, the primary stays grounded even as the points open.

## Compare the readings

The page follows the school version (FCTM Rev 10, pp. 45 and 162): a 2,000 RPM check in the sequence R → BOTH → L → BOTH. The limits shown are study values; the DA40-180 AFM, document 6.01.01-E, Rev. 10, page 4A-22, prints the sequence L → BOTH → R → BOTH, so verify against the applicable AFM and school checklist. Compare each single-magneto RPM with the stabilized BOTH reading. The maximum individual drop is 175 RPM and the maximum difference between drops is 50 RPM. Also consider smoothness and the absence of a drop.

| Simulated example | RPM on L | RPM on R | L drop | R drop | Absolute difference | Interpretation |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Normal check | 1,900 | 1,880 | 100 | 120 | 20 | Both numerical checks are within limits. |
| Large drop on L | ≈1,790 | 1,890 | ≈210 | 110 | ≈100 | Both limits are exceeded. The displayed L value fluctuates. |
| Unequal drops | 1,920 | 1,850 | 80 | 150 | 70 | Only the difference exceeds the limit. |
| No drop on L | 2,000 | 1,880 | 0 | 120 | 120 | The modeled right grounding circuit stays open. Both magnetos remain live on L. |

The no-drop example shows one possible cause. The AFM also identifies incorrect ignition timing. A magneto with a faulty grounding path can remain live. Follow the approved AFM and operator checklist for your specific aircraft.

## Scope

This educational model represents the two magnetos of an IO-360-M1A: left Slick 4347 with a retard breaker, right Slick 4370 without. `web/retard.js` draws the second contact; `LAG` in `web/control.js` is its delay, 25° of crank as an example. The harness routes are representative. Parts have been spread out to show their functions. The chamber is a projected end view. The flame fronts, brightness, RPM response and timing are illustrative. The distributor rotates once for every two crankshaft revolutions. The presentation clock uses two seconds per four-stroke cycle independent of the displayed RPM. The key switch has five positions: OFF, R, L, BOTH and START. The starter motor, shutdown procedures, electronic ignition variants and maintenance are outside its scope.

## Build and verify

Use Node.js 20 or newer. Run from the repository root.

```sh
npm ci
npm run ignition:test
npm run ignition:build
```

With Blender 4.3.2 on the command path, use `npm run ignition:rebuild` to regenerate the scene, check the saved Blender project, validate the GLB, optimize the browser asset, compare the animation tracks with the JavaScript controls and bundle the offline viewer.

- **build/DA40-Ignition.blend** opens on **Magneto**. Use the scene selector for **Engine**, **Switch**, **Combustion** or **Guided tour**. Each assembly has a camera. The master sequence has seven cuts. Frames 241, 337, 409 and 505 mark the four switch changes. Sparks and flame are drawn by the page, not by Blender.
- **build/DA40-Ignition.glb** contains one 28-second animation with four assemblies arranged side by side in space. The browser isolates each assembly and supplies captions, labels and the tachometer. The separate compressed GLB in **ignition/assets** requires a meshopt decoder.
- **model/assembly.py** builds the geometry and materials using the shared engine helpers. **model/program.py** drives the guided animation. **web/control.js** adds manual selection and example readings.

To render the captioned tour, install Playwright for Python and Chromium, then run the following commands. An existing Chromium executable can be supplied with `--chromium`.

```sh
python -m pip install playwright
python -m playwright install chromium
python ignition/tools/film.py
ffmpeg -framerate 24 -i build/ignition-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Ignition.mp4
```

## Technical references

- [Diamond DA40-180 AFM, Rev. 10, page 4A-22](https://www.mfu-pilotenclub.at/wp-content/uploads/2025/03/dge-poh.pdf) covers the sequence, limits and caution.
- [Lycoming IO-360-M1A, 60297-36, Section I](https://www.lycoming.com/sites/default/files/attachments/%2528L%2529IO-360-M1A%2520Oper%2520%2526%2520Install%2520Manual%252060297-36.pdf) covers engine characteristics and firing order.
- [AOPA, New Pilot, August 1992, magneto section](https://www.aopa.org/news-and-media/all-news/1992/august/pilot/new-pilot) explains the grounding circuit, spark plugs and RPM response.
- [FAA AC 65-12A, chapter 4](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_65-12a.pdf) describes magneto theory and distributor gearing.
