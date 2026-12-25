# DA40-180 pitot-static lab

From the `labs` folder, run `npm ci`, `node pitot/test.mjs` and `node pitot/build.mjs`. Open `dist/DA40-Pitot-Static.html` offline. Rebuild the geometry with `blender -b --factory-startup --python-exit-code 1 -P pitot/model.py` followed by `node pitot/optimize.mjs` and the viewer build.

## What follows the aircraft

The lab shows a DA40-180 with G1000. Keep these points when you change it:

- One heated blade under the left wing takes both pressures. Total pressure enters at its leading edge. Static pressure comes from one hole in the lower edge and one in the rear edge.
- Both lines run through the wing. Each has a filter near the wing root.
- Only two mechanical instruments use the lines: the standby airspeed indicator and the standby altimeter. There is **no** mechanical vertical speed indicator. Vertical speed is shown only on the PFD, from the GDC 74A.
- The alternate static valve is under the instrument panel and is not fitted to every aircraft.
- The PFD shows PITOT OFF while the pitot heat is off.

Source: airplane flight manual section 7.12 [UNVERIFIED — check p. 7-47], read as extracts of copies on the web, not from the approved manual. The DA40 NG is different: it has static ports in the rear fuselage.

## What is simplified

The outline of the blade, the inside of the probe, all sizes and the routing are drawn for teaching. The flight manual description names no drain hole. It is there to compare a blocked inlet with an open drain and with a closed one. The GDC 74A sits behind the panel on the aircraft and beside it here. The model assumes shared pressure lines, ideal low-speed IAS, standard atmosphere and a cabin static source 1 hPa below ambient. Instrument limits and most alert logic are left out.

## Use

Select a pressure fault and Fly comparison. The flight starts at 3,000 ft and 100 kt. It climbs to 3,300 ft, changes speed in level flight, then descends through the capture altitude to 2,700 ft. Selecting a new fault during flight captures the current pressures. Pause to inspect, or change a slider to take over.

In the picture, click the pitot opening, the drain hole or the static holes to block or clear them. Click the alternate static valve or the pitot heat switch to change it. Drag the small aircraft up or down to climb or descend. **Close probe** puts the near half of the skin back on.

## Files

`model.py` builds the wing, the probe, the cutaway instruments and the controls. `scene.js` draws the pressure lines, moves the parts and holds the part texts. `draw.js` draws the PFD and the two dials. The screen in the 3D panel shows the same picture. `physics.js` holds the pressures and `test.mjs` checks them.
