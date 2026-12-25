# DA40-180 pitot-static lab

From the project root, run `npm ci`, `node pitot/test.mjs` and `node pitot/build.mjs`. Open dist/DA40-Pitot-Static.html offline. Rebuild geometry with `blender -b --factory-startup --python-exit-code 1 -P pitot/model.py` followed by `node pitot/optimize.mjs` and the viewer build.

Select a pressure fault and Fly comparison. The flight starts at 3,000 ft and 100 kt. It climbs to 3,300 ft, changes speed in level flight, then descends through the capture altitude to 2,700 ft. Selecting a new fault during flight captures current pressures. Pause to inspect, or change a slider to take over.

The Blender and GLB assets hold the wing, probe, cutaway instruments and controls. The viewer draws the pressure lines and the flight instruments. Geometry is schematic. The model assumes shared pressure lines, ideal low-speed IAS, standard atmosphere, an optional cabin static source 1 hPa below ambient and a generic vented inlet example. It omits aircraft-specific instrument limits and alert logic. See the study guide in the viewer for sources and assumptions.
