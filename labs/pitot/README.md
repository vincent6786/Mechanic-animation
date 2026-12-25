# DA40-180 pitot-static lab

From the `labs` folder, run `npm ci`, `node pitot/test.mjs` and `node pitot/build.mjs`. Open `dist/DA40-Pitot-Static.html` offline. Rebuild the geometry with `blender -b --factory-startup --python-exit-code 1 -P pitot/model.py` followed by `node pitot/optimize.mjs` and the viewer build.

## What follows the aircraft

The lab shows a DA40-180 with G1000. Keep these points when you change it:

- One heated blade under the left wing takes both pressures. Total pressure enters at its leading edge. Static pressure comes from one hole in the lower edge and one in the rear edge.
- The hoses are flexible. Pitot hoses are green and static hoses are blue. Plastic T-pieces join them.
- Each hose has a filter near the wing root and a water trap below the pilot’s seat. In a trap, two T-pieces make a lower run that collects water. The pressure uses the upper run.
- Only two mechanical instruments use the hoses: the standby airspeed indicator and the standby altimeter. There is **no** mechanical vertical speed indicator. Vertical speed is shown only on the PFD, from the GDC 74A.
- The alternate static valve is optional. It sits below the instrument panel on the pilot’s side. Closed is the normal position, with the lever along the aircraft. When it is open, the emergency window and the cockpit vent must be closed.
- The PFD shows PITOT OFF while the pitot heat switch is off. It shows PITOT FAIL while the pitot heat breaker is open, whatever the switch says.
- With a blocked static source the page offers the steps of the flight manual: alternate static OPEN, pitot heat ON, emergency windows closed [UNVERIFIED — check p. 4B-11].

Order of the sources: the airplane flight manual first, then the maintenance manual, then lecture notes. Used here are flight manual section 7.12 [UNVERIFIED — check p. 7-47] and maintenance manual section 34-10 [UNVERIFIED — check AMM 34-10]. Both were read as extracts, not from the approved manuals. The DA40 NG is different: it has static ports in the rear fuselage.

## What is simplified

The outline of the blade, the inside of the probe, all sizes and the routing are drawn for teaching. The flight manual description names no drain hole. It is there to compare a blocked inlet with an open drain and with a closed one. The GDC 74A sits behind the panel on the aircraft and beside it here. The model assumes shared pressure lines, ideal low-speed IAS, standard atmosphere and a cabin static source 1 hPa below ambient. Instrument limits and most alert logic are left out.

## Use

Select a pressure fault and Fly comparison. The flight starts at 3,000 ft and 100 kt. It climbs to 3,300 ft, changes speed in level flight, then descends through the capture altitude to 2,700 ft. Selecting a new fault during flight captures the current pressures. Pause to inspect, or change a slider to take over.

In the picture, click the pitot opening, the drain hole or the static holes to block or clear them. Click the alternate static valve, the pitot heat switch or its breaker to change it. Drag the small aircraft up or down to climb or descend. **Close probe** puts the near half of the skin back on. In the view **Water traps**, **Add water** fills the lower runs.

## Files

`model.py` builds the wing, the probe, the cutaway instruments and the controls. `scene.js` draws the hoses, moves the parts and holds the part texts. `draw.js` draws the PFD and the two dials. The screen in the 3D panel shows the same picture. `physics.js` holds the pressures and `test.mjs` checks them.
