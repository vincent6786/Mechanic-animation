# DA40-180 constant-speed propeller study

Open DA40-Propeller-Study.html directly in a WebGL 2 browser. The scripts, decoder, fonts and compressed scene are embedded. The reference links need internet access. The MP4 is a silent 32-second overview. The editable Blender scene and uncompressed interchange GLB include a 20-second governing cycle. The interactive exercises and explanatory text run in the HTML viewer.

## A five-minute study sequence

1. Pause at Overspeed. Trace the amber chevrons from the governor through the crankshaft to the hub. Select Underspeed. At both snapshots the 75% station reads 21°. Look for the change in flyweights, pilot valve and flow direction.
2. Select On speed and open Pump. Follow the oil in the bypass loop. With the hub port covered, the governor pump can circulate oil back to its inlet. Green oil in the underspeed example traces a different path from the hub to the sump.
3. Choose Root and run Cycle RPM selection. A lower command initially puts actual RPM above target. The piston moves the blocks. Each offset pin turns its root in the bearing. The command then returns to the reference setting.
4. In Airflow compare 40% and 90% radius at the same instant. Change TAS and watch how the local relative wind changes. The four blade sections use the twist built into the model.
5. Run **Run-up check · watch**, then **Run-up check · your turn**. Observe the RPM response as the lever moves and returns. Use the aircraft checklist for acceptance criteria.
6. In Trends compare Reach fine stop and Reach coarse stop. Look for a persistent RPM error after blade angle stops changing. Freeze the model and open Hub to find the mint travel index.
7. Compare the three fault cases below. Use Oral for 18 questions with answers. The information icon opens the model guide and source links.

## Read the evidence

| Case | What to compare |
| --- | --- |
| Hub pressure loss | The hub is assumed free to drain. In this oil-to-coarse design, pitch moves toward fine. The governor can request coarse pitch without obtaining it. RPM depends on power and airspeed. |
| Pitch jam + power | All roots are held at the starting pitch. Additional power raises shaft RPM. Watch how the valve demand changes while the angle stays fixed. |
| Frozen RPM display | The example instrument remains at 2,400 RPM. The separate Actual RPM number is the model's shaft speed. It follows the new selection with a functioning governor. |

The other scenarios change power, airspeed or selected RPM. Each case starts from a common balance. Clear simulated fault retains the existing state and restores governor authority. Reset returns to the initial snapshot. Selecting a timeline position or one of the three condition snapshots also exits a live exercise. Freeze stops a live response. The play button returns to the demonstration. Spin turns the carrier or shaft independently at a slow inspection speed.

## Configuration and limits of use

This instructional reconstruction uses the DA40-180 with a Lycoming IO-360-M1A and the three-blade MT MTV-12-B/183-59b as its reference. The nominal diameter is 1.83 m. The 11.0° and 30° angles apply at 75% radius, 686.25 mm on the nominal blade radius. The example uses a single-acting, non-counterweighted oil-to-coarse system. Other propellers may reverse the direction of oil action. The applicable aircraft equipment list and current AFM govern the actual installation.

The 3D model is schematic. Internal dimensions, retention hardware, blade profile, twist, fastener counts, oil passages, travel index and governor layout are illustrative. The governor is enlarged, the pump and valve are separated for visibility and the shaft is held in cutaway views. The bearing balls and relief valve are static. Moving oil runs highlight the selected path. The bypass may also carry surplus oil when the governor is adjusting pitch. The return spring and centrifugal twisting moment bias the blades toward fine. The displayed control law uses a simplified speed error and pitch rate. It does not integrate actual hydraulic pressures, torsional loads or engine performance.

Overspeed in this viewer means above selected RPM. The training model marks 2,700 RPM per the engine data in the FCTM. The RPM values of the response itself are illustrative. Climb and descent presets vary only true airspeed. The blade-section diagram uses geometric inflow with no induced velocity, slipstream swirl or asymmetric inflow. It cannot predict thrust, stall or aircraft performance. There is no feathering or reverse range, engine damage, system diagnosis or emergency checklist. Use the approved AFM, aircraft equipment records and school procedures for flight or maintenance decisions.

## Propeller inspection

**Explode** separates the rear bulkhead, front support and spinner along the shaft. **Spinner** toggles the dome. **Hub** sections the housing and omits the nearest blade assembly to expose the mechanism. Both propeller labs build from `labs/blender/mtv12.py`. Use `#prop` and `#hub` to open the corresponding views directly.

## References

- EVA FCTM Rev. 10 §1.3, pp. 8–9 specifies the MTV-12-B/183-59b, 1.83 m and 11°–30° at 75% radius. The run-up example on p. 167 provides the three cycles at 2,000 RPM. The model counts a drop followed by recovery for study. It does not grade a real run-up.
- [MT E-124 §§4.1–4.5 and MTV-12-B section](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-124.pdf#page=102) guides the one-piece aluminum hub, sliding blocks, pins, retention, piston, spring, stop sleeve, nuts and spinner supports. Diamond AMM 6.02.01 Rev. 7, 61-10 and 61-20 describe the shared mechanism on different blade variants. The 59b blade sections, finish, internal dimensions and timing are illustrative.
- [EASA DA 40 type certificate](https://www.easa.europa.eu/en/downloads/44254/en#page=5) for installation applicability.
- [MT E-1048, §§3 and 4, especially figure 7](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-1048.pdf#page=19) for the single-acting governor, bypass and oil flow.
- [MT hydraulic propellers](https://www.mt-propeller.com/mt-us/en/products/propeller-systems/hydraulic-propellers-1085/) for general blade construction, retention and pitch linkage.

## Rebuild

Use the repository root or the source directory from the ZIP with Node 20 or newer. The compressed asset is sufficient for the web build.

```sh
npm ci
node propstudy/tools/check.mjs
node propstudy/tools/build.mjs
```

To regenerate the model and animation, run the following from the same directory. Tested with Blender 4.3.2. Use the Section, Governor, Hub and Full propeller view layers in Blender. Zoom out in the viewport to inspect the full disc.

```sh
blender -b --factory-startup --python-exit-code 1 -P propstudy/model/build.py
blender -b build/DA40-Propeller-Study.blend --python-exit-code 1 -P propstudy/tools/check_blend.py
node propstudy/tools/optimize.mjs
node propstudy/tools/check.mjs
node propstudy/tools/build.mjs
```

For the optional movie install Python Playwright, Chromium and FFmpeg. The browser path argument is optional when using Playwright's own Chromium.

```sh
python propstudy/tools/film.py /path/to/chromium
ffmpeg -framerate 12 -i build/propstudy-film/%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart build/DA40-Propeller-Study.mp4
```
