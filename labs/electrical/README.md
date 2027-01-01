# DA40-180 DC electrical power and G1000

Open **dist/DA40-Electrical.html** in a WebGL 2 browser. The model, Three.js renderer, fonts and meshoptimizer decoder are embedded. Only the reference links need a connection.

The load list follows AFMS 190-00303-02 Rev 9, pp. 20–23. Optional equipment and fan feeds are illustrative. Older GFC 700 sources below are background only. Verify the installed configuration, circuit breaker labels, approved flight manual supplement and operator procedures for the actual airplane. The tour shows electrical states and omits operational checklist steps.

## Try the failure

1. Open **G1000** and choose **Normal**. Select the PFD or MFD to see its power path.
2. Choose **Fail ALT**. The alternator load drops to 0 A. Both displays still have power. On **Buses** the blue runs represent the ship battery supplying Essential and crossing the closed tie to Main.
3. Select **ESS BUS**. The tie opens. Main and its downstream avionics bus lose power. On **G1000** the PFD shows engine data in composite format and the MFD goes dark.
4. Open **Equipment** and select a row to see its current feed. Compare the first and second radios. Green lights mean a circuit has power available. They do not indicate that the equipment is operating.
5. Compare **Depleted** and **Emergency** in **Standby**. This is a hypothetical jump in time. The emergency pack can feed the standby attitude gyro and floodlight independently. Neither G1000 display uses that pack.

| Preset | Essential | Main | Main avionics | Displays |
| --- | --- | --- | --- | --- |
| Battery only | Battery | Battery via tie | Off | PFD and MFD |
| Normal | Alternator via tie | Alternator | Main via relay | PFD and MFD |
| Fail ALT | Battery | Battery via tie | Main via relay | Both, with alternator warning |
| ESS only | Battery | Off | Off | Composite PFD |
| Depleted | Off | Off | Off | Both dark |
| Emergency | Off | Off | Off | Both dark, separate standby supply available |

Select **Trace power** for six teaching steps. Drag to orbit, scroll or pinch to zoom, and select a part for its description. Selecting a preset restores its switch positions. Manual switches let you experiment with a different combination. Moving the timeline restores the guided tour.

On **Buses** each branch has a circuit breaker that can be pulled. The external power receptacle can be connected with the engine stopped.

**How the alternator is controlled** opens a page about the voltage regulator (`#regulator`): field current, control breaker, belt, idle speed and a regulator that is stuck. Engine speed curve and battery voltage are examples.

## Scope and references

- [Garmin system maintenance manual 190-00545-01, Rev A, §2.7 and Fig 2-3](https://static.garmin.com/pumac/G1000%3ADiamondPhase6_G1000SystemMaintenanceManual%2CDA40andDA40F.pdf#page=25) defines the three G1000 power distribution buses, displays, GIA units, transponder, audio panel, GFC 700 servos, fans and sensor interfaces. Other installations can assign equipment differently.
- [Garmin FAA-approved flight manual supplement 190-00492-10, Rev 7, §§3.7 and 3.8](https://static.garmin.com/pumac/G1000%3ADiamondDA40_40FSysSWVersion0321.22_AFMS-G1000-GFC700.pdf#page=33) covers alternator indications, equipment on battery power, display reversion and emergency supply. Section 4 notes a configuration difference with the optional tie bypass. This is a separate installation.
- [Diamond DA 40 AFM 6.01.01-E, Rev 8, §§1 and 7](https://flygenesis.ca/wp-content/uploads/2014/12/DA40_POH.pdf) provides aircraft circuit groupings, nominal voltage, alternator rating and drive, and battery descriptions.

**School checklists** (`lists` in `web/viewer.js`): ALT failure, Smoke and Above 32 V set the switches step by step. Each step is `[title, text, source, avionics, ESS BUS, horizon, other switches]`. The other switches are `cb_tie` (BATT and ESS TIE breakers pulled: Essential dark, the alternator alone feeds Main and Avionics), `off` (the pilot switched ALT or ALT/BAT off) and `over` (more than 32 V). A change of the view keeps the step. Any other switch ends the checklist. A display that is alone shows the composite format, and without Essential it shows red crosses, because ADC, AHRS and GEA 71 have no power.

The battery master is assumed on. The depicted charging path applies when charging is needed. The model excludes healthy alternator operation with ESS BUS selected. The optional bypass, protection devices, regulator, battery relay and return wiring are abstracted. The equipment racks group representative loads and do not reproduce a breaker panel. The display graphics, motion, electrical paths, warnings and instrument values are simplified. The standby face illustrates power availability. The model does not predict battery endurance, measure loads, or simulate boot timing, actual bus voltage or gyro rundown. A second on the tour clock represents one second of animation only.

## Rebuild

Use Node.js 20 or newer. Run the following commands at the repository root.

```sh
npm ci
npm run electrical:test
npm run electrical:build
```

With Blender 4.3.2 available on the command path, **npm run electrical:rebuild** regenerates the assets, checks the reopened project, validates the GLB, optimizes it with meshoptimizer and builds the offline HTML. Tests compare the exported transforms with the browser model at 769 samples for each track. They cover the six presets and 28 allowed switch combinations.

- **build/DA40-Electrical.blend** opens in Circuit. Select G1000, Loads, Standby or Guided tour for the other scenes.
- **build/DA40-Electrical.glb** contains the four assemblies side by side with one 32-second animation. Blender and GLB use simplified instrument meshes. The page draws the current on the wires.
- **electrical/web/screens.js** adds detailed illustrative displays in the HTML and movie. The browser also adds live line colors, overlays and part inspection.

To capture the film after building, install Python Playwright, Chromium and FFmpeg, then run these commands.

```sh
python -m pip install playwright
python -m playwright install chromium
python electrical/tools/film.py
ffmpeg -framerate 24 -i build/electrical-film/%04d.jpg -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Electrical.mp4
```
